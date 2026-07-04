import fs from 'node:fs';
import path from 'node:path';
import { execFile } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const DEFAULT_MAX_CANDIDATES = 50;
const DEFAULT_TAKE = 30;
const DEFAULT_MIN_DURATION_SECONDS = 180;
const DEFAULT_PROVIDERS = 'python,supadata,gemini,direct';
const TRAVEL_KEYWORDS = [
  'travel', 'vlog', 'itinerary', 'guide', 'places', 'food', 'street food', 'budget',
  'trip', 'tour', 'things to do', 'hotel', 'market', 'local', 'hidden', 'scam', 'safety'
];

function parseArgs(argv) {
  const args = {
    maxCandidates: DEFAULT_MAX_CANDIDATES,
    take: DEFAULT_TAKE,
    minDurationSeconds: DEFAULT_MIN_DURATION_SECONDS,
    providers: DEFAULT_PROVIDERS,
    dryRun: false,
    transcriptOnly: false,
    curatorAgentId: '',
    perItemTimeoutMs: Number(process.env.TRAVEL_COMPANION_VLOG_DISCOVERY_TIMEOUT_MS || 180000)
  };
  for (let i = 2; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === '--dry-run') {
      args.dryRun = true;
      continue;
    }
    if (arg === '--transcript-only') {
      args.transcriptOnly = true;
      continue;
    }
    if (!arg.startsWith('--')) continue;
    const key = arg.slice(2);
    const value = argv[i + 1];
    if (!value || value.startsWith('--')) throw new Error(`Missing value for --${key}`);
    i += 1;
    if (key === 'city') args.city = value;
    else if (key === 'query') args.query = value;
    else if (key === 'max-candidates') args.maxCandidates = Number(value);
    else if (key === 'take') args.take = Number(value);
    else if (key === 'providers') args.providers = value;
    else if (key === 'curator-agent-id') args.curatorAgentId = value;
    else if (key === 'per-item-timeout-ms') args.perItemTimeoutMs = Number(value);
    else if (key === 'min-duration-seconds') args.minDurationSeconds = Number(value);
  }
  return args;
}

function redactSecrets(value) {
  return String(value || '')
    .replace(/sd_[A-Za-z0-9_\-]{12,}/g, '[REDACTED_SUPADATA_KEY]')
    .replace(/AIza[0-9A-Za-z_\-]{20,}/g, '[REDACTED_GEMINI_KEY]')
    .replace(/AQ\.[0-9A-Za-z_\-]{20,}/g, '[REDACTED_GEMINI_KEY]')
    .replace(/Transcript[^\n]{0,120}/gi, '[REDACTED_TRANSCRIPT_SNIPPET]');
}

function getDataDir() {
  const DB_PATH = process.env.TRAVEL_COMPANION_DB_PATH || path.join(process.env.TRAVEL_COMPANION_DATA_DIR || '/home/node/.openclaw/workspace/projects/travel-companion/data', 'travel_companion.db');
  return path.dirname(DB_PATH);
}

function log(message) {
  const diagDir = path.join(getDataDir(), 'diagnostics');
  fs.mkdirSync(diagDir, { recursive: true });
  fs.appendFileSync(path.join(diagDir, 'vlog-discover-ingest.log'), `[${new Date().toISOString()}] ${redactSecrets(message)}\n`, 'utf8');
}

function extractVideoId(inputUrl) {
  try {
    const parsed = new URL(inputUrl);
    if (parsed.hostname.includes('youtu.be')) return parsed.pathname.split('/').filter(Boolean)[0] || '';
    if (parsed.searchParams.get('v')) return parsed.searchParams.get('v') || '';
    const parts = parsed.pathname.split('/').filter(Boolean);
    const markerIndex = parts.findIndex(part => ['shorts', 'embed', 'live'].includes(part));
    if (markerIndex >= 0 && parts[markerIndex + 1]) return parts[markerIndex + 1];
  } catch {}
  const match = String(inputUrl || '').match(/(?:v=|youtu\.be\/|shorts\/|embed\/)([A-Za-z0-9_-]{6,})/);
  return match ? match[1] : '';
}

function canonicalYouTubeUrl(id, fallbackUrl = '') {
  if (id) return `https://www.youtube.com/watch?v=${id}`;
  return fallbackUrl;
}

function parseUploadDate(value) {
  const raw = String(value || '').trim();
  if (/^\d{8}$/.test(raw)) {
    return `${raw.slice(0, 4)}-${raw.slice(4, 6)}-${raw.slice(6, 8)}`;
  }
  if (/^\d{4}-\d{2}-\d{2}/.test(raw)) return raw.slice(0, 10);
  return '';
}

function parseYtDlpOutput(stdout) {
  const text = String(stdout || '').trim();
  if (!text) return [];
  const objects = [];
  for (const line of text.split(/\r?\n/).map(item => item.trim()).filter(Boolean)) {
    try {
      objects.push(JSON.parse(line));
    } catch {}
  }
  if (objects.length === 0) {
    try {
      objects.push(JSON.parse(text));
    } catch {}
  }
  return objects.flatMap((item) => Array.isArray(item?.entries) ? item.entries : [item]).filter(Boolean);
}

function normalizeCandidate(raw, index) {
  const webpageUrl = raw.webpage_url || raw.url || raw.original_url || raw.id || '';
  const videoId = raw.id && !String(raw.id).startsWith('http') ? String(raw.id) : extractVideoId(webpageUrl);
  const url = canonicalYouTubeUrl(videoId, webpageUrl);
  return {
    video_id: videoId,
    url,
    title: String(raw.title || '').trim(),
    channel: String(raw.channel || raw.uploader || raw.channel_id || '').trim(),
    duration_seconds: Number(raw.duration || raw.duration_seconds || 0) || null,
    view_count: Number(raw.view_count || raw.viewCount || 0) || 0,
    upload_date: parseUploadDate(raw.upload_date || raw.release_date || raw.timestamp),
    description: String(raw.description || '').slice(0, 1000),
    language: raw.language || raw.extractor_key || '',
    discovery_rank: index + 1,
    raw_url: webpageUrl
  };
}

function tokenize(value) {
  return String(value || '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .split(/\s+/)
    .filter(token => token.length >= 3);
}

function dateRecencyScore(uploadDate) {
  if (!uploadDate) return 0.25;
  const ts = Date.parse(`${uploadDate}T00:00:00Z`);
  if (!Number.isFinite(ts)) return 0.25;
  const ageDays = Math.max(0, (Date.now() - ts) / 86400000);
  if (ageDays <= 30) return 1;
  if (ageDays <= 365) return 0.85 - (ageDays / 365) * 0.25;
  if (ageDays <= 1095) return 0.55 - ((ageDays - 365) / 730) * 0.25;
  return 0.2;
}

function durationFitScore(seconds) {
  if (!seconds) return 0.45;
  if (seconds >= 480 && seconds <= 2700) return 1;
  if (seconds >= 180 && seconds < 480) return 0.65;
  if (seconds > 2700 && seconds <= 5400) return 0.75;
  return 0.25;
}

function relevanceScore(candidate, city, query) {
  const searchTokens = [...new Set(tokenize(`${city} ${query}`))];
  const text = `${candidate.title} ${candidate.channel} ${candidate.description}`.toLowerCase();
  const matched = searchTokens.filter(token => text.includes(token)).length;
  const queryMatch = searchTokens.length ? matched / searchTokens.length : 0;
  const travelHits = TRAVEL_KEYWORDS.filter(keyword => text.includes(keyword)).length;
  return Math.min(1, (queryMatch * 0.72) + (Math.min(travelHits, 5) / 5) * 0.28);
}

function computeDiscoveryScore(candidate, city, query) {
  const relevance = relevanceScore(candidate, city, query);
  const views = Math.min(1, Math.log10((candidate.view_count || 0) + 1) / 7);
  const recency = dateRecencyScore(candidate.upload_date);
  const duration = durationFitScore(candidate.duration_seconds);
  return Number(((relevance * 0.4) + (views * 0.25) + (recency * 0.25) + (duration * 0.1)).toFixed(4));
}

function normalizeAndRankCandidates(rawItems, options) {
  const seen = new Set();
  const rejected = [];
  const candidates = [];
  rawItems.map(normalizeCandidate).forEach((candidate) => {
    const key = candidate.video_id || candidate.url;
    if (!candidate.url || !candidate.title) {
      rejected.push({ url: candidate.url, reason: 'missing_url_or_title' });
      return;
    }
    if (seen.has(key)) {
      rejected.push({ url: candidate.url, reason: 'duplicate_video' });
      return;
    }
    seen.add(key);
    if (candidate.url.includes('/shorts/') || candidate.raw_url.includes('/shorts/')) {
      rejected.push({ url: candidate.url, reason: 'shorts_video' });
      return;
    }
    if (candidate.duration_seconds && candidate.duration_seconds < options.minDurationSeconds) {
      rejected.push({ url: candidate.url, reason: 'too_short' });
      return;
    }
    candidate.discovery_query = `${options.city} ${options.query} travel vlog`.replace(/\s+/g, ' ').trim();
    candidate.discovery_score = computeDiscoveryScore(candidate, options.city, options.query);
    candidates.push(candidate);
  });
  candidates.sort((a, b) => b.discovery_score - a.discovery_score);
  return { candidates, rejected };
}

function runExecFile(command, args, options = {}) {
  return new Promise((resolve, reject) => {
    execFile(command, args, { maxBuffer: 25 * 1024 * 1024, ...options }, (error, stdout, stderr) => {
      if (error) {
        error.stdout = stdout;
        error.stderr = stderr;
        reject(error);
        return;
      }
      resolve({ stdout, stderr });
    });
  });
}

async function discoverVideos(options) {
  if (process.env.TRAVEL_COMPANION_YTDLP_JSONL) {
    return parseYtDlpOutput(process.env.TRAVEL_COMPANION_YTDLP_JSONL);
  }
  if (process.env.TRAVEL_COMPANION_YTDLP_JSON) {
    return parseYtDlpOutput(process.env.TRAVEL_COMPANION_YTDLP_JSON);
  }
  const ytdlp = process.env.TRAVEL_COMPANION_YTDLP_BIN || 'yt-dlp';
  const searchQuery = `${options.city} ${options.query} travel vlog`.replace(/\s+/g, ' ').trim();
  const searchSpec = `ytsearch${options.maxCandidates}:${searchQuery}`;
  try {
    const { stdout } = await runExecFile(ytdlp, ['--dump-json', '--skip-download', '--no-warnings', '--ignore-errors', searchSpec], { timeout: 120000 });
    return parseYtDlpOutput(stdout);
  } catch (err) {
    throw new Error(`yt-dlp discovery failed. Install yt-dlp or set TRAVEL_COMPANION_YTDLP_BIN. Detail: ${err.message}`);
  }
}

function buildIngesterArgs(candidate, options, transcriptOnly = false) {
  const args = [
    path.join(__dirname, 'vlog-knowledge-ingester.mjs'),
    '--city', options.city,
    '--url', candidate.url,
    '--providers', options.providers,
    '--title', candidate.title,
    '--channel', candidate.channel || '',
    '--view-count', String(candidate.view_count || 0),
    '--upload-date', candidate.upload_date || '',
    '--duration-seconds', String(candidate.duration_seconds || 0),
    '--discovery-query', candidate.discovery_query || '',
    '--discovery-score', String(candidate.discovery_score || 0),
    '--quality-score', String(candidate.quality_score || 0)
  ];
  if (candidate.language) args.push('--language', String(candidate.language));
  if (options.curatorAgentId) args.push('--curator-agent-id', options.curatorAgentId);
  if (transcriptOnly) args.push('--transcript-only');
  return args;
}

function parseJsonStdout(stdout) {
  try {
    return JSON.parse(String(stdout || '{}'));
  } catch {
    return { success: false, reason: 'bad_json_stdout' };
  }
}

async function runIngester(candidate, options, transcriptOnly = false) {
  const startedAt = Date.now();
  try {
    const { stdout, stderr } = await runExecFile('node', buildIngesterArgs(candidate, options, transcriptOnly), {
      env: process.env,
      timeout: Number(options.perItemTimeoutMs || 180000),
      maxBuffer: 15 * 1024 * 1024
    });
    const parsed = parseJsonStdout(stdout);
    return { ok: parsed?.success !== false, parsed, stderr: redactSecrets(stderr || '').slice(0, 500), duration_ms: Date.now() - startedAt };
  } catch (err) {
    return { ok: false, parsed: { success: false, reason: err.message }, stderr: redactSecrets(err.stderr || '').slice(0, 500), duration_ms: Date.now() - startedAt };
  }
}

function providerReliability(provider) {
  if (provider === 'fixture') return 1;
  if (provider === 'python') return 0.92;
  if (provider === 'direct') return 0.88;
  if (provider === 'supadata') return 0.84;
  if (provider === 'gemini') return 0.68;
  return 0.55;
}

function computeQualityScore(candidate, transcriptResult) {
  const chars = Number(transcriptResult.transcript_chars || 0);
  const transcriptDepth = chars > 0 ? Math.min(1, Math.log10(chars + 1) / 4.3) : 0.35;
  const provider = providerReliability(transcriptResult.provider);
  const views = Math.min(1, Math.log10((candidate.view_count || 0) + 1) / 7);
  const recency = dateRecencyScore(candidate.upload_date);
  const duration = durationFitScore(candidate.duration_seconds);
  return Number(((candidate.discovery_score * 0.35) + (transcriptDepth * 0.25) + (provider * 0.15) + (views * 0.1) + (recency * 0.1) + (duration * 0.05)).toFixed(4));
}

async function preflightTranscripts(candidates, options) {
  const providerOrder = String(options.providers || '').split(',').map(item => item.trim()).filter(Boolean);
  const allowGeminiFallback = providerOrder.includes('gemini');
  const transcriptPositive = [];
  const skipped = [];

  for (const candidate of candidates) {
    const result = await runIngester(candidate, options, true);
    const parsed = result.parsed || {};
    if (result.ok && parsed.transcript_only && !parsed.skipped) {
      candidate.transcript = {
        provider: parsed.provider,
        transcript_source: parsed.transcript_source,
        transcript_chars: parsed.transcript_chars,
        language: parsed.language,
        preflight_duration_ms: result.duration_ms
      };
      candidate.quality_score = computeQualityScore(candidate, candidate.transcript);
      transcriptPositive.push(candidate);
      continue;
    }
    if (allowGeminiFallback) {
      candidate.transcript = {
        provider: 'gemini',
        transcript_source: 'gemini_youtube_url',
        transcript_chars: 0,
        language: candidate.language || 'unknown',
        preflight_duration_ms: result.duration_ms,
        fallback_reason: parsed.reason || 'transcript_unavailable'
      };
      candidate.quality_score = computeQualityScore(candidate, candidate.transcript);
      transcriptPositive.push(candidate);
      continue;
    }
    skipped.push({ url: candidate.url, title: candidate.title, reason: parsed.reason || 'transcript_unavailable' });
  }

  transcriptPositive.sort((a, b) => b.quality_score - a.quality_score);
  return { transcriptPositive, skipped };
}

async function ingestSelected(selected, options) {
  const results = [];
  for (const candidate of selected) {
    const result = await runIngester(candidate, options, false);
    results.push({
      url: candidate.url,
      title: candidate.title,
      provider: result.parsed?.provider || candidate.transcript?.provider || null,
      ok: result.ok && result.parsed?.success !== false,
      skipped: Boolean(result.parsed?.skipped),
      reason: result.parsed?.reason || null,
      duration_ms: result.duration_ms
    });
  }
  return results;
}

function publicCandidate(candidate) {
  return {
    url: candidate.url,
    video_id: candidate.video_id,
    title: candidate.title,
    channel: candidate.channel,
    duration_seconds: candidate.duration_seconds,
    view_count: candidate.view_count,
    upload_date: candidate.upload_date,
    discovery_score: candidate.discovery_score,
    quality_score: candidate.quality_score,
    transcript: candidate.transcript
  };
}

async function main() {
  const options = parseArgs(process.argv);
  if (!options.city || !options.query) {
    throw new Error('Usage: node scripts/vlog-discover-ingest.mjs --city <city> --query <search query> [--max-candidates 50] [--take 30] [--providers python,supadata,gemini,direct] [--dry-run]');
  }
  options.maxCandidates = Number.isFinite(options.maxCandidates) && options.maxCandidates > 0 ? Math.floor(options.maxCandidates) : DEFAULT_MAX_CANDIDATES;
  options.take = Number.isFinite(options.take) && options.take > 0 ? Math.floor(options.take) : DEFAULT_TAKE;
  options.minDurationSeconds = Number.isFinite(options.minDurationSeconds) && options.minDurationSeconds > 0 ? Math.floor(options.minDurationSeconds) : DEFAULT_MIN_DURATION_SECONDS;

  log(`Started discovery city=${options.city} query=${options.query} maxCandidates=${options.maxCandidates} take=${options.take} dryRun=${options.dryRun}`);
  const rawItems = await discoverVideos(options);
  const { candidates, rejected } = normalizeAndRankCandidates(rawItems.slice(0, options.maxCandidates), options);
  const { transcriptPositive, skipped } = await preflightTranscripts(candidates, options);
  const selected = transcriptPositive.slice(0, options.take);
  const ingestResults = (options.dryRun || options.transcriptOnly) ? [] : await ingestSelected(selected, options);

  const summary = {
    success: true,
    city: options.city.trim().toLowerCase(),
    query: options.query,
    dry_run: options.dryRun,
    transcript_only: options.transcriptOnly,
    discovered: rawItems.length,
    candidates: candidates.length,
    rejected: rejected.length,
    transcript_positive: transcriptPositive.length,
    selected: selected.length,
    ingested: ingestResults.filter(item => item.ok && !item.skipped).length,
    failed: ingestResults.filter(item => !item.ok).length,
    rejected_reasons: rejected,
    transcript_skips: skipped,
    top_sources: selected.map(publicCandidate),
    ingest_results: ingestResults
  };
  log(JSON.stringify({ ...summary, top_sources: summary.top_sources.map(item => ({ ...item, transcript: { ...item.transcript, transcript_chars: item.transcript?.transcript_chars } })) }));
  console.log(JSON.stringify(summary, null, 2));
}

main().catch((err) => {
  log(`Error: ${err.message}\n${err.stack}`);
  console.error(redactSecrets(err.message));
  process.exit(1);
});
