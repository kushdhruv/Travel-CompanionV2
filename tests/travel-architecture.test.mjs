import assert from 'node:assert/strict';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { test } from 'node:test';
import { validateTravelArchitecture } from '../scripts/validate-travel-architecture.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const projectRoot = path.resolve(__dirname, '..');

test('Travel Companion architecture is layered as Travel Companion -> Travel MCP -> Services', async () => {
  const report = await validateTravelArchitecture(projectRoot);

  assert.equal(report.ok, true, JSON.stringify(report, null, 2));
  assert.deepEqual(
    report.results.map((item) => item.name),
    ['architecture layers', 'skill index layout', 'core orchestrator contract', 'mcp router', 'automatic chat brief runtime', 'core reference files exist', 'restored core detail preserved in references', 'persona anchors preserved in always-loaded context', 'semantic indexes and labels present', 'restored behavior routed to category-owner sub-skills', 'active config files documented', 'active retrieval config shape', 'intelligence skill config routing', 'openclaw registration', 'sub-skill files exist', 'no stale lazy skill paths in current docs', 'no private data file mutation instructions in sub-skills', 'core prompt size'],
  );
});

test('Travel Companion schema docs capture scoped retrieval and v2 normalization', async () => {
  const schema = await import('node:fs/promises').then((fs) => fs.readFile(path.join(projectRoot, 'docs', 'developer', 'DATABASE_LOADER_TOOLS.md'), 'utf8'));

  assert.match(schema, /Current Source Of Truth/);
  assert.match(schema, /TRAVEL_COMPANION_DATA_DIR/);
  assert.match(schema, /data\/travel_companion\.db/);
  assert.match(schema, /Privacy Rules/);
  assert.match(schema, /Recommended V2 Normalized Schema/);
  assert.match(schema, /Use scoped loads/);
});

test('Phase 7 proactive Plan B loop has command, state, and service contracts', async () => {
  const fs = await import('node:fs/promises');
  const [core, liveSignals, mcp, schema, roadmap, pluginManifest] = await Promise.all([
    fs.readFile(path.join(projectRoot, 'skills/travel-companion-core/SKILL.md'), 'utf8'),
    fs.readFile(path.join(projectRoot, 'sub-skills/travel-companion-live-signals/SKILL.md'), 'utf8'),
    fs.readFile(path.join(projectRoot, 'sub-skills/travel-companion-mcp/SKILL.md'), 'utf8'),
    fs.readFile(path.join(projectRoot, 'docs/developer/DATABASE_LOADER_TOOLS.md'), 'utf8'),
    fs.readFile(path.join(projectRoot, 'docs/developer/ROADMAP.md'), 'utf8'),
    fs.readFile(path.join(projectRoot, 'plugins/travel-context-loader/openclaw.plugin.json'), 'utf8'),
  ]);

  assert.match(core, /\/backupcheck/);
  assert.match(core, /\/backupaccept/);
  assert.match(core, /\/backupdismiss/);
  assert.match(core, /propose_plan_b_intervention/);
  assert.match(core, /resolve_plan_b_intervention/);
  assert.match(liveSignals, /plan_b_signal/);
  assert.match(mcp, /plan_b_signal/);
  assert.match(schema, /Phase 7 Habit Loop State/);
  assert.match(schema, /plan_b_acceptances_total/);
  assert.match(roadmap, /Proactive Plan B Engine - Command Contract/);
  assert.match(roadmap, /Runtime State Tools/);
  assert.match(roadmap, /Dispatcher Invocation/);
  assert.match(pluginManifest, /propose_plan_b_intervention/);
  assert.match(pluginManifest, /resolve_plan_b_intervention/);
  assert.match(pluginManifest, /get_start_intro/);
});

test('Travel Companion start command uses deterministic intro contract', async () => {
  const fs = await import('node:fs/promises');
  const [core, setup, tools, manifest] = await Promise.all([
    fs.readFile(path.join(projectRoot, 'skills/travel-companion-core/SKILL.md'), 'utf8'),
    fs.readFile(path.join(projectRoot, 'sub-skills/travel-companion-setup/SKILL.md'), 'utf8'),
    fs.readFile(path.join(projectRoot, 'TOOLS.md'), 'utf8'),
    fs.readFile(path.join(projectRoot, 'plugins/travel-context-loader/openclaw.plugin.json'), 'utf8'),
  ]);

  assert.match(core, /Highest-priority command rule/);
  assert.match(core, /Start \/ Intro Fast Path/);
  assert.match(core, /get_start_intro/);
  assert.match(core, /final Telegram reply must be exactly the returned `combined_text`/);
  assert.match(core, /not trip creation, not trip setup, not an engagement-game test/);
  assert.match(core, /\/starttrip` remains a normal lifecycle command/);
  assert.match(setup, /Canonical Intro Only/);
  assert.match(setup, /get_start_intro/);
  assert.match(setup, /return the returned `combined_text` exactly/);
  assert.match(setup, /setup work begins with `\/newtrip`/);
  assert.match(setup, /\/starttrip` is separate/);
  assert.match(setup, /plain English/);
  assert.match(setup, /introduce themselves/);
  assert.match(tools, /Start \/ Help Intro/);
  assert.match(tools, /get_start_intro/);
  assert.match(tools, /final Telegram reply must be exactly the returned `combined_text`/);
  assert.match(tools, /not trip setup, not trip creation, not a command list/);
  assert.match(tools, /\/starttrip` is a different command/);
  assert.doesNotMatch(`${core}\n${setup}\n${tools}`, /cleanest start|test the vibe|No active trip yet|start with \/newtrip|lighter test|try \/trivia|I[?\']?m live|I[?\']?m ready|\bIm live|\bIm ready/i);
  assert.match(manifest, /get_start_intro/);
});
test('Travel Companion sub-skills stay unique, clean, and runtime-aligned', async () => {
  const fs = await import('node:fs/promises');
  const subSkillDir = path.join(projectRoot, 'sub-skills');
  const entries = await fs.readdir(subSkillDir, { withFileTypes: true });
  const skillFiles = entries
    .filter((entry) => entry.isDirectory())
    .map((entry) => path.join(subSkillDir, entry.name, 'SKILL.md'));

  const skillTexts = Object.fromEntries(await Promise.all(
    skillFiles.map(async (filePath) => [path.relative(projectRoot, filePath).replaceAll('\\', '/'), await fs.readFile(filePath, 'utf8')])
  ));
  const allSubSkills = Object.values(skillTexts).join('\n');

  assert.doesNotMatch(allSubSkills, /[����]/, 'sub-skill user-facing examples must not contain mojibake');
  assert.doesNotMatch(allSubSkills, /\/adddestination\b/, 'sub-skills must not reference unsupported /adddestination command');
  assert.doesNotMatch(allSubSkills, /safety_warnings/, 'sub-skills should use compact scams_warnings/city_insights naming');
  assert.doesNotMatch(allSubSkills, /Currency Rate Retrieval & Caching/, 'FX provider details belong in expenses/runtime docs, not place intelligence');

  const weather = skillTexts['sub-skills/weather/SKILL.md'];
  assert.match(weather, /Current comfort/);
  assert.match(weather, /Rain or heat risk/);
  assert.match(weather, /Clothing and packing/);
  assert.match(weather, /Plan B implication/);
  assert.doesNotMatch(weather, /curl -s/, 'weather skill may keep provider notes but not curl command examples');

  const engagement = skillTexts['sub-skills/travel-companion-engagement/SKILL.md'];
  assert.match(engagement, /group_vibe/);
  assert.match(engagement, /conversation_style/);
  assert.match(engagement, /Save durable engagement signals/);
  assert.match(engagement, /Do not store one-off jokes/);
  assert.match(engagement, /runtime photo metadata/);

  const backup = skillTexts['sub-skills/travel-companion-backup/SKILL.md'];
  assert.match(backup, /load_current_chat_context` with `scope: "itinerary"`/);
  assert.match(backup, /current city/);

  const mcp = skillTexts['sub-skills/travel-companion-mcp/SKILL.md'];
  assert.match(mcp, /Travel Companion -> Travel MCP -> Services/);

  const manifest = JSON.parse(await fs.readFile(path.join(projectRoot, 'plugins/travel-context-loader/openclaw.plugin.json'), 'utf8'));
  const tools = new Set(manifest.contracts.tools);
  for (const toolName of ['load_current_chat_context', 'save_current_chat_update', 'convert_currency', 'lookup_public_city', 'send_telegram_poll', 'propose_plan_b_intervention', 'resolve_plan_b_intervention', 'debug_chat_brief']) {
    assert.ok(tools.has(toolName), `${toolName} must exist in travel-context-loader manifest`);
  }
});

test('Travel Companion core-routed commands live in the expected sub-skills', async () => {
  const fs = await import('node:fs/promises');
  const expected = {
    'sub-skills/travel-companion-setup/SKILL.md': ['/start', '/newtrip', '/starttrip', '/finishtrip', '/switchtrip', '/deletetrip', '/settimezone', '/trips'],
    'sub-skills/travel-companion-itinerary/SKILL.md': ['/itinerary', '/addstop'],
    'sub-skills/travel-companion-expenses/SKILL.md': ['/addexpense', '/balances', '/settle', '/budget', '/leaderboard', '/sethomecurrency', '/setpayment', '/export'],
    'sub-skills/travel-companion-backup/SKILL.md': ['/backup', '/backupcheck', '/backupaccept', '/backupdismiss'],
    'sub-skills/travel-companion-engagement/SKILL.md': ['/trivia', '/quiz', '/challenge', '/translate', '/postcard', '/poll', '/my-dna', '/group-dna'],
    'sub-skills/travel-companion-guides/SKILL.md': ['/commute', '/safety', '/scams', '/landmark', '/herenow', '/food', '/recommendfood', '/pack', '/compatibility', '/morningbrief', '/eveningcheckin'],
    'sub-skills/travel-companion-reminders/SKILL.md': ['/remind', '/reminders', '/rmreminder'],
  };

  for (const [relativePath, commands] of Object.entries(expected)) {
    const text = await fs.readFile(path.join(projectRoot, relativePath), 'utf8');
    for (const command of commands) {
      const escaped = command.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      assert.match(text, new RegExp(escaped), `${relativePath} must mention ${command}`);
    }
  }
});
