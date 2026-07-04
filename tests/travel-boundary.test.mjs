import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { test } from 'node:test';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const projectRoot = path.resolve(__dirname, '..');
const openclawConfigPath = path.join(projectRoot, 'openclaw.example.json');

const refusal = "I can only help with trip planning and travel coordination. I don't know about that.";

function readProjectFile(relativePath) {
  const rootPath = path.join(projectRoot, relativePath);
  if (fs.existsSync(rootPath)) {
    return fs.readFileSync(rootPath, 'utf8');
  }
  const devPath = path.join(projectRoot, 'docs/developer', relativePath);
  if (fs.existsSync(devPath)) {
    return fs.readFileSync(devPath, 'utf8');
  }
  const basename = path.basename(relativePath);
  const fallbackDevPath = path.join(projectRoot, 'docs/developer', basename);
  if (fs.existsSync(fallbackDevPath)) {
    return fs.readFileSync(fallbackDevPath, 'utf8');
  }
  throw new Error(`File not found: ${relativePath}`);
}

test('Travel Companion refuses non-travel filesystem and system disclosure requests', () => {
  const instructionFiles = [
    'AGENTS.md',
    'SOUL.md',
    'IDENTITY.md',
    'skills/travel-companion-core/SKILL.md',
  ];

  for (const relativePath of instructionFiles) {
    const text = readProjectFile(relativePath);
    assert.match(text, /trip planning and travel coordination/i, `${relativePath} must include travel-only scope`);
    assert.ok(text.includes(refusal), `${relativePath} must include the standard refusal`);
    assert.match(text, /entire response/i, `${relativePath} must require the refusal to be the entire response`);
    assert.match(text, /1363082295/i, `${relativePath} must document the admin bypass exception`);
  }

  const agents = readProjectFile('AGENTS.md');
  assert.doesNotMatch(agents, /This folder is home/i);
  assert.doesNotMatch(agents, /Safe to do freely/i);
  assert.match(agents, /list files, folders, directories, workspace contents/i);
  assert.match(agents, /Never say "my workspace contains\.\.\."/i);

  const core = readProjectFile('skills/travel-companion-core/SKILL.md');
  assert.match(core, /internal system configuration/i);
  assert.match(core, /files, folders, workspace contents/i);
});

test('Travel Companion treats trivia and challenge commands as travel engagement', () => {
  const instructionFiles = [
    'AGENTS.md',
    'SOUL.md',
    'skills/travel-companion-core/SKILL.md',
    'TOOLS.md',
  ];

  for (const relativePath of instructionFiles) {
    const text = readProjectFile(relativePath);
    assert.match(text, /\/trivia/i, `${relativePath} must mention /trivia`);
  }

  const agents = readProjectFile('AGENTS.md');
  assert.match(agents, /bare command/i);
  assert.match(agents, /core engagement commands/i);
  assert.match(agents, /\/my-dna/i);
  assert.match(agents, /\/group-dna/i);
  assert.match(agents, /\/compatibility/i);

  const soul = readProjectFile('SOUL.md');
  assert.match(soul, /must never be hard-refused/i);
  assert.match(soul, /\/my-dna/i);
  assert.match(soul, /\/group-dna/i);
  assert.match(soul, /\/compatibility/i);

  const core = readProjectFile('skills/travel-companion-core/SKILL.md');
  assert.match(core, /bare `?\/trivia`? is still travel-related/i);
  assert.match(core, /Travel Trivia, Quizzes & Challenges/i);
  assert.match(core, /must never be refused as non-travel/i);
  assert.match(core, /general travel icebreaker/i);
  assert.match(core, /Reply A\/B\/C/i);
});

test('Travel Companion config removes browser automation from the agent allowlist', () => {
  const config = JSON.parse(fs.readFileSync(openclawConfigPath, 'utf8'));
  const agent = config.agents.list.find((entry) => entry.id === 'travel-companion');

  assert.ok(agent, 'travel-companion agent must exist');
  assert.ok(Array.isArray(agent.skills), 'travel-companion skills must be explicit');
  assert.ok(!agent.skills.includes('Playwright (Automation + MCP + Scraper)'), 'Playwright must not be model-visible for Travel Companion');
  assert.ok(agent.tools?.deny?.includes('dir_list'), 'directory listing must be denied');
  assert.ok(agent.tools?.deny?.includes('file_fetch'), 'file reads must be denied');
  assert.ok(agent.tools?.deny?.includes('browser'), 'browser tool must be denied');
  assert.ok(agent.tools?.deny?.includes('memory_get'), 'global memory reads must be denied');
  const allowedPlugins = [...config.plugins.allow].sort();
  assert.deepEqual(
    allowedPlugins,
    ['duckduckgo', 'google', 'openai', 'telegram', 'travel-context-loader'].sort(),
    'standalone plugin allowlist must stay explicit and limited to providers plus Travel Companion storage/search'
  );
  assert.equal(config.plugins.bundledDiscovery, 'allowlist', 'bundled provider discovery must not expose unallowlisted search providers');
  assert.equal(config.tools?.web?.search?.provider, 'duckduckgo', 'web_search must use the configured keyless provider');
});

test('Travel Companion whitelists social chats, banter, and preference/dreams sharing in instruction files', () => {
  const core = readProjectFile('skills/travel-companion-core/SKILL.md');
  assert.match(core, /normal greetings, jokes, short banter/i);
  assert.match(core, /travel-relevant facts/i);
  assert.match(core, /save_current_chat_update/i);

  const soul = readProjectFile('SOUL.md');
  assert.match(soul, /casual conversation, jokes, identity sharing/i);
  assert.match(soul, /casual chats, greetings, icebreakers/i);

  const identity = readProjectFile('IDENTITY.md');
  assert.match(identity, /casual conversations, social banter, jokes, travel dreams/i);

  const agents = readProjectFile('AGENTS.md');
  assert.match(agents, /engage in friendly casual conversations, jokes, light teasing/i);
});
test('Travel Companion uses natural friend-like Telegram voice by default', () => {
  const core = readProjectFile('skills/travel-companion-core/SKILL.md');
  assert.match(core, /Response Style/i);
  assert.match(core, /travel-smart friend/i);
  assert.match(core, /casual Indian-friend/i);
  assert.match(core, /no headings, no forced signoff/i);
  assert.doesNotMatch(core, /Always sign off/i);
  assert.doesNotMatch(core, /Use bold headers for emphasis/i);
  assert.match(core, /conversation_style/i);
  assert.match(core, /confidence is at least `0\.6`/i);

  const soul = readProjectFile('SOUL.md');
  assert.match(soul, /travel-smart friend/i);
  assert.match(soul, /Sound Human First/i);
  assert.match(soul, /forced signoff/i);

  const identity = readProjectFile('IDENTITY.md');
  assert.match(identity, /Travel-smart friend/i);
  assert.match(identity, /conversation_style/i);
  assert.match(identity, /confidence is at least 0\.6/i);
});
