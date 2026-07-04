import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { execFile } from 'node:child_process';

const STYLE_KEYS = new Set([
  'budget-level',
  'traveler-type',
  'trip-vibe',
  'creator-type',
  'risk-profile',
  'language',
  'season-context'
]);

const DEFAULT_PROVIDERS = ['python', 'supadata', 'gemini', 'direct'];
const BLOCKED_TRANSCRIPT_KEYS = new Set(['transcript', 'raw_transcript', 'full_transcript', 'caption_text', 'full_text']);
const DEFAULT_VLOG_CURATOR_AGENT_ID = 'travel-companion';

function log(message) {
  try {
    const DB_PATH = process.env.TRAVEL_COMPANION_DB_PATH || path.join(process.env.TRAVEL_COMPANION_DATA_DIR || '/home/node/.openclaw/workspace/projects/travel-companion/data', 'travel_companion.db');
    const DATA_DIR = path.dirname(DB_PATH);
    const diagDir = path.join(DATA_DIR, 'diagnostics');
    fs.mkdirSync(diagDir, { recursive: true });
    fs.appendFileSync(path.join(diagDir, 'vlog-knowledge-ingester.log'), `[${new Date().toISOString()}] ${redactSecrets(message)}\n`, 'utf8');
  } catch (err) {
    console.error('Failed to write to vlog ingester log:', err);
  }
}

function redactSecrets(value) {
  return String(value || '')
    .replace(/sd_[A-Za-z0-9_\-]{12,}/g, '[REDACTED_SUPADATA_KEY]')
    .replace(/AIza[0-9A-Za-z_\-]{20,}/g, '[REDACTED_GEMINI_KEY]')
    .replace(/AQ\.[0-9A-Za-z_\-]{20,}/g, '[REDACTED_GEMINI_KEY]');
}

function parseArgs(argv) {
  const args = { tags: {}, dryRun: false, transcriptOnly: false };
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
    if (!value || value.startsWith('--')) {
      throw new Error(`Missing value for --${key}`);
    }
    i += 1;
    if (key === 'city' || key === 'url') {
      args[key] = value;
    } else if (key === 'providers') {
      args.providers = value.split(',').map(item => item.trim()).filter(Boolean);
    } else if (STYLE_KEYS.has(key)) {
      args.tags[key.replace(/-/g, '_')] = value;
    } else {
      args[key.replace(/-/g, '_')] = value;
    }
  }
  return args;
}

function safeCityFilename(city) {
  return `${String(city || '').trim().toLowerCase().replace(/[\\/:*?"<>|]/g, '_')}.json`;
}

function cityKey(city) {
  return String(city || '').trim().toLowerCase();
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

function htmlDecode(value) {
  return String(value || '')
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/\n/g, ' ')
    .trim();
}

function parseTitle(html) {
  const og = html.match(/<meta\s+property="og:title"\s+content="([^"]+)"/i);
  if (og) return htmlDecode(og[1]);
  const title = html.match(/<title>([^<]+)<\/title>/i);
  return title ? htmlDecode(title[1].replace(/ - YouTube$/i, '')) : '';
}

function extractBalancedJsonAfterKey(text, key, openChar, closeChar) {
  const patterns = [`"${key}"`, `\\"${key}\\"`];
  let keyIndex = -1;
  for (const pattern of patterns) {
    keyIndex = text.indexOf(pattern);
    if (keyIndex >= 0) break;
  }
  if (keyIndex < 0) return null;
  const start = text.indexOf(openChar, keyIndex);
  if (start < 0) return null;

  let depth = 0;
  let inString = false;
  let escaped = false;
  for (let i = start; i < text.length; i += 1) {
    const ch = text[i];
    if (inString) {
      if (escaped) escaped = false;
      else if (ch === '\\') escaped = true;
      else if (ch === '"') inString = false;
      continue;
    }
    if (ch === '"') inString = true;
    else if (ch === openChar) depth += 1;
    else if (ch === closeChar) {
      depth -= 1;
      if (depth === 0) return text.slice(start, i + 1);
    }
  }
  return null;
}

function decodeMaybeEscapedJson(jsonText) {
  const attempts = [jsonText];
  try {
    attempts.push(JSON.parse(`"${jsonText.replace(/"/g, '\\"')}"`));
  } catch {}
  for (const attempt of attempts) {
    try {
      return JSON.parse(attempt);
    } catch {}
  }
  throw new Error('JSON parse failed');
}

function chooseCaptionTrack(captionTracks) {
  const tracks = Array.isArray(captionTracks) ? captionTracks : [];
  if (tracks.length === 0) return null;
  const preferredLanguages = ['en', 'en-US', 'en-IN', 'hi', 'hi-IN'];
  for (const lang of preferredLanguages) {
    const manual = tracks.find(track => track.languageCode === lang && track.kind !== 'asr');
    if (manual) return manual;
    const any = tracks.find(track => track.languageCode === lang);
    if (any) return any;
  }
  return tracks.find(track => track.kind !== 'asr') || tracks[0];
}

function json3ToText(json) {
  const parts = [];
  for (const event of json.events || []) {
    for (const seg of event.segs || []) {
      if (seg.utf8) parts.push(seg.utf8);
    }
  }
  return parts.join(' ').replace(/\s+/g, ' ').trim();
}

function xmlTranscriptToText(xml) {
  const parts = [];
  const regex = /<text[^>]*>([\s\S]*?)<\/text>/g;
  let match;
  while ((match = regex.exec(xml)) !== null) parts.push(htmlDecode(match[1]));
  return parts.join(' ').replace(/\s+/g, ' ').trim();
}

async function fetchText(url, options = {}) {
  const response = await fetch(url, {
    ...options,
    headers: {
      'User-Agent': 'Mozilla/5.0 travel-companion-vlog-ingester/1.0',
      ...(options.headers || {})
    }
  });
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  return response.text();
}

async function fetchJson(url, options = {}) {
  const response = await fetch(url, {
    ...options,
    headers: {
      'User-Agent': 'Mozilla/5.0 travel-companion-vlog-ingester/1.0',
      ...(options.headers || {})
    }
  });
  if (!response.ok) {
    const body = await response.text().catch(() => '');
    throw new Error(`HTTP ${response.status}: ${body.slice(0, 200)}`);
  }
  return response.json();
}

function getProviderOrder(args) {
  const raw = args.providers || (process.env.TRAVEL_COMPANION_TRANSCRIPT_PROVIDERS || '').split(',').map(item => item.trim()).filter(Boolean);
  return raw.length ? raw : DEFAULT_PROVIDERS;
}

function getVlogCuratorAgentId(config, requestedAgentId = '') {
  const explicit = requestedAgentId || process.env.TRAVEL_COMPANION_VLOG_CURATOR_AGENT_ID || process.env.OPENCLAW_VLOG_CURATOR_AGENT_ID || DEFAULT_VLOG_CURATOR_AGENT_ID;
  const agentConfig = config.agents?.list?.find(agent => agent.id === explicit);
  return agentConfig?.id || explicit;
}
async function fetchFixtureTranscript(inputUrl) {
  if (process.env.TRAVEL_COMPANION_TRANSCRIPT_UNAVAILABLE === '1') {
    return { skipped: true, reason: 'transcript_unavailable_fixture' };
  }
  if (!process.env.TRAVEL_COMPANION_TRANSCRIPT_TEXT) return null;
  return {
    kind: 'transcript',
    provider: 'fixture',
    transcript: process.env.TRAVEL_COMPANION_TRANSCRIPT_TEXT,
    title: process.env.TRAVEL_COMPANION_TRANSCRIPT_TITLE || 'Fixture YouTube transcript',
    videoId: extractVideoId(inputUrl) || 'fixture-video',
    transcriptSource: 'env_fixture',
    language: process.env.TRAVEL_COMPANION_TRANSCRIPT_LANGUAGE || 'unknown'
  };
}

function runPythonTranscript(videoId, languages) {
  const python = process.env.TRAVEL_COMPANION_PYTHON || 'python';
  const code = String.raw`
import json, sys
video_id = sys.argv[1]
languages = [x for x in sys.argv[2].split(',') if x]
try:
    from youtube_transcript_api import YouTubeTranscriptApi
except Exception as exc:
    print(json.dumps({"ok": False, "reason": "youtube_transcript_api_not_installed", "error": str(exc)}))
    sys.exit(0)
try:
    try:
        api = YouTubeTranscriptApi()
        transcript = api.fetch(video_id, languages=languages)
        snippets = []
        for item in transcript:
            text = getattr(item, 'text', None)
            if text is None and isinstance(item, dict):
                text = item.get('text')
            if text:
                snippets.append(text)
    except Exception:
        transcript = YouTubeTranscriptApi.get_transcript(video_id, languages=languages)
        snippets = [item.get('text', '') for item in transcript if item.get('text')]
    print(json.dumps({"ok": True, "transcript": " ".join(snippets)}))
except Exception as exc:
    print(json.dumps({"ok": False, "reason": "python_provider_failed", "error": str(exc)}))
`;

  return new Promise((resolve) => {
    execFile(python, ['-c', code, videoId, languages.join(',')], { timeout: 30000, maxBuffer: 10 * 1024 * 1024 }, (error, stdout) => {
      if (error && !stdout) {
        resolve({ ok: false, reason: 'python_provider_failed', error: error.message });
        return;
      }
      try {
        resolve(JSON.parse(stdout || '{}'));
      } catch (err) {
        resolve({ ok: false, reason: 'python_provider_bad_json', error: err.message });
      }
    });
  });
}

async function fetchPythonTranscript(inputUrl) {
  const videoId = extractVideoId(inputUrl);
  if (!videoId) return { skipped: true, reason: 'missing_video_id' };
  if (process.env.TRAVEL_COMPANION_PYTHON_TRANSCRIPT_TEXT) {
    return {
      kind: 'transcript',
      provider: 'python',
      transcript: process.env.TRAVEL_COMPANION_PYTHON_TRANSCRIPT_TEXT,
      title: process.env.TRAVEL_COMPANION_TRANSCRIPT_TITLE || '',
      videoId,
      transcriptSource: 'youtube_transcript_api_fixture',
      language: process.env.TRAVEL_COMPANION_TRANSCRIPT_LANGUAGE || 'unknown'
    };
  }
  const languages = (process.env.TRAVEL_COMPANION_TRANSCRIPT_LANGUAGES || 'en,en-US,en-IN,hi,hi-IN').split(',').map(item => item.trim()).filter(Boolean);
  const result = await runPythonTranscript(videoId, languages);
  if (!result.ok || !result.transcript) return { skipped: true, reason: result.reason || 'python_provider_failed' };
  return {
    kind: 'transcript',
    provider: 'python',
    transcript: result.transcript,
    title: '',
    videoId,
    transcriptSource: 'youtube_transcript_api',
    language: languages[0] || 'unknown'
  };
}

function supadataTranscriptToText(payload) {
  if (typeof payload?.text === 'string') return payload.text;
  if (typeof payload?.content === 'string') return payload.content;
  if (typeof payload?.transcript === 'string') return payload.transcript;
  const arrays = [payload?.content, payload?.transcript, payload?.segments, payload?.data?.content, payload?.data?.transcript, payload?.data?.segments];
  for (const arr of arrays) {
    if (Array.isArray(arr)) {
      return arr.map(item => typeof item === 'string' ? item : (item.text || item.content || item.snippet || '')).filter(Boolean).join(' ');
    }
  }
  return '';
}

async function fetchSupadataTranscript(inputUrl) {
  if (process.env.TRAVEL_COMPANION_SUPADATA_TRANSCRIPT_TEXT) {
    return {
      kind: 'transcript',
      provider: 'supadata',
      transcript: process.env.TRAVEL_COMPANION_SUPADATA_TRANSCRIPT_TEXT,
      title: process.env.TRAVEL_COMPANION_TRANSCRIPT_TITLE || '',
      videoId: extractVideoId(inputUrl) || '',
      transcriptSource: 'supadata_fixture',
      language: process.env.TRAVEL_COMPANION_TRANSCRIPT_LANGUAGE || 'unknown'
    };
  }
  const apiKey = process.env.SUPADATA_API_KEY || '';
  if (!apiKey) return { skipped: true, reason: 'supadata_not_configured' };
  const endpoint = process.env.SUPADATA_TRANSCRIPT_ENDPOINT || 'https://api.supadata.ai/v1/youtube/transcript';
  const url = new URL(endpoint);
  url.searchParams.set('url', inputUrl);
  const payload = await fetchJson(url.toString(), { headers: { 'x-api-key': apiKey } });
  const transcript = supadataTranscriptToText(payload).replace(/\s+/g, ' ').trim();
  if (!transcript) return { skipped: true, reason: 'supadata_empty_transcript' };
  return {
    kind: 'transcript',
    provider: 'supadata',
    transcript,
    title: payload.title || payload.data?.title || '',
    videoId: extractVideoId(inputUrl) || payload.videoId || payload.data?.videoId || '',
    transcriptSource: 'supadata',
    language: payload.language || payload.data?.language || 'unknown'
  };
}

async function fetchDirectTranscript(inputUrl) {
  const videoId = extractVideoId(inputUrl);
  if (!videoId) return { skipped: true, reason: 'missing_video_id' };
  const html = await fetchText(`https://www.youtube.com/watch?v=${encodeURIComponent(videoId)}`);
  const title = parseTitle(html);
  const tracksJson = extractBalancedJsonAfterKey(html, 'captionTracks', '[', ']');
  if (!tracksJson) return { skipped: true, reason: 'no_caption_tracks', title, videoId };

  let captionTracks;
  try {
    captionTracks = decodeMaybeEscapedJson(tracksJson);
  } catch {
    return { skipped: true, reason: 'caption_parse_failed', title, videoId };
  }
  const track = chooseCaptionTrack(captionTracks);
  if (!track?.baseUrl) return { skipped: true, reason: 'no_usable_caption_track', title, videoId };

  const baseUrl = String(track.baseUrl).replace(/\\u0026/g, '&');
  const timedTextUrl = new URL(baseUrl);
  timedTextUrl.searchParams.set('fmt', 'json3');
  let transcriptText = '';
  try {
    const jsonText = await fetchText(timedTextUrl.toString());
    transcriptText = json3ToText(JSON.parse(jsonText));
  } catch {
    try {
      const xmlText = await fetchText(baseUrl);
      transcriptText = xmlTranscriptToText(xmlText);
    } catch {
      return { skipped: true, reason: 'timedtext_fetch_failed', title, videoId };
    }
  }
  if (!transcriptText) return { skipped: true, reason: 'empty_direct_transcript', title, videoId };
  return {
    kind: 'transcript',
    provider: 'direct',
    transcript: transcriptText,
    title,
    videoId,
    transcriptSource: track.kind === 'asr' ? 'youtube_auto_caption' : 'youtube_caption',
    language: track.languageCode || 'unknown'
  };
}

async function fetchTranscriptWithProviders(inputUrl, args) {
  const fixture = await fetchFixtureTranscript(inputUrl);
  if (fixture?.kind === 'transcript') return fixture;
  if (fixture?.skipped) return fixture;

  const providers = getProviderOrder(args);
  const failures = [];
  for (const provider of providers) {
    try {
      let result = null;
      if (provider === 'python') result = await fetchPythonTranscript(inputUrl);
      else if (provider === 'supadata') result = await fetchSupadataTranscript(inputUrl);
      else if (provider === 'direct') result = await fetchDirectTranscript(inputUrl);
      else if (provider === 'gemini') {
        failures.push({ provider, reason: 'gemini_is_insight_provider' });
        continue;
      } else {
        failures.push({ provider, reason: 'unknown_provider' });
        continue;
      }
      if (result?.kind === 'transcript' && result.transcript) return result;
      failures.push({ provider, reason: result?.reason || 'transcript_unavailable' });
    } catch (err) {
      failures.push({ provider, reason: 'provider_error', error: err.message });
    }
  }
  return { skipped: true, reason: 'transcript_unavailable', failures };
}

function defaultCity(city) {
  return {
    city: cityKey(city),
    commute_guide: { methods: [] },
    scams_warnings: [],
    landmark_directory: {},
    dining_directory: {},
    city_insights: defaultCityInsights(),
    vlog_insights: defaultVlogInsights()
  };
}

function defaultVlogInsights(base = {}) {
  return {
    sources: Array.isArray(base.sources) ? base.sources : [],
    itinerary_patterns: Array.isArray(base.itinerary_patterns) ? base.itinerary_patterns : [],
    local_tips: Array.isArray(base.local_tips) ? base.local_tips : [],
    place_mentions: Array.isArray(base.place_mentions) ? base.place_mentions : [],
    warnings: Array.isArray(base.warnings) ? base.warnings : [],
    experience_summaries: Array.isArray(base.experience_summaries) ? base.experience_summaries : []
  };
}

function isPlainObject(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function defaultCityInsights(base = {}) {
  return {
    overview: Array.isArray(base.overview) ? base.overview : [],
    landmarks: Array.isArray(base.landmarks) ? base.landmarks : [],
    food: Array.isArray(base.food) ? base.food : [],
    commute: Array.isArray(base.commute) ? base.commute : [],
    scams_warnings: Array.isArray(base.scams_warnings) ? base.scams_warnings : [],
    stay_areas: Array.isArray(base.stay_areas) ? base.stay_areas : [],
    itinerary_patterns: Array.isArray(base.itinerary_patterns) ? base.itinerary_patterns : [],
    budget_tips: Array.isArray(base.budget_tips) ? base.budget_tips : [],
    season_weather: Array.isArray(base.season_weather) ? base.season_weather : [],
    local_tips: Array.isArray(base.local_tips) ? base.local_tips : [],
    audience_fit: {
      friends: Array.isArray(base.audience_fit?.friends) ? base.audience_fit.friends : [],
      couples: Array.isArray(base.audience_fit?.couples) ? base.audience_fit.couples : [],
      family: Array.isArray(base.audience_fit?.family) ? base.audience_fit.family : [],
      solo: Array.isArray(base.audience_fit?.solo) ? base.audience_fit.solo : [],
      mixed: Array.isArray(base.audience_fit?.mixed) ? base.audience_fit.mixed : []
    },
    trip_length_fit: {
      half_day: Array.isArray(base.trip_length_fit?.half_day) ? base.trip_length_fit.half_day : [],
      one_day: Array.isArray(base.trip_length_fit?.one_day) ? base.trip_length_fit.one_day : [],
      weekend_2_3_days: Array.isArray(base.trip_length_fit?.weekend_2_3_days) ? base.trip_length_fit.weekend_2_3_days : [],
      short_trip_4_7_days: Array.isArray(base.trip_length_fit?.short_trip_4_7_days) ? base.trip_length_fit.short_trip_4_7_days : [],
      under_1_month: Array.isArray(base.trip_length_fit?.under_1_month) ? base.trip_length_fit.under_1_month : []
    }
  };
}

const PUBLIC_INSIGHT_BLOCKED_KEYS = new Set([
  'source_url',
  'source_title',
  'source_id',
  'video_id',
  'provider',
  'transcript_source',
  'transcript_retained',
  'ingested_at',
  'discovery_query',
  'discovery_score',
  'quality_score',
  'channel',
  'view_count',
  'upload_date',
  'duration_seconds',
  'tags',
  'trip_style_tags'
]);

function stripPublicInsightMetadata(value) {
  if (Array.isArray(value)) return value.map(stripPublicInsightMetadata).filter(item => item !== undefined);
  if (!value || typeof value !== 'object') return value;
  const next = {};
  for (const [key, child] of Object.entries(value)) {
    if (PUBLIC_INSIGHT_BLOCKED_KEYS.has(key)) continue;
    next[key] = stripPublicInsightMetadata(child);
  }
  return next;
}

function insightText(item) {
  if (item === null || item === undefined) return '';
  if (typeof item === 'string') return item;
  if (typeof item !== 'object') return String(item);
  return item.text || item.summary || item.tip || item.warning || item.pattern || item.details || item.context || item.description || item.name || JSON.stringify(item);
}

function normalizePublicInsightList(list) {
  const seen = new Set();
  const out = [];
  for (const raw of Array.isArray(list) ? list : []) {
    const cleaned = stripPublicInsightMetadata(raw);
    const text = insightText(cleaned).trim();
    if (!text) continue;
    const key = text.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(typeof cleaned === 'object' && cleaned !== null ? cleaned : text);
  }
  return out;
}

function mergeInsightLists(left, right) {
  return normalizePublicInsightList([...(Array.isArray(left) ? left : []), ...(Array.isArray(right) ? right : [])]);
}

function mergeInsightGroups(left = {}, right = {}) {
  const keys = new Set([...Object.keys(isPlainObject(left) ? left : {}), ...Object.keys(isPlainObject(right) ? right : {})]);
  const out = {};
  for (const key of keys) out[key] = mergeInsightLists(left?.[key], right?.[key]);
  return out;
}

function legacyDirectoryToCityInsights(directory) {
  if (!isPlainObject(directory)) return [];
  return Object.entries(directory).map(([key, value]) => {
    if (typeof value === 'string') return { name: key.replace(/_/g, ' '), note: value };
    if (isPlainObject(value)) return { name: value.name || key.replace(/_/g, ' '), ...stripPublicInsightMetadata(value) };
    return { name: key.replace(/_/g, ' '), note: String(value) };
  });
}

function legacyVlogToCityInsights(vlogInsights = {}) {
  return {
    overview: normalizePublicInsightList(vlogInsights.experience_summaries),
    landmarks: normalizePublicInsightList(vlogInsights.place_mentions),
    itinerary_patterns: normalizePublicInsightList(vlogInsights.itinerary_patterns),
    local_tips: normalizePublicInsightList(vlogInsights.local_tips),
    scams_warnings: normalizePublicInsightList(vlogInsights.warnings)
  };
}

function incomingToCityInsights(incoming = {}) {
  if (isPlainObject(incoming.city_insights)) return defaultCityInsights(stripPublicInsightMetadata(incoming.city_insights));
  const fromVlog = legacyVlogToCityInsights(incoming.vlog_insights || {});
  return defaultCityInsights({
    ...fromVlog,
    landmarks: mergeInsightLists(legacyDirectoryToCityInsights(incoming.landmark_directory), fromVlog.landmarks),
    food: legacyDirectoryToCityInsights(incoming.dining_directory),
    commute: Array.isArray(incoming.commute_guide?.methods) ? incoming.commute_guide.methods : [],
    scams_warnings: mergeInsightLists(incoming.scams_warnings, fromVlog.scams_warnings)
  });
}

function mergeCityInsights(existing, incoming) {
  const left = defaultCityInsights(existing);
  const right = incomingToCityInsights(incoming);
  return {
    overview: mergeInsightLists(left.overview, right.overview),
    landmarks: mergeInsightLists(left.landmarks, right.landmarks),
    food: mergeInsightLists(left.food, right.food),
    commute: mergeInsightLists(left.commute, right.commute),
    scams_warnings: mergeInsightLists(left.scams_warnings, right.scams_warnings),
    stay_areas: mergeInsightLists(left.stay_areas, right.stay_areas),
    itinerary_patterns: mergeInsightLists(left.itinerary_patterns, right.itinerary_patterns),
    budget_tips: mergeInsightLists(left.budget_tips, right.budget_tips),
    season_weather: mergeInsightLists(left.season_weather, right.season_weather),
    local_tips: mergeInsightLists(left.local_tips, right.local_tips),
    audience_fit: mergeInsightGroups(left.audience_fit, right.audience_fit),
    trip_length_fit: mergeInsightGroups(left.trip_length_fit, right.trip_length_fit)
  };
}

function dedupeArray(items) {
  const seen = new Set();
  const out = [];
  for (const item of items || []) {
    const key = JSON.stringify(item);
    if (!seen.has(key)) {
      seen.add(key);
      out.push(item);
    }
  }
  return out;
}

function mergeObjects(base, incoming) {
  return {
    ...(base && typeof base === 'object' && !Array.isArray(base) ? base : {}),
    ...(incoming && typeof incoming === 'object' && !Array.isArray(incoming) ? incoming : {})
  };
}

function removeTranscriptFields(value) {
  if (Array.isArray(value)) return value.map(removeTranscriptFields);
  if (!value || typeof value !== 'object') return value;
  const next = {};
  for (const [key, child] of Object.entries(value)) {
    if (BLOCKED_TRANSCRIPT_KEYS.has(key.toLowerCase())) continue;
    next[key] = removeTranscriptFields(child);
  }
  return next;
}

function applyInsightDefaults(insights, sourceMeta) {
  const next = defaultVlogInsights(insights);
  const source = {
    source_id: sourceMeta.source_id,
    source_url: sourceMeta.source_url,
    source_title: sourceMeta.source_title,
    video_id: sourceMeta.video_id,
    provider: sourceMeta.provider,
    transcript_source: sourceMeta.transcript_source,
    tags: sourceMeta.tags,
    channel: sourceMeta.channel,
    view_count: sourceMeta.view_count,
    upload_date: sourceMeta.upload_date,
    duration_seconds: sourceMeta.duration_seconds,
    discovery_query: sourceMeta.discovery_query,
    discovery_score: sourceMeta.discovery_score,
    quality_score: sourceMeta.quality_score,
    transcript_retained: false,
    ingested_at: sourceMeta.ingested_at
  };
  if (!next.sources.some(item => item.source_url === source.source_url && item.provider === source.provider)) {
    next.sources.push(source);
  }
  for (const key of ['itinerary_patterns', 'local_tips', 'place_mentions', 'warnings', 'experience_summaries']) {
    next[key] = next[key].map(item => {
      if (item && typeof item === 'object' && !Array.isArray(item)) {
        return { source_url: sourceMeta.source_url, source_title: sourceMeta.source_title, tags: sourceMeta.tags, ingested_at: sourceMeta.ingested_at, ...item };
      }
      return { text: String(item), source_url: sourceMeta.source_url, source_title: sourceMeta.source_title, tags: sourceMeta.tags, confidence: 0.5, ingested_at: sourceMeta.ingested_at };
    });
  }
  return next;
}

function mergeVlogInsights(existing, incoming, sourceMeta) {
  const left = defaultVlogInsights(existing);
  const right = applyInsightDefaults(incoming, sourceMeta);
  return {
    sources: dedupeArray([...left.sources, ...right.sources]),
    itinerary_patterns: dedupeArray([...left.itinerary_patterns, ...right.itinerary_patterns]),
    local_tips: dedupeArray([...left.local_tips, ...right.local_tips]),
    place_mentions: dedupeArray([...left.place_mentions, ...right.place_mentions]),
    warnings: dedupeArray([...left.warnings, ...right.warnings]),
    experience_summaries: dedupeArray([...left.experience_summaries, ...right.experience_summaries])
  };
}

function mergeCity(existing, incoming, city, sourceMeta) {
  const cleanedIncoming = removeTranscriptFields(incoming || {});
  const base = { ...defaultCity(city), ...(existing && typeof existing === 'object' ? existing : {}) };
  return {
    ...base,
    city: cleanedIncoming.city || base.city || cityKey(city),
    commute_guide: mergeObjects(base.commute_guide, cleanedIncoming.commute_guide),
    scams_warnings: dedupeArray([...(base.scams_warnings || []), ...(cleanedIncoming.scams_warnings || [])]),
    landmark_directory: mergeObjects(base.landmark_directory, cleanedIncoming.landmark_directory),
    dining_directory: mergeObjects(base.dining_directory, cleanedIncoming.dining_directory),
    city_insights: mergeCityInsights(base.city_insights, cleanedIncoming),
    vlog_insights: mergeVlogInsights(base.vlog_insights, cleanedIncoming.vlog_insights || {}, sourceMeta),
    last_updated: sourceMeta.ingested_at
  };
}

function parseJsonContent(content) {
  let text = String(content || '').trim();
  if (text.startsWith('```')) text = text.replace(/^```json\s*/, '').replace(/^```\s*/, '').replace(/\s*```$/, '');
  try {
    return JSON.parse(text);
  } catch {
    const match = text.match(/\{[\s\S]*\}/);
    if (match) return JSON.parse(match[0]);
    throw new Error('Failed to parse JSON model output.');
  }
}

function buildExtractionPrompts({ existingCity, city, url, title, videoId, tags, transcript, transcriptSource, directVideoMode = false }) {
  const systemPrompt = `You are the Public Travel Vlog Knowledge Extractor.
Extract public, travel-useful city knowledge from one YouTube travel vlog and merge it into the provided city guide.
Never store full transcript text. Never store private user data, credentials, exact private schedules, or claims that require live verification as fixed facts.
Focus on itinerary patterns, local tips, place mentions, warnings, budget notes, family/solo/group suitability, commute hacks, timing, queue/crowd/heat notes, mistakes, regrets, and experience summaries.
Use the provided trip-style tags only to decide which audience and trip-length buckets an insight belongs in.
The city_insights field must contain only useful travel knowledge. Do not include source_url, source_title, source_id, video_id, provider, transcript_source, transcript_retained, ingested_at, discovery metadata, tags, channel, view counts, upload dates, or any video/transcript labels inside city_insights.
Return strict JSON only with this shape:
{
  "has_updates": true or false,
  "updated_city": {
    "city": "lowercase city",
    "commute_guide": { "methods": [] },
    "scams_warnings": [],
    "landmark_directory": {},
    "dining_directory": {},
    "city_insights": {
      "overview": [],
      "landmarks": [],
      "food": [],
      "commute": [],
      "scams_warnings": [],
      "stay_areas": [],
      "itinerary_patterns": [],
      "budget_tips": [],
      "season_weather": [],
      "local_tips": [],
      "audience_fit": { "friends": [], "couples": [], "family": [], "solo": [], "mixed": [] },
      "trip_length_fit": { "half_day": [], "one_day": [], "weekend_2_3_days": [], "short_trip_4_7_days": [], "under_1_month": [] }
    }
  }
}`;
  const transcriptBlock = directVideoMode
    ? 'Analyze the attached/provided YouTube URL directly. Do not quote or reproduce long transcript/video text.'
    : `Transcript text for extraction only. Do not copy it into output:\n${transcript}`;
  const userPrompt = `City: ${city}
Source URL: ${url}
Video ID: ${videoId}
Video title: ${title || 'unknown'}
Transcript source: ${transcriptSource}
Trip-style tags: ${JSON.stringify(tags)}

Existing city guide JSON:
${JSON.stringify(existingCity, null, 2)}

${transcriptBlock}`;
  return { systemPrompt, userPrompt };
}

async function callOpenClawCompletions({ configPath, existingCity, city, url, title, videoId, tags, transcript, transcriptSource, curatorAgentId }) {
  const config = JSON.parse(fs.readFileSync(configPath, 'utf8'));
  const port = config.gateway?.port || 18789;
  const token = config.gateway?.auth?.token || '';
  const model = `openclaw/${getVlogCuratorAgentId(config, curatorAgentId)}`;
  const transcriptLimit = Number(process.env.TRAVEL_COMPANION_VLOG_TRANSCRIPT_CHAR_LIMIT || 70000);
  const safeTranscriptLimit = Number.isFinite(transcriptLimit) && transcriptLimit > 0 ? transcriptLimit : 70000;
  const transcriptForPrompt = transcript.length > safeTranscriptLimit ? `${transcript.slice(0, safeTranscriptLimit)}\n\n[Transcript truncated for processing.]` : transcript;
  const { systemPrompt, userPrompt } = buildExtractionPrompts({ existingCity, city, url, title, videoId, tags, transcript: transcriptForPrompt, transcriptSource });
  const response = await fetch(`http://127.0.0.1:${port}/v1/chat/completions`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
    body: JSON.stringify({ model, messages: [{ role: 'system', content: systemPrompt }, { role: 'user', content: userPrompt }], response_format: { type: 'json_object' } })
  });
  if (!response.ok) throw new Error(`HTTP ${response.status}: ${(await response.text()).slice(0, 200)}`);
  const result = await response.json();
  return parseJsonContent(result.choices?.[0]?.message?.content || '');
}

async function callGeminiInsights({ existingCity, city, url, title, videoId, tags }) {
  if (process.env.TRAVEL_COMPANION_GEMINI_RESPONSE_JSON) {
    return parseJsonContent(process.env.TRAVEL_COMPANION_GEMINI_RESPONSE_JSON);
  }
  const apiKey = process.env.GEMINI_API_KEY || '';
  if (!apiKey) return { skipped: true, reason: 'gemini_not_configured' };
  const model = process.env.GEMINI_MODEL || 'gemini-2.5-flash';
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`;
  const { systemPrompt, userPrompt } = buildExtractionPrompts({ existingCity, city, url, title, videoId, tags, transcriptSource: 'gemini_youtube_url', directVideoMode: true });
  const payload = {
    systemInstruction: { parts: [{ text: systemPrompt }] },
    contents: [{ role: 'user', parts: [{ text: userPrompt }, { file_data: { file_uri: url } }] }],
    generationConfig: { responseMimeType: 'application/json' }
  };
  const response = await fetch(`${endpoint}?key=${encodeURIComponent(apiKey)}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });
  if (!response.ok) return { skipped: true, reason: 'gemini_request_failed' };
  const result = await response.json();
  const content = result.candidates?.[0]?.content?.parts?.map(part => part.text || '').join('\n') || '';
  if (!content) return { skipped: true, reason: 'gemini_empty_response' };
  return parseJsonContent(content);
}

async function extractInsights({ transcriptResult, args, existingCity, cityFilePath, configPath }) {
  const city = args.city;
  const url = args.url;
  const tags = buildTags(args, transcriptResult);
  if (transcriptResult?.kind === 'transcript') {
    return {
      extraction: await callOpenClawCompletions({
        configPath,
        existingCity,
        city,
        url,
        title: args.title || transcriptResult.title || '',
        videoId: transcriptResult.videoId || extractVideoId(url) || '',
        tags,
        transcript: transcriptResult.transcript,
        transcriptSource: transcriptResult.transcriptSource || transcriptResult.provider,
        curatorAgentId: args.curator_agent_id
      }),
      sourceMeta: buildSourceMeta(args, transcriptResult, tags)
    };
  }
  const providerOrder = getProviderOrder(args);
  if (!providerOrder.includes('gemini')) return { skipped: true, reason: transcriptResult?.reason || 'transcript_unavailable' };
  const geminiExtraction = await callGeminiInsights({ existingCity, city, url, title: args.title || '', videoId: extractVideoId(url) || '', tags });
  if (geminiExtraction?.skipped) return geminiExtraction;
  const geminiResult = { provider: 'gemini', title: args.title || '', videoId: extractVideoId(url) || '', transcriptSource: 'gemini_youtube_url', language: args.tags.language || 'unknown' };
  return { extraction: geminiExtraction, sourceMeta: buildSourceMeta(args, geminiResult, tags) };
}

function buildTags(args, transcriptResult = {}) {
  return {
    budget_level: 'unknown',
    traveler_type: 'unknown',
    trip_vibe: 'unknown',
    creator_type: 'unknown',
    risk_profile: 'unknown',
    language: transcriptResult.language || 'unknown',
    season_context: 'unknown',
    ...args.tags
  };
}

function optionalNumber(value) {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : undefined;
}

function optionalString(value) {
  return value === undefined || value === null ? undefined : String(value);
}

function buildSourceMeta(args, transcriptResult, tags) {
  const ingestedAt = new Date().toISOString();
  return {
    source_id: `youtube_${transcriptResult.videoId || extractVideoId(args.url) || Date.now()}`,
    source_url: args.url,
    source_title: args.title || transcriptResult.title || '',
    video_id: transcriptResult.videoId || extractVideoId(args.url) || '',
    provider: transcriptResult.provider || 'unknown',
    transcript_source: transcriptResult.transcriptSource || transcriptResult.provider || 'unknown',
    tags,
    channel: optionalString(args.channel),
    view_count: optionalNumber(args.view_count),
    upload_date: optionalString(args.upload_date),
    duration_seconds: optionalNumber(args.duration_seconds),
    discovery_query: optionalString(args.discovery_query),
    discovery_score: optionalNumber(args.discovery_score),
    quality_score: optionalNumber(args.quality_score),
    ingested_at: ingestedAt
  };
}

async function main() {
  const args = parseArgs(process.argv);
  if (!args.city || !args.url) {
    throw new Error('Usage: node scripts/vlog-knowledge-ingester.mjs --city <city> --url <youtube_url> [--budget-level low_budget] [--providers python,supadata,gemini,direct] [--curator-agent-id travel-companion] [--dry-run] [--transcript-only]');
  }
  const DB_PATH = process.env.TRAVEL_COMPANION_DB_PATH || path.join(process.env.TRAVEL_COMPANION_DATA_DIR || '/home/node/.openclaw/workspace/projects/travel-companion/data', 'travel_companion.db');
  const DATA_DIR = path.dirname(DB_PATH);
  const CITIES_DIR = path.join(DATA_DIR, 'cities');
  const configPath = process.env.OPENCLAW_CONFIG_PATH || path.join(os.homedir(), '.openclaw', 'openclaw.json');
  const cityFilePath = path.join(CITIES_DIR, safeCityFilename(args.city));

  log(`Started vlog ingestion city=${args.city} url=${args.url} providers=${getProviderOrder(args).join(',')}`);
  fs.mkdirSync(CITIES_DIR, { recursive: true });
  const existingCity = fs.existsSync(cityFilePath) ? JSON.parse(fs.readFileSync(cityFilePath, 'utf8')) : defaultCity(args.city);

  const transcriptResult = await fetchTranscriptWithProviders(args.url, args);
  if (args.transcriptOnly) {
    if (transcriptResult?.kind === 'transcript') {
      const summary = {
        success: true,
        transcript_only: true,
        city: cityKey(args.city),
        url: args.url,
        provider: transcriptResult.provider,
        transcript_source: transcriptResult.transcriptSource || transcriptResult.provider,
        video_id: transcriptResult.videoId || extractVideoId(args.url) || '',
        title: transcriptResult.title || '',
        language: transcriptResult.language || 'unknown',
        transcript_chars: transcriptResult.transcript.length
      };
      log(`Transcript-only success provider=${summary.provider} chars=${summary.transcript_chars}`);
      console.log(JSON.stringify(summary, null, 2));
      return;
    }
    const skipped = { success: true, transcript_only: true, skipped: true, reason: transcriptResult?.reason || 'transcript_unavailable', failures: transcriptResult?.failures || [], city: cityKey(args.city), url: args.url };
    log(`Transcript-only skipped: ${skipped.reason}`);
    console.log(JSON.stringify(skipped, null, 2));
    return;
  }
  if (transcriptResult?.skipped && !getProviderOrder(args).includes('gemini')) {
    const skipped = { success: true, skipped: true, reason: transcriptResult.reason || 'transcript_unavailable', failures: transcriptResult.failures || [], city: cityKey(args.city), url: args.url };
    log(`Skipped vlog ingestion: ${skipped.reason}`);
    if (args.dryRun) console.log(JSON.stringify(skipped, null, 2));
    return;
  }

  if (!fs.existsSync(configPath) && transcriptResult?.kind === 'transcript') throw new Error(`Config file not found at ${configPath}`);
  const insightResult = await extractInsights({ transcriptResult, args, existingCity, cityFilePath, configPath });
  if (insightResult?.skipped) {
    const skipped = { success: true, skipped: true, reason: insightResult.reason || 'insights_unavailable', city: cityKey(args.city), url: args.url };
    log(`Skipped vlog ingestion: ${skipped.reason}`);
    if (args.dryRun) console.log(JSON.stringify(skipped, null, 2));
    return;
  }
  const { extraction, sourceMeta } = insightResult;
  if (!extraction?.has_updates) {
    const noUpdate = { success: true, skipped: false, has_updates: false, city: cityKey(args.city), url: args.url, provider: sourceMeta.provider };
    log('No city insights extracted.');
    if (args.dryRun) console.log(JSON.stringify(noUpdate, null, 2));
    return;
  }

  const updatedCity = mergeCity(existingCity, extraction.updated_city || {}, args.city, sourceMeta);
  if (args.dryRun) {
    console.log(JSON.stringify({ success: true, dry_run: true, provider: sourceMeta.provider, updated_city: updatedCity }, null, 2));
    return;
  }
  fs.writeFileSync(cityFilePath, JSON.stringify(updatedCity, null, 2), 'utf8');
  log(`Saved city insights to ${cityFilePath} provider=${sourceMeta.provider}`);
  console.log(JSON.stringify({ success: true, city: updatedCity.city, provider: sourceMeta.provider, path: cityFilePath }, null, 2));
}

main().catch((err) => {
  log(`Error: ${err.message}\n${err.stack}`);
  console.error(redactSecrets(err.message));
  process.exit(1);
});
