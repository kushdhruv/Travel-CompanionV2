import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { fileURLToPath } from 'node:url';

const DEFAULT_PROJECT_ROOT = process.env.TRAVEL_COMPANION_PROJECT_ROOT || "/home/node/.openclaw/workspace/projects/travel-companion";
const DEFAULT_DATA_DIR = path.join(DEFAULT_PROJECT_ROOT, "data");

function resolveDataDir() {
  if (process.env.TRAVEL_COMPANION_DATA_DIR) return process.env.TRAVEL_COMPANION_DATA_DIR;
  if (process.env.TRAVEL_COMPANION_DB_PATH) return path.dirname(process.env.TRAVEL_COMPANION_DB_PATH);
  return DEFAULT_DATA_DIR;
}

function log(message) {
  try {
    const DATA_DIR = resolveDataDir();
    const diagDir = path.join(DATA_DIR, "diagnostics");
    fs.mkdirSync(diagDir, { recursive: true });
    const logPath = path.join(diagDir, "profile-updater.log");
    fs.appendFileSync(logPath, `[${new Date().toISOString()}] ${message}\n`, "utf8");
  } catch (err) {
    console.error("Failed to write to profile-updater log:", err);
  }
}

function isPlainObject(value) {
  return !!value && typeof value === 'object' && !Array.isArray(value);
}

function slugifyKey(value) {
  return String(value || '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 40) || 'value';
}

function mergeValue(base, incoming) {
  if (incoming === undefined) return base;
  if (incoming === null) return null;
  if (Array.isArray(incoming)) {
    let existing = Array.isArray(base) ? [...base] : [];
    // Clean up existing duplicates for primitive elements
    existing = existing.filter((item, index) => {
      if (item === null || item === undefined) return false;
      if (!isPlainObject(item)) {
        const normalized = typeof item === 'string' ? item.trim().toLowerCase() : item;
        return existing.findIndex((ext) => {
          if (typeof ext === 'string' && typeof item === 'string') {
            return ext.trim().toLowerCase() === normalized;
          }
          return ext === item;
        }) === index;
      }
      return true;
    });

    const idKeys = ['event_id', 'finding_id', 'preference_id', 'dream_id', 'lore_id', 'constraint_id'];
    for (const item of incoming) {
      if (item === null || item === undefined) continue;
      if (!isPlainObject(item)) {
        const normalizedItem = typeof item === 'string' ? item.trim().toLowerCase() : item;
        const exists = existing.some((ext) => {
          if (typeof ext === 'string' && typeof item === 'string') {
            return ext.trim().toLowerCase() === normalizedItem;
          }
          return ext === item;
        });
        if (!exists) existing.push(item);
        continue;
      }
      const idKey = idKeys.find((key) => item[key] !== undefined);
      if (!idKey) {
        existing.push(item);
        continue;
      }
      const idx = existing.findIndex((candidate) => isPlainObject(candidate) && candidate[idKey] === item[idKey]);
      if (idx >= 0) existing[idx] = mergeValue(existing[idx], item);
      else existing.push(item);
    }
    return existing;
  }
  if (isPlainObject(incoming)) {
    const next = isPlainObject(base) ? { ...base } : {};
    for (const [key, value] of Object.entries(incoming)) {
      next[key] = mergeValue(next[key], value);
    }
    return next;
  }
  return incoming;
}

function parseAssistantJson(result) {
  const raw = result?.choices?.[0]?.message?.content;
  if (typeof raw !== 'string' || !raw.trim()) return null;
  let content = raw.trim();
  if (content.startsWith('```')) {
    content = content.replace(/^```json\s*/, '').replace(/^```\s*/, '').replace(/\s*```$/, '');
  }
  try {
    return JSON.parse(content);
  } catch {
    const match = content.match(/\{[\s\S]*\}/);
    if (!match) return null;
    try {
      return JSON.parse(match[0]);
    } catch {
      return null;
    }
  }
}

async function callMemoryModel({ port, token, model, systemPrompt, userPrompt }) {
  const url = `http://127.0.0.1:${port}/v1/chat/completions`;
  log(`Calling Completions API at ${url} using model=${model}`);
  const response = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`
    },
    body: JSON.stringify({
      model,
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userPrompt }
      ],
      response_format: { type: 'json_object' }
    })
  });

  if (!response.ok) {
    const errText = await response.text();
    const err = new Error(`HTTP ${response.status}: ${errText}`);
    err.status = response.status;
    throw err;
  }

  const parsed = parseAssistantJson(await response.json());
  if (!parsed) throw new Error('Failed to parse JSON response from memory model.');
  return parsed;
}

function collectFallbackSignals(userMessage) {
  const text = String(userMessage || '');
  const now = new Date().toISOString();
  const sourceTurn = text.slice(0, 240);
  const signals = [];

  const matchers = [
    { key: 'preferred_name', regex: /\b(?:my name is|call me|mera naam hai)\s+([a-zA-Z]{2,30})\b/i, label: (m) => `prefers to be called ${m[1]}`, patch: (m) => ({ profile_variables: { names: { preferred_name: m[1] } }, _confidence: { 'profile_variables.names.preferred_name': 0.95 } }) },
    { key: 'diet', regex: /\b(?:i\s*(?:am|'m)|im)\s+(veg|vegetarian|vegan|jain|halal|kosher|gluten[-\s]?free)\b/i, label: (m) => `has a ${m[1].toLowerCase()} food constraint`, patch: (m) => ({ taste_profile: { custom_food_findings: [{ finding_id: `fallback_diet_${slugifyKey(m[1])}`, food_item_or_cuisine: m[1].toLowerCase(), type: 'dietary_restriction', confidence: 1, source_turn: sourceTurn, detected_at: now }] }, travel_dna: { scores: { food_hunter: 60 }, confidence: 0.7, trips_contributing: 1, last_updated: now }, _confidence: { 'travel_dna.scores.food_hunter': 0.7, [`taste_profile.custom_food_findings.fallback_diet_${slugifyKey(m[1])}`]: 1 } }) },
    { key: 'budget', regex: /\b(?:budget\s*(?:is|=|:)?|under|below)\s*(?:rs\.?|inr)?\s*([0-9][0-9,]{1,8})\b/i, label: (m) => `mentioned an INR budget around ${m[1]}`, patch: (m) => ({ profile_variables: { travel_preferences: { latest_budget_signal: { amount: Number(m[1].replace(/,/g, '')), currency: 'INR', confidence: 0.7, source_turn: sourceTurn, updated_at: now } } }, travel_dna: { scores: { budget_ninja: 75 }, confidence: 0.75, trips_contributing: 1, last_updated: now }, _confidence: { 'travel_dna.scores.budget_ninja': 0.75, 'profile_variables.travel_preferences.latest_budget_signal': 0.7 } }) },
    { key: 'pace', regex: /\b(?:i\s+prefer|i\s+like|i\s+want)\s+(early starts|late starts|lazy mornings|slow pacing|packed days|structured plans)\b/i, label: (m) => `prefers ${m[1].toLowerCase()}`, patch: (m) => ({ profile_variables: { travel_preferences: { pace_preference: { value: m[1].toLowerCase(), confidence: 0.72, source_turn: sourceTurn, updated_at: now } } }, travel_dna: { scores: { explorer: 55 }, confidence: 0.7, trips_contributing: 1, last_updated: now }, _confidence: { 'travel_dna.scores.explorer': 0.7, 'profile_variables.travel_preferences.pace_preference': 0.72 } }) },
    { key: 'transport', regex: /\b(?:i\s+prefer|i\s+like|i\s+want)\s+(?:to\s+)?(?:use\s+|take\s+|travel\s+by\s+)?(train|sleeper train|metro|scooty|bike|cab|taxi|bus|walking|walks?)\b/i, label: (m) => `prefers ${m[1].toLowerCase()} for travel`, patch: (m) => ({ profile_variables: { travel_preferences: { transport_preference: { value: m[1].toLowerCase().replace(/\s+/g, '_'), confidence: 0.72, source_turn: sourceTurn, updated_at: now } } }, travel_dna: { scores: { explorer: 50 }, confidence: 0.7, trips_contributing: 1, last_updated: now }, _confidence: { 'travel_dna.scores.explorer': 0.7, 'profile_variables.travel_preferences.transport_preference': 0.72 } }) },
    { key: 'avoid', regex: /\b(?:i\s+)?(?:hate|avoid|can't stand|dont like|don't like)\s+([a-z][a-z-]*(?:\s+[a-z][a-z-]*){0,5})\b/i, label: (m) => `avoids or dislikes ${m[1].toLowerCase()}`, patch: (m) => ({ profile_variables: { negative_preferences: [{ preference_id: `fallback_avoid_${slugifyKey(m[1])}`, category: 'travel_or_food', item_to_avoid: m[1].toLowerCase(), strength: 'dislike', source_turn: sourceTurn, detected_at: now }] }, _confidence: { [`profile_variables.negative_preferences.fallback_avoid_${slugifyKey(m[1])}`]: 0.7 } }) },
    { key: 'companion', regex: /\b(?:travelling|traveling|going|trip)\s+with\s+(?:my\s+)?(friend|friends|girlfriend|boyfriend|wife|husband|parents|family|brother|sister|cousins?)\b/i, label: (m) => `travels with ${m[1].toLowerCase()}`, patch: (m) => ({ profile_variables: { relationships: { usual_or_current_travel_companion: { value: m[1].toLowerCase(), confidence: 0.66, source_turn: sourceTurn, updated_at: now } } }, _confidence: { 'profile_variables.relationships.usual_or_current_travel_companion': 0.66 } }) }
  ];

  for (const matcher of matchers) {
    const match = text.match(matcher.regex);
    if (!match) continue;
    signals.push({ key: matcher.key, label: matcher.label(match), patch: matcher.patch(match) });
  }

  return signals;
}

function buildFallbackDecision(existingNarrative, userMessage) {
  const signals = collectFallbackSignals(userMessage);
  if (!signals.length) {
    return { has_updates: false, reasoning: 'No explicit travel/friend memory signal found by fallback rules.', source: 'fallback' };
  }

  const now = new Date().toISOString();
  let structuredUpdates = {};
  for (const signal of signals) {
    structuredUpdates = mergeValue(structuredUpdates, signal.patch);
  }
  structuredUpdates.profile_variables = structuredUpdates.profile_variables || {};
  structuredUpdates.profile_variables.memory_events = signals.map((signal) => ({
    event_id: `fallback_${Date.now()}_${slugifyKey(signal.key)}`,
    scope: 'user',
    category: signal.key,
    summary: signal.label,
    source_turn: String(userMessage || '').slice(0, 240),
    confidence: 0.7,
    created_at: now,
    expires_at: null
  }));

  const additions = signals.map((signal) => signal.label).join('; ');
  const base = existingNarrative && existingNarrative !== 'No existing narrative.' ? existingNarrative.trim() : '';
  const narrative = base
    ? `${base} Also, ${additions}.`
    : `This traveler ${additions}.`;

  return {
    has_updates: true,
    reasoning: 'Fallback saved explicit information that improves travel guidance or friendly personalization.',
    persona_narrative: narrative.replace(/\s+/g, ' ').trim(),
    structured_updates: structuredUpdates,
    confidence: 0.7,
    source: 'fallback'
  };
}

function createDefaultTravelDna(base = {}) {
  const next = { ...(isPlainObject(base) ? base : {}) };
  const existingScores = isPlainObject(next.scores) ? next.scores : {};
  next.scores = {};
  const archetypes = [
    "explorer",
    "food_hunter",
    "budget_ninja",
    "luxury_seeker",
    "adventure_junkie",
    "culture_enthusiast",
    "nightlife_explorer"
  ];
  for (const key of archetypes) {
    next.scores[key] = typeof existingScores[key] === "number" ? existingScores[key] : 0;
  }
  next.confidence = typeof next.confidence === "number" ? next.confidence : 0;
  next.trips_contributing = Number.isInteger(next.trips_contributing) ? next.trips_contributing : 0;
  next.last_updated = typeof next.last_updated === "string" ? next.last_updated : null;
  return next;
}

function recalculateGroupTravelDna(dataObj) {
  if (!dataObj || !dataObj.profile_variables || !isPlainObject(dataObj.profile_variables.user_personas)) return;
  const userPersonas = dataObj.profile_variables.user_personas;
  const memberIds = Object.keys(userPersonas).filter(id => id !== 'unknown');
  if (memberIds.length === 0) return;

  const archetypes = [
    "explorer",
    "food_hunter",
    "budget_ninja",
    "luxury_seeker",
    "adventure_junkie",
    "culture_enthusiast",
    "nightlife_explorer"
  ];

  const sumScores = {};
  for (const key of archetypes) {
    sumScores[key] = 0;
  }
  let totalConfidence = 0;
  let contributingMembers = 0;

  for (const memberId of memberIds) {
    const member = userPersonas[memberId];
    if (member && member.travel_dna && isPlainObject(member.travel_dna.scores)) {
      const scores = member.travel_dna.scores;
      let hasDna = false;
      for (const key of archetypes) {
        if (typeof scores[key] === 'number') {
          sumScores[key] += scores[key];
          hasDna = true;
        }
      }
      if (hasDna) {
        totalConfidence += typeof member.travel_dna.confidence === 'number' ? member.travel_dna.confidence : 0.5;
        contributingMembers++;
      }
    }
  }

  dataObj.taste_profile = dataObj.taste_profile || {};
  dataObj.taste_profile.group_travel_dna = dataObj.taste_profile.group_travel_dna || {};
  const groupDna = dataObj.taste_profile.group_travel_dna;
  groupDna.scores = groupDna.scores || {};

  for (const key of archetypes) {
    groupDna.scores[key] = contributingMembers > 0 ? Math.round(sumScores[key] / contributingMembers) : 0;
  }
  groupDna.confidence = contributingMembers > 0 ? Number((totalConfidence / contributingMembers).toFixed(2)) : 0;
  groupDna.trips_contributing = Array.isArray(dataObj.trip_ids) ? dataObj.trip_ids.length : 0;
  groupDna.last_updated = new Date().toISOString();
}

function applyStructuredUpdates(target, structuredUpdates) {
  if (!isPlainObject(structuredUpdates)) return;
  if (structuredUpdates.taste_profile) {
    target.taste_profile = mergeValue(target.taste_profile || {}, structuredUpdates.taste_profile);
  }
  if (structuredUpdates.profile_variables) {
    target.profile_variables = mergeValue(target.profile_variables || {}, structuredUpdates.profile_variables);
  }
  if (structuredUpdates.travel_dna) {
    target.travel_dna = mergeValue(target.travel_dna || {}, structuredUpdates.travel_dna);
  }
  if (structuredUpdates._confidence) {
    target._confidence = mergeValue(target._confidence || {}, structuredUpdates._confidence);
  }
}

function normalizePersonaShell(persona, senderId, now) {
  persona.user_id = persona.user_id || senderId;
  persona.display_name = persona.display_name || senderId;
  persona.username = persona.username || '';
  persona.persona = typeof persona.persona === 'string' ? persona.persona : '';
  persona.taste_profile = isPlainObject(persona.taste_profile) ? persona.taste_profile : { dining_preferences: [], custom_food_findings: [] };
  persona.profile_variables = isPlainObject(persona.profile_variables) ? persona.profile_variables : {};
  persona.profile_variables.conversation_style = isPlainObject(persona.profile_variables.conversation_style) ? persona.profile_variables.conversation_style : {};
  persona.travel_dna = createDefaultTravelDna(persona.travel_dna);
  persona._confidence = isPlainObject(persona._confidence) ? persona._confidence : {};
  persona.created_at = persona.created_at || now;
  persona.updated_at = now;
  return persona;
}

export async function runProfileUpdate(senderId, chatId, userMessage, assistantReply) {
  if (!senderId || !chatId || !userMessage || !assistantReply) {
    const errMsg = 'Error: Missing required arguments. Expected senderId, chatId, userMessage, assistantReply.';
    log(errMsg);
    throw new Error(errMsg);
  }

  log(`Started background update for senderId=${senderId}, chatId=${chatId}`);

  try {
    const homedir = os.homedir();
    const openclawJsonPath = process.env.OPENCLAW_CONFIG_PATH || path.join(homedir, '.openclaw', 'openclaw.json');
    if (!fs.existsSync(openclawJsonPath)) {
      const errMsg = `Config file not found at ${openclawJsonPath}`;
      log(`Error: ${errMsg}`);
      throw new Error(errMsg);
    }

    const config = JSON.parse(fs.readFileSync(openclawJsonPath, 'utf8'));
    const port = config.gateway?.port || 18789;
    const token = config.gateway?.auth?.token || '';
    const agentConfig = config.agents?.list?.find(a => a.id === 'travel-companion');
    const model = `openclaw/${agentConfig?.id || 'travel-companion'}`;

    const DATA_DIR = resolveDataDir();
    const GROUPS_DIR = path.join(DATA_DIR, 'groups');

    let existingNarrative = '';
    let targetFilePath = '';
    let dataObj = null;
    let personaTarget = null;

    const safeFilename = chatId.replace(/:/g, '_') + '.json';
    targetFilePath = path.join(GROUPS_DIR, safeFilename);
    if (!fs.existsSync(targetFilePath)) {
      log(`Conversation file not found at ${targetFilePath}. Exiting.`);
      return;
    }
    dataObj = JSON.parse(fs.readFileSync(targetFilePath, 'utf8'));
    dataObj.profile_variables = dataObj.profile_variables || {};
    dataObj.profile_variables.user_personas = dataObj.profile_variables.user_personas || {};
    dataObj.profile_variables.user_personas[senderId] = normalizePersonaShell(dataObj.profile_variables.user_personas[senderId] || {}, senderId, new Date().toISOString());
    personaTarget = dataObj.profile_variables.user_personas[senderId];
    existingNarrative = personaTarget.persona || personaTarget.profile_variables?.persona_narrative || '';

    const systemPrompt = `You are the User Travel Profile Memory Decider.
After the assistant has replied, decide whether the recent turn contains information worth storing because it would make Travel Companion a better friend or better travel guide over time.
Be thoughtful, not aggressive: do not store every turn, greetings, one-off jokes, or weak guesses. Store explicit facts and strong useful signals about travel style, budget, food, transport, lodging, pacing, weather sensitivity, relationships, names, tone preferences, and recurring personal context.
Never store secrets, credentials, private documents, payment details beyond non-sensitive handles, or sensitive medical/legal/financial details.

Update the travel_dna scores (integers 0-100) and confidence (0.0-1.0) based on user behaviors/preferences across the 7 dimensions:
1. explorer: interest in sightseeing, landmarks, itinerary landmarks.
2. food_hunter: dining preferences, local food, street food, food allergies/constraints.
3. budget_ninja: cost savings, cheap options, public transport, hostel/budget stays.
4. luxury_seeker: 5-star lodging, splurging, luxury transfers, premium options.
5. adventure_junkie: active trekking, hiking, thrill activities, sports.
6. culture_enthusiast: historical sites, museums, local heritage, hiring guides.
7. nightlife_explorer: pubs, clubs, bars, late-night hangouts.
When the user shows clear interest/intent for a dimension, adjust or increment its score by +5 to +20 points (capped at 100), keeping other dimensions unchanged. Increase confidence as more signals accumulate.

Revise the persona paragraph into a cohesive third-person identity-style summary. Do not endlessly append duplicate facts.
Return strict JSON only with this shape:
{
  "has_updates": true or false,
  "reasoning": "why storing helps or why skipped",
  "memory_value": "short summary of new useful memory",
  "persona_narrative": "updated cohesive paragraph when has_updates is true",
  "individual_persona_narrative": "optional alias for persona_narrative",
  "structured_updates": {
    "taste_profile": { "dining_preferences": [], "custom_food_findings": [] },
    "profile_variables": { "demographics": {}, "behavioral_profile": {}, "food_habit_variables": {}, "conversation_style": {}, "custom_findings": [], "negative_preferences": [], "detected_opportunities": [], "regret_log": [], "lore": [] },
    "travel_dna": { "scores": { "explorer": 0, "food_hunter": 0, "budget_ninja": 0, "luxury_seeker": 0, "adventure_junkie": 0, "culture_enthusiast": 0, "nightlife_explorer": 0 }, "confidence": 0.0, "trips_contributing": 0, "last_updated": "ISO_String" },
    "_confidence": {}
  },
  "confidence": 0.0
}`;

    const userPrompt = `Existing Persona Narrative:
"${existingNarrative || 'No existing narrative.'}"

Existing taste_profile JSON:
${JSON.stringify(personaTarget.taste_profile || {}, null, 2)}

Existing profile_variables JSON:
${JSON.stringify(personaTarget.profile_variables || {}, null, 2)}

Existing travel_dna JSON:
${JSON.stringify(personaTarget.travel_dna || {}, null, 2)}

Existing _confidence JSON:
${JSON.stringify(personaTarget._confidence || {}, null, 2)}

Recent Conversation Turn:
- User Message: "${userMessage.replace(/"/g, '\\"')}"
- Assistant Reply: "${assistantReply.replace(/"/g, '\\"')}"`;

    let responseObj;
    try {
      if (process.env.TRAVEL_COMPANION_FORCE_MEMORY_FALLBACK === '1') throw new Error('Forced fallback for test/runtime override.');
      responseObj = await callMemoryModel({ port, token, model, systemPrompt, userPrompt });
      responseObj.source = 'model';
    } catch (modelErr) {
      if (process.env.TRAVEL_COMPANION_ENABLE_MEMORY_FALLBACK !== '0') {
        log(`Model memory decision failed; using explicit-signal fallback because TRAVEL_COMPANION_ENABLE_MEMORY_FALLBACK !== '0'. ${modelErr.message}`);
        responseObj = buildFallbackDecision(existingNarrative, userMessage);
      } else {
        log(`Model memory decision failed; skipping memory write because reasoning-first memory is required. ${modelErr.message}`);
        responseObj = { has_updates: false, reasoning: 'Model memory decision failed; skipped instead of using string matching.', source: 'model_error_skip' };
      }
    }

    log(`Memory decision parsed. source=${responseObj.source || 'model'}, has_updates=${responseObj.has_updates}, reasoning="${responseObj.reasoning || ''}"`);

    if (responseObj.has_updates) {
      const now = new Date().toISOString();
      const updatedNarrative = responseObj.persona_narrative || responseObj.individual_persona_narrative;
      if (updatedNarrative !== undefined) {
        personaTarget.persona = updatedNarrative;
        personaTarget.profile_variables = personaTarget.profile_variables || {};
        personaTarget.profile_variables.persona_narrative = updatedNarrative;
      }
      applyStructuredUpdates(personaTarget, responseObj.structured_updates);
      personaTarget.updated_at = now;

      dataObj.profile_variables.user_personas[senderId] = personaTarget;
      recalculateGroupTravelDna(dataObj);

      fs.mkdirSync(path.dirname(targetFilePath), { recursive: true });
      await fs.promises.writeFile(targetFilePath, JSON.stringify(dataObj, null, 2), 'utf8');
      log(`Successfully saved persona memory to ${targetFilePath}`);
    } else {
      log('No updates needed for this conversation turn.');
    }
  } catch (err) {
    log(`Error: ${err.message}\n${err.stack}`);
    throw err;
  }
}


function groupLog(message) {
  try {
    const DATA_DIR = resolveDataDir();
    const diagDir = path.join(DATA_DIR, "diagnostics");
    fs.mkdirSync(diagDir, { recursive: true });
    fs.appendFileSync(path.join(diagDir, "group-profile-updater.log"), `[${new Date().toISOString()}] ${message}\n`, "utf8");
  } catch (err) {
    console.error("Failed to write to group-profile-updater log:", err);
  }
}

function groupIsPlainObject(value) {
  return !!value && typeof value === 'object' && !Array.isArray(value);
}

function groupSlugifyKey(value) {
  return String(value || '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 40) || 'value';
}

function groupMergeObject(base, incoming) {
  if (!incoming || typeof incoming !== 'object' || Array.isArray(incoming)) return base || {};
  const next = { ...(base && typeof base === 'object' && !Array.isArray(base) ? base : {}) };
  for (const [key, value] of Object.entries(incoming)) {
    if (value && typeof value === 'object' && !Array.isArray(value)) {
      next[key] = groupMergeObject(next[key], value);
    } else {
      next[key] = value;
    }
  }
  return next;
}

function groupParseAssistantJson(result) {
  let content = result?.choices?.[0]?.message?.content?.trim() || '';
  if (content.startsWith('```')) {
    content = content.replace(/^```json\s*/, '').replace(/^```\s*/, '').replace(/\s*```$/, '');
  }
  try {
    return JSON.parse(content);
  } catch {
    const match = content.match(/\{[\s\S]*\}/);
    if (!match) return null;
    try {
      return JSON.parse(match[0]);
    } catch {
      return null;
    }
  }
}

async function groupCallMemoryModel({ port, token, model, systemPrompt, userPrompt }) {
  const response = await fetch(`http://127.0.0.1:${port}/v1/chat/completions`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`
    },
    body: JSON.stringify({
      model,
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userPrompt }
      ],
      response_format: { type: 'json_object' }
    })
  });

  if (!response.ok) {
    const errText = await response.text();
    const err = new Error(`HTTP ${response.status}: ${errText}`);
    err.status = response.status;
    throw err;
  }

  const parsed = groupParseAssistantJson(await response.json());
  if (!parsed) throw new Error('Failed to parse JSON response from group memory model.');
  return parsed;
}

function groupBuildFallbackDecision(userMessage) {
  const text = String(userMessage || '');
  const now = new Date().toISOString();
  const sourceTurn = text.slice(0, 240);
  const updates = [];
  const groupVibe = {};

  const groupVibeMatch = text.match(/\b(?:we|all\s+of\s+us|this\s+group)\s+(?:want|prefer|like|need)\s+(?:a\s+)?(chill|relaxed|slow|budget|cheap|luxury|comfort|food|foodie|packed|active)\s*(?:trip|plan|vibe|itinerary)?\b/i);
  if (groupVibeMatch) {
    const vibe = groupVibeMatch[1].toLowerCase();
    const key = /chill|relaxed|slow/.test(vibe) ? 'pace' : /budget|cheap|luxury|comfort/.test(vibe) ? 'budget_style' : /food|foodie/.test(vibe) ? 'food_style' : 'activity_style';
    groupVibe[key] = { value: vibe, confidence: 0.78, reasoning: 'Captured from an explicit collective group statement.', source_turn: sourceTurn, updated_at: now };
    updates.push(`the group prefers a ${vibe} travel vibe`);
  }

  const roleMatch = text.match(/\b([A-Z][a-zA-Z0-9_]{1,30}|@[a-zA-Z0-9_]{2,30})\s+(?:handles|will\s+handle|manages|does|takes\s+care\s+of)\s+(money|expenses|payments|planning|food|itinerary)\b/);
  if (roleMatch) {
    const person = roleMatch[1];
    const role = roleMatch[2].toLowerCase();
    groupVibe.dominant_roles = groupVibe.dominant_roles || {};
    groupVibe.dominant_roles[role] = { value: person, confidence: 0.72, reasoning: 'Captured from explicit role assignment.', source_turn: sourceTurn, updated_at: now };
    updates.push(`${person} handles ${role}`);
  }

  if (!updates.length) {
    return { has_updates: false, reasoning: 'No explicit group-level memory signal found by fallback rules.', source: 'fallback' };
  }

  return {
    has_updates: true,
    reasoning: 'Fallback saved explicit group-level information useful for future planning.',
    group_persona: `This group ${updates.join('; ')}.`,
    group_vibe: groupVibe,
    conversation_style: {},
    user_conversation_style: {},
    memory_events: updates.map((summary) => ({
      event_id: `fallback_group_${Date.now()}_${groupSlugifyKey(summary)}`,
      scope: 'group',
      category: 'group_persona',
      summary,
      source_turn: sourceTurn,
      confidence: 0.72,
      created_at: now,
      expires_at: null
    })),
    source: 'fallback'
  };
}

function groupCreateDefaultTravelDna(base = {}) {
  const next = { ...(groupIsPlainObject(base) ? base : {}) };
  const existingScores = groupIsPlainObject(next.scores) ? next.scores : {};
  next.scores = {};
  const archetypes = [
    "explorer",
    "food_hunter",
    "budget_ninja",
    "luxury_seeker",
    "adventure_junkie",
    "culture_enthusiast",
    "nightlife_explorer"
  ];
  for (const key of archetypes) {
    next.scores[key] = typeof existingScores[key] === "number" ? existingScores[key] : 0;
  }
  next.confidence = typeof next.confidence === "number" ? next.confidence : 0;
  next.trips_contributing = Number.isInteger(next.trips_contributing) ? next.trips_contributing : 0;
  next.last_updated = typeof next.last_updated === "string" ? next.last_updated : null;
  return next;
}

function groupRecalculateGroupTravelDna(dataObj) {
  if (!dataObj || !dataObj.profile_variables || !groupIsPlainObject(dataObj.profile_variables.user_personas)) return;
  const userPersonas = dataObj.profile_variables.user_personas;
  const memberIds = Object.keys(userPersonas).filter(id => id !== 'unknown');
  if (memberIds.length === 0) return;

  const archetypes = [
    "explorer",
    "food_hunter",
    "budget_ninja",
    "luxury_seeker",
    "adventure_junkie",
    "culture_enthusiast",
    "nightlife_explorer"
  ];

  const sumScores = {};
  for (const key of archetypes) {
    sumScores[key] = 0;
  }
  let totalConfidence = 0;
  let contributingMembers = 0;

  for (const memberId of memberIds) {
    const member = userPersonas[memberId];
    if (member && member.travel_dna && groupIsPlainObject(member.travel_dna.scores)) {
      const scores = member.travel_dna.scores;
      let hasDna = false;
      for (const key of archetypes) {
        if (typeof scores[key] === 'number') {
          sumScores[key] += scores[key];
          hasDna = true;
        }
      }
      if (hasDna) {
        totalConfidence += typeof member.travel_dna.confidence === 'number' ? member.travel_dna.confidence : 0.5;
        contributingMembers++;
      }
    }
  }

  dataObj.taste_profile = dataObj.taste_profile || {};
  dataObj.taste_profile.group_travel_dna = dataObj.taste_profile.group_travel_dna || {};
  const groupDna = dataObj.taste_profile.group_travel_dna;
  groupDna.scores = groupDna.scores || {};

  for (const key of archetypes) {
    groupDna.scores[key] = contributingMembers > 0 ? Math.round(sumScores[key] / contributingMembers) : 0;
  }
  groupDna.confidence = contributingMembers > 0 ? Number((totalConfidence / contributingMembers).toFixed(2)) : 0;
  groupDna.trips_contributing = Array.isArray(dataObj.trip_ids) ? dataObj.trip_ids.length : 0;
  groupDna.last_updated = new Date().toISOString();
}

function groupEnsureSenderPersona(group, senderId, now) {
  group.profile_variables.user_personas = group.profile_variables.user_personas || {};
  group.profile_variables.user_personas[senderId] = group.profile_variables.user_personas[senderId] || {
    user_id: senderId,
    display_name: senderId,
    username: '',
    persona: '',
    taste_profile: { dining_preferences: [], custom_food_findings: [] },
    profile_variables: { conversation_style: {} },
    travel_dna: {},
    _confidence: {},
    created_at: now,
    updated_at: now
  };
  const persona = group.profile_variables.user_personas[senderId];
  persona.profile_variables = groupIsPlainObject(persona.profile_variables) ? persona.profile_variables : {};
  persona.profile_variables.conversation_style = groupIsPlainObject(persona.profile_variables.conversation_style) ? persona.profile_variables.conversation_style : {};
  persona.taste_profile = groupIsPlainObject(persona.taste_profile) ? persona.taste_profile : { dining_preferences: [], custom_food_findings: [] };
  persona.travel_dna = groupCreateDefaultTravelDna(persona.travel_dna);
  persona._confidence = groupIsPlainObject(persona._confidence) ? persona._confidence : {};
  persona.updated_at = now;
  return persona;
}

export async function runGroupProfileUpdate(chatId, senderId, userMessage, assistantReply) {
  if (!chatId || !senderId || !userMessage || !assistantReply) {
    const errMsg = 'Error: Missing required arguments. Expected chatId, senderId, userMessage, assistantReply.';
    groupLog(errMsg);
    throw new Error(errMsg);
  }

  if (!chatId.startsWith('telegram:-') && !chatId.includes(':-')) {
    groupLog(`Skipping non-group chatId=${chatId}`);
    return;
  }

  try {
    const DATA_DIR = resolveDataDir();
    const GROUPS_DIR = path.join(DATA_DIR, 'groups');
    const safeFilename = chatId.replace(/:/g, '_') + '.json';
    const targetFilePath = path.join(GROUPS_DIR, safeFilename);

    if (!fs.existsSync(targetFilePath)) {
      groupLog(`Group file not found at ${targetFilePath}. Exiting.`);
      return;
    }

    const dataObj = JSON.parse(fs.readFileSync(targetFilePath, 'utf8'));
    dataObj.profile_variables = dataObj.profile_variables || {};
    dataObj.profile_variables.group_persona = typeof dataObj.profile_variables.group_persona === 'string' ? dataObj.profile_variables.group_persona : '';
    dataObj.profile_variables.group_vibe = dataObj.profile_variables.group_vibe || {};
    dataObj.profile_variables.conversation_style = dataObj.profile_variables.conversation_style || {};
    dataObj.profile_variables.memory_events = Array.isArray(dataObj.profile_variables.memory_events) ? dataObj.profile_variables.memory_events : [];
    dataObj.profile_variables.user_personas = dataObj.profile_variables.user_personas || {};
    const existingGroupPersona = dataObj.profile_variables.group_persona || '';
    const existingGroupVibe = dataObj.profile_variables.group_vibe || {};
    const existingConversationStyle = dataObj.profile_variables.conversation_style || {};
    const existingUserStyle = dataObj.profile_variables.user_personas?.[senderId]?.profile_variables?.conversation_style || {};

    const homedir = os.homedir();
    const openclawJsonPath = process.env.OPENCLAW_CONFIG_PATH || path.join(homedir, '.openclaw', 'openclaw.json');
    if (!fs.existsSync(openclawJsonPath)) {
      const errMsg = `Config file not found at ${openclawJsonPath}`;
      groupLog(`Error: ${errMsg}`);
      throw new Error(errMsg);
    }

    const config = JSON.parse(fs.readFileSync(openclawJsonPath, 'utf8'));
    const port = config.gateway?.port || 18789;
    const token = config.gateway?.auth?.token || '';
    const agentConfig = config.agents?.list?.find(a => a.id === 'travel-companion');
    const model = `openclaw/${agentConfig?.id || 'travel-companion'}`;

    const senderPersona = groupEnsureSenderPersona(dataObj, senderId, new Date().toISOString());
    const existingSenderTravelDna = senderPersona.travel_dna || {};
    const existingSenderTasteProfile = senderPersona.taste_profile || {};
    const existingSenderPersonaNarrative = senderPersona.persona || '';

    const systemPrompt = `You are the Group Travel Persona Memory Decider.
After the assistant has replied, decide whether the recent turn contains group-level information worth storing because it would make Travel Companion a better group travel friend or guide over time.
Be thoughtful, not aggressive. Skip greetings, one-off jokes, and weak guesses.
Never store secrets, credentials, private documents, or sensitive personal details.

Distinguish between:
1. group_vibe: ONLY personality, lifestyle, energy, style of the group (e.g. active vs chill, couple-friendly, party-forward, high-energy).
2. travel_preferences: transport modes (train/cab/driving), budget styles/bounds (value-conscious, splurge willingness), pace preferences (packed, early starts, lazy mornings).
3. group_constraints: hard constraints (dietary limits, allergies, accessibility needs, stairs mobility limits).

Also update the sender's individual travel_dna scores (integers 0-100) and confidence (0.0-1.0) based on the 7 dimensions:
1. explorer: interest in sightseeing, landmarks.
2. food_hunter: dining preferences, local food, allergies.
3. budget_ninja: cost savings, public transport, budget stays.
4. luxury_seeker: 5-star hotels, splurging.
5. adventure_junkie: trekking, hiking, thrill.
6. culture_enthusiast: historical sites, museums.
7. nightlife_explorer: pubs, clubs, bars.
When the sender shows clear interest/intent for a dimension, increment its score by +5 to +20 (capped at 100).

Update group_roles when a member takes a recognizable role (planner, budget keeper, food finder, etc.).
Update the sender's individual persona narrative and taste_profile when relevant.

Return strict JSON only with this shape:
{
  "has_updates": true or false,
  "reasoning": "brief explanation",
  "group_persona": "single cohesive paragraph, only if has_updates is true",
  "group_vibe": { "optional_key": { "value": "...", "confidence": 0.0, "reasoning": "..." } },
  "travel_preferences": { "optional_key": { "value": "...", "confidence": 0.0, "reasoning": "..." } },
  "group_roles": { "sender_id": { "role": "planner|budget_keeper|food_finder|logistics|vibe_setter|other", "confidence": 0.0 } },
  "group_constraints": { "optional_key": { "value": "...", "confidence": 0.0, "source": "..." } },
  "conversation_style": {},
  "user_conversation_style": {},
  "sender_persona_narrative": "updated cohesive paragraph for this sender, only if has_updates is true",
  "sender_taste_profile_updates": { "dining_preferences": [], "custom_food_findings": [] },
  "sender_travel_dna_updates": { "scores": {}, "confidence": 0.0 },
  "memory_events": []
}`;

    const userPrompt = `Existing group_persona:
"${existingGroupPersona || 'No existing group persona.'}"

Existing group_vibe JSON:
${JSON.stringify(existingGroupVibe, null, 2)}

Existing group travel_preferences JSON:
${JSON.stringify(dataObj.profile_variables.travel_preferences || {}, null, 2)}

Existing group conversation_style JSON:
${JSON.stringify(existingConversationStyle, null, 2)}

Existing group_roles JSON:
${JSON.stringify(dataObj.profile_variables.group_roles || {}, null, 2)}

Existing group_constraints JSON:
${JSON.stringify(dataObj.profile_variables.group_constraints || [], null, 2)}

Existing sender (${senderId}) persona narrative:
"${existingSenderPersonaNarrative || 'No existing sender persona.'}"

Existing sender conversation_style JSON:
${JSON.stringify(existingUserStyle, null, 2)}

Existing sender travel_dna JSON:
${JSON.stringify(existingSenderTravelDna, null, 2)}

Existing sender taste_profile JSON:
${JSON.stringify(existingSenderTasteProfile, null, 2)}

Recent turn:
- Sender: ${senderId}
- User message: "${userMessage.replace(/"/g, '\\"')}"
- Assistant reply: "${assistantReply.replace(/"/g, '\\"')}"`;

    let parsed;
    try {
      if (process.env.TRAVEL_COMPANION_FORCE_MEMORY_FALLBACK === '1') throw new Error('Forced fallback for test/runtime override.');
      parsed = await groupCallMemoryModel({ port, token, model, systemPrompt, userPrompt });
      parsed.source = 'model';
    } catch (modelErr) {
      if (process.env.TRAVEL_COMPANION_ENABLE_MEMORY_FALLBACK !== '0') {
        groupLog(`Model group memory decision failed; using explicit-signal fallback because TRAVEL_COMPANION_ENABLE_MEMORY_FALLBACK !== '0'. ${modelErr.message}`);
        parsed = groupBuildFallbackDecision(userMessage);
      } else {
        groupLog(`Model group memory decision failed; skipping memory write because reasoning-first memory is required. ${modelErr.message}`);
        parsed = { has_updates: false, reasoning: 'Model group memory decision failed; skipped instead of using string matching.', source: 'model_error_skip' };
      }
    }

    groupLog(`Group memory decision parsed. source=${parsed.source || 'model'}, has_updates=${parsed.has_updates}, reasoning="${parsed.reasoning || ''}"`);

    if (parsed.has_updates) {
      const now = new Date().toISOString();
      if (typeof parsed.group_persona === 'string' && parsed.group_persona.trim()) {
        const incomingPersona = parsed.group_persona.trim();
        dataObj.profile_variables.group_persona = existingGroupPersona && parsed.source === 'fallback'
          ? `${existingGroupPersona.trim()} ${incomingPersona}`.replace(/\s+/g, ' ').trim()
          : incomingPersona;
      }
      if (groupIsPlainObject(parsed.group_vibe)) {
        dataObj.profile_variables.group_vibe = groupMergeObject(dataObj.profile_variables.group_vibe || {}, parsed.group_vibe);
      }
      if (groupIsPlainObject(parsed.travel_preferences)) {
        dataObj.profile_variables.travel_preferences = groupMergeObject(dataObj.profile_variables.travel_preferences || {}, parsed.travel_preferences);
      }
      if (groupIsPlainObject(parsed.group_roles)) {
        dataObj.profile_variables.group_roles = groupMergeObject(dataObj.profile_variables.group_roles || {}, parsed.group_roles);
      }

      // Merge group_constraints as v3 array structure
      if (groupIsPlainObject(parsed.group_constraints)) {
        const existingConstraints = Array.isArray(dataObj.profile_variables.group_constraints)
          ? dataObj.profile_variables.group_constraints
          : [];
        for (const [key, item] of Object.entries(parsed.group_constraints)) {
          if (item && item.value !== undefined) {
            const type = /diet|veg|vegan|jain|halal|kosher/i.test(key) ? "dietary"
                       : /allergy|allergic|peanut|coconut/i.test(key) ? "allergy"
                       : /accessibility|wheelchair|stairs|knee|mobility/i.test(key) ? "accessibility"
                       : "other";
            const constraint_id = `${type}_${groupSlugifyKey(key)}`;
            const idx = existingConstraints.findIndex(c => c.constraint_id === constraint_id);
            const updatedConstraint = {
              constraint_id,
              type,
              value: item.value,
              confidence: typeof item.confidence === 'number' ? item.confidence : 0.8,
              detected_at: now
            };
            if (item.source || item.reasoning) updatedConstraint.reasoning = item.source || item.reasoning;
            if (idx >= 0) {
              existingConstraints[idx] = updatedConstraint;
            } else {
              existingConstraints.push(updatedConstraint);
            }
          }
        }
        dataObj.profile_variables.group_constraints = existingConstraints;
      }

      if (groupIsPlainObject(parsed.conversation_style)) {
        dataObj.profile_variables.conversation_style = groupMergeObject(dataObj.profile_variables.conversation_style || {}, parsed.conversation_style);
      }
      if (Array.isArray(parsed.memory_events)) {
        const normalizedEvents = parsed.memory_events.map((event, idx) => {
          if (typeof event === 'string') {
            return {
              event_id: `legacy_event_${idx}_${Date.now()}`,
              type: "legacy_note",
              summary: event,
              confidence: 0.5,
              detected_at: now
            };
          }
          if (groupIsPlainObject(event)) {
            return {
              ...event,
              event_id: event.event_id || `model_event_${idx}_${Date.now()}`,
              type: event.type || "general",
              summary: event.summary || event.value || "No summary provided",
              confidence: typeof event.confidence === 'number' ? event.confidence : 0.8,
              detected_at: event.detected_at || event.created_at || now,
              ...(event.reasoning ? { reasoning: event.reasoning } : {})
            };
          }
          return event;
        });

        const existing = Array.isArray(dataObj.profile_variables.memory_events)
          ? dataObj.profile_variables.memory_events
          : [];
        for (const event of normalizedEvents) {
          if (!event) continue;
          const summaryNorm = String(event.summary || '').trim().toLowerCase();
          const exists = existing.some(ext => String(ext.summary || '').trim().toLowerCase() === summaryNorm);
          if (!exists) {
            existing.push(event);
          }
        }
        dataObj.profile_variables.memory_events = existing;
      }

      // Update sender's individual persona within the group
      const updatedSenderPersona = groupEnsureSenderPersona(dataObj, senderId, now);
      if (groupIsPlainObject(parsed.user_conversation_style)) {
        updatedSenderPersona.profile_variables.conversation_style = groupMergeObject(updatedSenderPersona.profile_variables.conversation_style || {}, parsed.user_conversation_style);
      }
      if (typeof parsed.sender_persona_narrative === 'string' && parsed.sender_persona_narrative.trim()) {
        updatedSenderPersona.persona = parsed.sender_persona_narrative.trim();
        updatedSenderPersona.profile_variables.persona_narrative = parsed.sender_persona_narrative.trim();
      }
      if (groupIsPlainObject(parsed.sender_taste_profile_updates)) {
        updatedSenderPersona.taste_profile = groupMergeObject(updatedSenderPersona.taste_profile || {}, parsed.sender_taste_profile_updates);
      }
      if (groupIsPlainObject(parsed.sender_travel_dna_updates)) {
        if (groupIsPlainObject(parsed.sender_travel_dna_updates.scores)) {
          updatedSenderPersona.travel_dna = updatedSenderPersona.travel_dna || groupCreateDefaultTravelDna();
          for (const [key, val] of Object.entries(parsed.sender_travel_dna_updates.scores)) {
            if (typeof val === 'number') {
              updatedSenderPersona.travel_dna.scores[key] = Math.min(100, Math.max(0, val));
            }
          }
        }
        if (typeof parsed.sender_travel_dna_updates.confidence === 'number') {
          updatedSenderPersona.travel_dna.confidence = Math.min(1, Math.max(0, parsed.sender_travel_dna_updates.confidence));
        }
        updatedSenderPersona.travel_dna.last_updated = now;
      }
      updatedSenderPersona.updated_at = now;

      // Recalculate the group-level travel DNA as average of all members
      groupRecalculateGroupTravelDna(dataObj);

      dataObj.profile_variables.group_persona_updated_at = now;
      await fs.promises.writeFile(targetFilePath, JSON.stringify(dataObj, null, 2), 'utf8');
      groupLog(`Saved group persona update to ${targetFilePath}`);
    }
  } catch (err) {
    groupLog(`Error: ${err.message}\n${err.stack}`);
    throw err;
  }
}


export async function runMemoryUpdate(mode, chatId, senderId, userMessage, assistantReply) {
  const normalizedMode = String(mode || 'user').trim().toLowerCase();
  if (normalizedMode === 'user') {
    return runProfileUpdate(senderId, chatId, userMessage, assistantReply);
  }
  if (normalizedMode === 'group') {
    return runGroupProfileUpdate(chatId, senderId, userMessage, assistantReply);
  }
  throw new Error(`Unsupported memory updater mode: ${mode}`);
}

if (process.argv[1] && (process.argv[1] === fileURLToPath(import.meta.url) || process.argv[1].endsWith('memory-updater.mjs'))) {
  const [,, mode, chatId, senderId, userMessage, assistantReply] = process.argv;
  runMemoryUpdate(mode, chatId, senderId, userMessage, assistantReply)
    .then(() => process.exit(0))
    .catch((err) => {
      console.error('CLI run failed:', err);
      process.exit(1);
    });
}
