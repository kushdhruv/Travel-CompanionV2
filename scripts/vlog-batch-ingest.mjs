import fs from 'node:fs';
import path from 'node:path';
import { execFile } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

function parseArgs(argv) {
  const args = {
    manifest: path.join(__dirname, '..', 'data', 'vlog-sources', 'popular-india-cities.json'),
    dryRun: false,
    transcriptOnly: false,
    limit: null,
    providers: '',
    curatorAgentId: '',
    perItemTimeoutMs: Number(process.env.TRAVEL_COMPANION_VLOG_BATCH_TIMEOUT_MS || 180000)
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
    if (key === 'manifest') args.manifest = value;
    else if (key === 'limit') args.limit = Number(value);
    else if (key === 'providers') args.providers = value;
    else if (key === 'curator-agent-id') args.curatorAgentId = value;
    else if (key === 'per-item-timeout-ms') args.perItemTimeoutMs = Number(value);
  }
  return args;
}

function redactSecrets(value) {
  return String(value || '')
    .replace(/sd_[A-Za-z0-9_\-]{12,}/g, '[REDACTED_SUPADATA_KEY]')
    .replace(/AIza[0-9A-Za-z_\-]{20,}/g, '[REDACTED_GEMINI_KEY]')
    .replace(/AQ\.[0-9A-Za-z_\-]{20,}/g, '[REDACTED_GEMINI_KEY]');
}

function log(message) {
  const DB_PATH = process.env.TRAVEL_COMPANION_DB_PATH || path.join(process.env.TRAVEL_COMPANION_DATA_DIR || '/home/node/.openclaw/workspace/projects/travel-companion/data', 'travel_companion.db');
  const dataDir = path.dirname(DB_PATH);
  const diagDir = path.join(dataDir, 'diagnostics');
  fs.mkdirSync(diagDir, { recursive: true });
  fs.appendFileSync(path.join(diagDir, 'vlog-batch-ingest.log'), `[${new Date().toISOString()}] ${redactSecrets(message)}\n`, 'utf8');
}

function loadManifest(manifestPath) {
  const raw = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
  const sources = Array.isArray(raw) ? raw : raw.sources;
  if (!Array.isArray(sources)) throw new Error('Manifest must be an array or an object with a sources array.');
  return sources.filter(item => item && item.city && item.url);
}

function buildArgs(source, options) {
  const args = [
    path.join(__dirname, 'vlog-knowledge-ingester.mjs'),
    '--city', source.city,
    '--url', source.url
  ];
  const tagMap = {
    budget_level: 'budget-level',
    traveler_type: 'traveler-type',
    trip_vibe: 'trip-vibe',
    creator_type: 'creator-type',
    risk_profile: 'risk-profile',
    language: 'language',
    season_context: 'season-context'
  };
  for (const [key, flag] of Object.entries(tagMap)) {
    if (source[key]) args.push(`--${flag}`, String(source[key]));
  }
  if (options.providers) args.push('--providers', options.providers);
  if (options.curatorAgentId) args.push('--curator-agent-id', options.curatorAgentId);
  if (options.dryRun) args.push('--dry-run');
  if (options.transcriptOnly) args.push('--transcript-only');
  return args;
}

function runOne(source, options) {
  return new Promise((resolve) => {
    const startedAt = Date.now();
    execFile('node', buildArgs(source, options), {
      env: process.env,
      timeout: Number(options.perItemTimeoutMs || 180000),
      maxBuffer: 10 * 1024 * 1024
    }, (error, stdout, stderr) => {
      const durationMs = Date.now() - startedAt;
      let parsed = null;
      try {
        parsed = JSON.parse(stdout || '{}');
      } catch {}
      const result = {
        city: source.city,
        url: source.url,
        ok: !error && parsed?.success !== false,
        skipped: Boolean(parsed?.skipped),
        provider: parsed?.provider || parsed?.updated_city?.vlog_insights?.sources?.[0]?.provider || null,
        reason: parsed?.reason || (error ? error.message : null),
        duration_ms: durationMs
      };
      if (stderr) result.stderr = redactSecrets(stderr).slice(0, 500);
      log(JSON.stringify(result));
      resolve(result);
    });
  });
}

async function main() {
  const options = parseArgs(process.argv);
  const manifestPath = path.resolve(options.manifest);
  let sources = loadManifest(manifestPath).sort((a, b) => Number(a.priority || 999) - Number(b.priority || 999));
  if (Number.isFinite(options.limit) && options.limit > 0) sources = sources.slice(0, options.limit);
  log(`Starting vlog batch ingest manifest=${manifestPath} count=${sources.length} dryRun=${options.dryRun} transcriptOnly=${options.transcriptOnly} curatorAgent=${options.curatorAgentId || process.env.TRAVEL_COMPANION_VLOG_CURATOR_AGENT_ID || 'main'} timeoutMs=${options.perItemTimeoutMs}`);

  const results = [];
  for (const source of sources) {
    results.push(await runOne(source, options));
  }
  const summary = {
    success: true,
    manifest: manifestPath,
    total: results.length,
    transcript_only: options.transcriptOnly,
    succeeded: results.filter(item => item.ok && !item.skipped).length,
    skipped: results.filter(item => item.skipped).length,
    failed: results.filter(item => !item.ok).length,
    results
  };
  console.log(JSON.stringify(summary, null, 2));
}

main().catch((err) => {
  log(`Error: ${err.message}`);
  console.error(redactSecrets(err.message));
  process.exit(1);
});
