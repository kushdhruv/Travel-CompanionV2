import assert from 'node:assert/strict';
import { test } from 'node:test';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

function seedDatabase(dbPath) {
  const tempDir = path.dirname(dbPath);
  fs.mkdirSync(path.join(tempDir, 'groups'), { recursive: true });
  fs.mkdirSync(path.join(tempDir, 'cities'), { recursive: true });

  const group = {
    group_id: 'telegram:test-chat',
    group_title: 'Fixture Travel Group',
    active_trip_id: 'trip_fixture_patna',
    trip_ids: ['trip_fixture_patna'],
    authorized_admins: ['user_1'],
    delivery: { channel: 'telegram', to: 'test-chat' },
    routine_preferences: { morning_brief: { enabled: true, local_time: '09:00' } },
    packing_list: { items: [] },
    taste_profile: { dining_preferences: ['vegetarian'] },
    profile_variables: {
      food_habit_variables: { diet: 'vegetarian' },
      user_personas: {
        user_1: {
          user_id: 'user_1',
          display_name: 'Tester',
          username: 'tester_1',
          taste_profile: { dining_preferences: ['vegetarian'] },
          profile_variables: { food_habit_variables: { diet: 'vegetarian' } },
          created_at: '2026-06-09T00:00:00.000Z'
        }
      }
    },
    payment_preferences: {},
    is_registered: 1,
    created_at: '2026-06-09T00:00:00.000Z',
    trips: {
      trip_fixture_patna: {
        trip_id: 'trip_fixture_patna',
        group_id: 'telegram:test-chat',
        trip_name: 'Patna Fixture Trip',
        status: 'planning',
        timezone: 'Asia/Kolkata',
        trip_window: { start_date: '2026-06-10', end_date: '2026-06-15' },
        destinations: ['Patna'],
        participants: { user_1: { display_name: 'Tester' } },
        itinerary: [
          {
            day: 1,
            date: '2026-06-11',
            stops: [
              {
                id: 'amber_fort',
                time: '09:00',
                title: 'Amber Fort',
                location: 'Amber Fort'
              }
            ]
          }
        ],
        current_trip_state: {},
        feedback_log: [],
        photo_gallery: [],
        home_currency: 'USD',
        tickets: [],
        expenses: []
      }
    }
  };
  fs.writeFileSync(path.join(tempDir, 'groups', 'telegram_test-chat.json'), JSON.stringify(group, null, 2), 'utf8');


  const city = {
    city: 'jaipur',
    commute_guide: { modes: ['metro', 'e-rickshaw'] },
    scams_warnings: [{ area: 'tourist market', warning: 'Negotiate fares first.' }],
    landmark_directory: { amber_palace: { name: 'Amber Palace / Fort' } },
    dining_directory: {},
    city_insights: {
      overview: ['Jaipur works well for friends who want old city sights, low-cost food, short rides, and downtime between heat-heavy stops.'],
      landmarks: ['Amber Palace / Fort', 'Johri Bazaar works well as a low-budget old city shopping stop after Hawa Mahal.'],
      food: [],
      commute: ['Use e-rickshaws inside the old city lanes.'],
      scams_warnings: ['Do not schedule distant cultural dinners after a tiring hot day unless transport and energy are sorted.'],
      stay_areas: [],
      itinerary_patterns: ['Relaxed old city morning: start early, keep walking low, use e-rickshaws, and rest before the heat gets harsh.'],
      budget_tips: [],
      season_weather: ['Start old city walks early before the heat.'],
      local_tips: ['Start old city walks early before the heat.'],
      audience_fit: { friends: ['Low-budget friend groups fit old city walks and e-rickshaw hops.'], couples: [], family: [], solo: [], mixed: [] },
      trip_length_fit: { half_day: [], one_day: ['Relaxed old city morning, lunch break, then light evening.'], weekend_2_3_days: [], short_trip_4_7_days: [], under_1_month: [] }
    },
    vlog_insights: {
      sources: [
        {
          source_url: 'https://youtu.be/example12345',
          source_title: 'Fixture Jaipur vlog',
          tags: { budget_level: 'low_budget', traveler_type: 'friends_group', trip_vibe: 'raw_local' },
          transcript_retained: false
        }
      ],
      itinerary_patterns: [
        {
          source_url: 'https://youtu.be/example12345',
          source_title: 'Fixture Jaipur vlog',
          tags: { budget_level: 'low_budget', traveler_type: 'friends_group', trip_vibe: 'raw_local' },
          pattern: 'Relaxed old city morning',
          details: 'Start early, keep walking low, use e-rickshaws, and rest before the heat gets harsh.',
          confidence: 0.86
        },
        {
          source_url: 'https://youtu.be/example12345',
          source_title: 'Fixture Jaipur vlog',
          tags: { budget_level: 'mid_range', traveler_type: 'adventure_group', trip_vibe: 'active' },
          pattern: 'Packed sunrise trek loop',
          details: 'Very early steep trek followed by a packed fort day.',
          confidence: 0.7
        }
      ],
      local_tips: [
        {
          source_url: 'https://youtu.be/example12345',
          source_title: 'Fixture Jaipur vlog',
          tags: { budget_level: 'low_budget', traveler_type: 'friends_group', trip_vibe: 'raw_local' },
          text: 'Start old city walks early before the heat.',
          confidence: 0.8
        }
      ],
      place_mentions: [
        {
          source_url: 'https://youtu.be/example12345',
          source_title: 'Fixture Jaipur vlog',
          tags: { budget_level: 'low_budget', traveler_type: 'friends_group', trip_vibe: 'raw_local' },
          name: 'Johri Bazaar',
          type: 'market',
          context: 'Works well as a low-budget old city shopping stop after Hawa Mahal.'
        }
      ],
      warnings: [
        {
          source_url: 'https://youtu.be/example12345',
          source_title: 'Fixture Jaipur vlog',
          tags: { budget_level: 'low_budget', traveler_type: 'friends_group', trip_vibe: 'raw_local' },
          warning: 'Do not schedule distant cultural dinners after a tiring hot day unless transport and energy are sorted.',
          severity: 'medium'
        }
      ],
      experience_summaries: [
        {
          source_url: 'https://youtu.be/example12345',
          source_title: 'Fixture Jaipur vlog',
          tags: { budget_level: 'low_budget', traveler_type: 'friends_group', trip_vibe: 'raw_local' },
          summary: 'Jaipur works well for friends who want old city sights, low-cost food, short rides, and downtime between heat-heavy stops.',
          best_for: ['friend groups', 'low-budget travelers']
        }
      ]
    },
    last_updated: '2026-06-09T00:00:00.000Z'
  };
  fs.writeFileSync(path.join(tempDir, 'cities', 'jaipur.json'), JSON.stringify(city, null, 2), 'utf8');
}

function buildMockedPluginModule(tempDir) {
  const pluginPath = path.join(__dirname, '../plugins/travel-context-loader/index.js');
  let code = fs.readFileSync(pluginPath, 'utf8');

  code = code.replace(
    'import { definePluginEntry } from "openclaw/plugin-sdk/plugin-entry";',
    'const definePluginEntry = (plugin) => plugin;'
  );
  code = code.replace(
    'import { Type } from "typebox";',
    `const Type = {
      Object: (props, options = {}) => ({ type: 'object', properties: props, ...options }),
      String: (desc = {}) => ({ type: 'string', ...desc }),
      Optional: (schema) => ({ ...schema, optional: true }),
      Array: (items, desc = {}) => ({ type: 'array', items, ...desc }),
      Any: (desc = {}) => ({ type: 'any', ...desc })
    };`
  );

  const tempPluginPath = path.join(tempDir, 'plugin_mocked.mjs');
  fs.writeFileSync(tempPluginPath, code, 'utf8');
  return tempPluginPath;
}

function parseToolResult(result) {
  return JSON.parse(result.content[0].text);
}

test('get_start_intro returns deterministic two-part intro without mutating trip data', async () => {
  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'travel-context-loader-start-intro-test-'));
  const dbPath = path.join(tempDir, 'travel_companion_fixture.db');
  const previousDbPath = process.env.TRAVEL_COMPANION_DB_PATH;

  try {
    process.env.TRAVEL_COMPANION_DB_PATH = dbPath;
    seedDatabase(dbPath);
    const tempPluginPath = buildMockedPluginModule(tempDir);
    const { default: plugin } = await import(pathToFileURL(tempPluginPath).href);
    const startIntroTool = plugin.tools((opts) => opts).find((t) => t.name === 'get_start_intro');
    assert.ok(startIntroTool);

    const groupPath = path.join(tempDir, 'groups', 'telegram_test-chat.json');
    const beforeActive = fs.readFileSync(groupPath, 'utf8');
    const activeIntro = parseToolResult(await startIntroTool.execute({
      chat_id: 'telegram:test-chat',
      sender_id: 'user_1'
    }));
    const afterActive = fs.readFileSync(groupPath, 'utf8');

    assert.equal(afterActive, beforeActive, 'get_start_intro must not mutate group/trip storage');
    assert.equal(activeIntro.kind, 'travel_companion_start_intro');
    assert.equal(activeIntro.group_title, 'Fixture Travel Group');
    assert.equal(activeIntro.active_trip_name, 'Patna Fixture Trip');
    assert.equal(activeIntro.has_active_trip, true);
    assert.equal(activeIntro.messages.length, 2);
    assert.match(activeIntro.messages[0], /^Hey Fixture Travel Group,/);
    assert.match(activeIntro.messages[0], /travel buddy/);
    assert.match(activeIntro.messages[0], /Smart routes and local transport/);
    assert.match(activeIntro.messages[0], /Plan B help/);
    assert.match(activeIntro.messages[0], /travel brain in one place/);
    assert.match(activeIntro.messages[0], /talk to me naturally/);
    assert.match(activeIntro.messages[1], /Welcome aboard/);
    assert.match(activeIntro.messages[1], /introduce yourself like a friend/);
    assert.match(activeIntro.messages[1], /first name/);
    assert.match(activeIntro.messages[1], /preferences/);
    assert.match(activeIntro.messages[1], /budget style/);
    assert.match(activeIntro.messages[1], /pace/);
    assert.match(activeIntro.messages[1], /trip vibe/);
    assert.ok(activeIntro.combined_text.endsWith("not too much walking.'"));
    assert.doesNotMatch(activeIntro.combined_text, /\/newtrip|\/addexpense|\/group-dna|slash commands/i);
    assert.doesNotMatch(activeIntro.combined_text, /[\u00f0\u00e2\u00c3\u00c2]/u, 'intro output must not contain mojibake');
    assert.equal(activeIntro.combined_text, activeIntro.messages.join('\n\n'));

    const noActiveGroup = JSON.parse(beforeActive);
    noActiveGroup.active_trip_id = null;
    fs.writeFileSync(groupPath, JSON.stringify(noActiveGroup, null, 2), 'utf8');
    const beforeNoActive = fs.readFileSync(groupPath, 'utf8');
    const noActiveIntro = parseToolResult(await startIntroTool.execute({
      chat_id: 'telegram:test-chat',
      sender_id: 'user_1'
    }));
    const afterNoActive = fs.readFileSync(groupPath, 'utf8');

    assert.equal(afterNoActive, beforeNoActive, 'get_start_intro must not mutate groups without active trips');
    assert.equal(noActiveIntro.has_active_trip, false);
    assert.equal(noActiveIntro.active_trip_name, null);
    assert.match(noActiveIntro.messages[0], /planning trips together/);
  } finally {
    if (previousDbPath === undefined) {
      delete process.env.TRAVEL_COMPANION_DB_PATH;
    } else {
      process.env.TRAVEL_COMPANION_DB_PATH = previousDbPath;
    }
    fs.rmSync(tempDir, { recursive: true, force: true });
  }
});

test('travel context loader honors TRAVEL_COMPANION_DATA_DIR before legacy DB path', async () => {
  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'travel-context-loader-data-dir-test-'));
  const previousDataDir = process.env.TRAVEL_COMPANION_DATA_DIR;
  const previousDbPath = process.env.TRAVEL_COMPANION_DB_PATH;

  try {
    process.env.TRAVEL_COMPANION_DATA_DIR = tempDir;
    delete process.env.TRAVEL_COMPANION_DB_PATH;
    seedDatabase(path.join(tempDir, 'legacy-placeholder.db'));

    const tempPluginPath = buildMockedPluginModule(tempDir);
    const { default: plugin } = await import(pathToFileURL(tempPluginPath).href);
    const loadTool = plugin.tools((opts) => opts).find((t) => t.name === 'load_current_chat_context');
    assert.ok(loadTool);

    const result = parseToolResult(await loadTool.execute({
      chat_id: 'telegram:test-chat',
      sender_id: 'user_1',
      scope: 'summary'
    }));

    assert.equal(result.group.group_title, 'Fixture Travel Group');
    assert.equal(fs.existsSync(path.join(tempDir, 'groups', 'telegram_test-chat.json')), true);
  } finally {
    if (previousDataDir === undefined) delete process.env.TRAVEL_COMPANION_DATA_DIR;
    else process.env.TRAVEL_COMPANION_DATA_DIR = previousDataDir;
    if (previousDbPath === undefined) delete process.env.TRAVEL_COMPANION_DB_PATH;
    else process.env.TRAVEL_COMPANION_DB_PATH = previousDbPath;
    fs.rmSync(tempDir, { recursive: true, force: true });
  }
});

test('convert_currency uses same-currency short circuit, cache, live providers, and fail-closed errors', async () => {
  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'travel-context-loader-fx-test-'));
  const dbPath = path.join(tempDir, 'travel_companion_fixture.db');
  const previousDbPath = process.env.TRAVEL_COMPANION_DB_PATH;
  const previousFetch = globalThis.fetch;

  try {
    process.env.TRAVEL_COMPANION_DB_PATH = dbPath;
    const tempPluginPath = buildMockedPluginModule(tempDir);
    const { default: plugin } = await import(pathToFileURL(tempPluginPath).href);
    const convertTool = plugin.tools((opts) => opts).find((t) => t.name === 'convert_currency');
    assert.ok(convertTool);

    let fetchCalls = 0;
    globalThis.fetch = async () => {
      fetchCalls += 1;
      throw new Error('network should not be called');
    };
    const sameCurrency = parseToolResult(await convertTool.execute({
      amount: 12.345,
      from_currency: 'USD',
      to_currency: 'USD',
      chat_id: 'telegram:test-chat',
      sender_id: 'user_1'
    }));
    assert.equal(sameCurrency.converted_amount, 12.35);
    assert.equal(sameCurrency.fx_rate, 1.0);
    assert.equal(sameCurrency.fx_source, 'same_currency');
    assert.equal(sameCurrency.cache_status, 'not_applicable');
    assert.equal(fetchCalls, 0);

    const today = new Date().toISOString().slice(0, 10);
    const cacheDir = path.join(tempDir, 'fx-cache');
    fs.mkdirSync(cacheDir, { recursive: true });
    fs.writeFileSync(path.join(cacheDir, `rates_EUR_USD_${today}.json`), JSON.stringify({
      from_currency: 'EUR',
      to_currency: 'USD',
      fx_rate: 1.1234,
      fx_source: 'frankfurter',
      fx_fetched_at: '2026-06-27T00:00:00.000Z',
      date: today
    }), 'utf8');

    const cacheHit = parseToolResult(await convertTool.execute({ amount: 10, from_currency: 'EUR', to_currency: 'USD' }));
    assert.equal(cacheHit.converted_amount, 11.23);
    assert.equal(cacheHit.cache_status, 'hit');
    assert.equal(cacheHit.fx_source, 'frankfurter');
    assert.equal(fetchCalls, 0);

    const fetchedUrls = [];
    globalThis.fetch = async (url) => {
      fetchedUrls.push(url);
      assert.equal(url, 'https://api.frankfurter.dev/v2/rate/GBP/USD');
      return {
        ok: true,
        status: 200,
        json: async () => ({ base: 'GBP', target: 'USD', rate: 1.26789 })
      };
    };
    const frankfurter = parseToolResult(await convertTool.execute({ amount: 10, from_currency: 'GBP', to_currency: 'USD' }));
    assert.equal(frankfurter.converted_amount, 12.68);
    assert.equal(frankfurter.fx_rate, 1.26789);
    assert.equal(frankfurter.fx_source, 'frankfurter');
    assert.equal(frankfurter.cache_status, 'miss_written');
    assert.equal(fetchedUrls.length, 1);
    assert.equal(fs.existsSync(path.join(cacheDir, `rates_GBP_USD_${today}.json`)), true);

    const fallbackUrls = [];
    globalThis.fetch = async (url) => {
      fallbackUrls.push(url);
      if (url.includes('frankfurter')) {
        return { ok: false, status: 503, json: async () => ({}) };
      }
      assert.equal(url, 'https://open.er-api.com/v6/latest/INR');
      return {
        ok: true,
        status: 200,
        json: async () => ({ result: 'success', base_code: 'INR', rates: { USD: 0.012345 } })
      };
    };
    const fallback = parseToolResult(await convertTool.execute({ amount: 1000, from_currency: 'INR', to_currency: 'USD' }));
    assert.equal(fallback.converted_amount, 12.35);
    assert.equal(fallback.fx_source, 'exchange_rate_api');
    assert.equal(fallback.cache_status, 'miss_written');
    assert.deepEqual(fallbackUrls, [
      'https://api.frankfurter.dev/v2/rate/INR/USD',
      'https://open.er-api.com/v6/latest/INR'
    ]);

    globalThis.fetch = async () => ({ ok: false, status: 500, json: async () => ({}) });
    await assert.rejects(
      async () => convertTool.execute({ amount: 25, from_currency: 'AUD', to_currency: 'USD' }),
      /FX conversion unavailable for AUD->USD/
    );
    assert.equal(fs.existsSync(path.join(cacheDir, `rates_AUD_USD_${today}.json`)), false);

    await assert.rejects(
      async () => convertTool.execute({ amount: 0, from_currency: 'USD', to_currency: 'EUR' }),
      /amount must be a positive number/
    );
    await assert.rejects(
      async () => convertTool.execute({ amount: 10, from_currency: 'US', to_currency: 'EUR' }),
      /from_currency must be a 3-letter/
    );
  } finally {
    if (previousDbPath === undefined) {
      delete process.env.TRAVEL_COMPANION_DB_PATH;
    } else {
      process.env.TRAVEL_COMPANION_DB_PATH = previousDbPath;
    }
    if (previousFetch === undefined) {
      delete globalThis.fetch;
    } else {
      globalThis.fetch = previousFetch;
    }
    fs.rmSync(tempDir, { recursive: true, force: true });
  }
});

test('travel context loader isolates reads and writes through SQLite tools', async () => {
  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'travel-context-loader-test-'));
  const dbPath = path.join(tempDir, 'travel_companion_fixture.db');
  process.env.TRAVEL_COMPANION_DB_PATH = dbPath;
  const previousOpenClawStateDir = process.env.OPENCLAW_STATE_DIR;
  process.env.OPENCLAW_STATE_DIR = tempDir;
  const previousTelegramBotToken = process.env.TELEGRAM_BOT_TOKEN;
  const previousFetch = globalThis.fetch;
  let mockServer = null;
  let fallbackServer = null;

  try {
    seedDatabase(dbPath);
    const sessionsDir = path.join(tempDir, 'agents', 'travel-companion', 'sessions');
    fs.mkdirSync(sessionsDir, { recursive: true });
    fs.writeFileSync(path.join(sessionsDir, 'sessions.json'), JSON.stringify({
      'agent:travel-companion:telegram:group:-session-title': {
        chatType: 'group',
        groupId: '-session-title',
        displayName: 'telegram:g-banglore-trip',
        updatedAt: 1782567243049,
        lastInteractionAt: 1782567144316,
        lastChannel: 'telegram',
        lastTo: 'telegram:-session-title'
      },
      'agent:travel-companion:telegram:group:-fallback-title': {
        chatType: 'group',
        groupId: '-fallback-title',
        displayName: 'telegram:g-',
        updatedAt: 1782567243048,
        lastInteractionAt: 1782567144315,
        lastChannel: 'telegram',
        lastTo: 'telegram:-fallback-title'
      },
      'agent:travel-companion:telegram:group:-real-title': {
        chatType: 'group',
        groupId: '-real-title',
        displayName: 'telegram:g-session-should-not-win',
        updatedAt: 1782567243047,
        lastInteractionAt: 1782567144314,
        lastChannel: 'telegram',
        lastTo: 'telegram:-real-title'
      },
      'agent:travel-companion:telegram:group:-event-wins': {
        chatType: 'group',
        groupId: '-event-wins',
        displayName: 'telegram:g-session-should-lose',
        updatedAt: 1782567243046,
        lastInteractionAt: 1782567144313,
        lastChannel: 'telegram',
        lastTo: 'telegram:-event-wins'
      }
    }, null, 2), 'utf8');
    const tempPluginPath = buildMockedPluginModule(tempDir);
    const { default: plugin } = await import(pathToFileURL(tempPluginPath).href);

    const toolsList = plugin.tools((opts) => opts);
    const loadTool = toolsList.find((t) => t.name === 'load_current_chat_context');
    const saveTool = toolsList.find((t) => t.name === 'save_current_chat_update');
    const lookupTool = toolsList.find((t) => t.name === 'lookup_public_city');
    const startIntroTool = toolsList.find((t) => t.name === 'get_start_intro');
    const convertCurrencyTool = toolsList.find((t) => t.name === 'convert_currency');
    const proposePlanBTool = toolsList.find((t) => t.name === 'propose_plan_b_intervention');
    const resolvePlanBTool = toolsList.find((t) => t.name === 'resolve_plan_b_intervention');
    const sendPollTool = toolsList.find((t) => t.name === 'send_telegram_poll');
    const loadSchedulerTool = toolsList.find((t) => t.name === 'load_scheduler_targets');
    const debugPromptTool = toolsList.find((t) => t.name === 'debug_prompt');
    const debugMemoryTool = toolsList.find((t) => t.name === 'debug_memory');
    const debugToolsTool = toolsList.find((t) => t.name === 'debug_tools');
    const debugRequestTool = toolsList.find((t) => t.name === 'debug_request');

    assert.ok(loadTool);
    assert.ok(saveTool);
    assert.ok(lookupTool);
    assert.ok(startIntroTool);
    assert.ok(convertCurrencyTool);
    assert.ok(proposePlanBTool);
    assert.ok(resolvePlanBTool);
    assert.ok(sendPollTool);
    assert.ok(loadSchedulerTool);
    assert.ok(debugPromptTool);
    assert.ok(debugMemoryTool);
    assert.ok(debugToolsTool);
    assert.ok(debugRequestTool);

    const result = await loadTool.execute({
      chat_id: 'telegram:test-chat',
      sender_id: 'user_1'
    });

    const data = JSON.parse(result.content[0].text);
    assert.equal(data.scope, 'full');
    assert.equal(data.group.group_id, 'telegram:test-chat');
    assert.equal(data.trip.trip_id, 'trip_fixture_patna');
    assert.deepEqual(data.expenses, []);

    const summaryResult = await loadTool.execute({
      chat_id: 'telegram:test-chat',
      sender_id: 'user_1',
      scope: 'summary'
    });
    const summaryData = JSON.parse(summaryResult.content[0].text);
    assert.equal(summaryData.scope, 'summary');
    assert.equal(summaryData.trip.trip_id, 'trip_fixture_patna');
    assert.equal(summaryData.trip.itinerary, undefined);
    assert.deepEqual(summaryData.expenses, []);
    assert.equal(summaryData.chat_brief.kind, 'travel_companion_chat_brief');
    assert.equal(summaryData.chat_brief.group_title, 'Fixture Travel Group');
    assert.equal(summaryData.chat_brief.active_trip.trip_id, 'trip_fixture_patna');
    assert.ok(summaryData.chat_brief.participants.some((p) => p.user_id === 'user_1'));
    assert.match(summaryData.chat_brief.deeper_context_policy.casual_chat, /Use this brief/);

    const newExpenses = [
      {
        expense_id: 'exp_fixture_1',
        logged_amount: 15000,
        logged_currency: 'JPY',
        converted_amount: 95.5,
        fx_rate: 0.00637,
        fx_source: 'frankfurter',
        fx_fetched_at: '2026-06-09T09:00:00.000Z',
        description: 'Sushi Dinner in Tokyo',
        paid_by: 'user_1',
        split_between: ['user_1']
      }
    ];

    const updateResult = await saveTool.execute({
      chat_id: 'telegram:test-chat',
      patch: { expenses: newExpenses }
    });

    assert.equal(JSON.parse(updateResult.content[0].text).success, true);

    const reloadResult = await loadTool.execute({
      chat_id: 'telegram:test-chat',
      sender_id: 'user_1'
    });
    const reloadData = JSON.parse(reloadResult.content[0].text);
    assert.equal(reloadData.expenses.length, 1);
    assert.equal(reloadData.expenses[0].expense_id, 'exp_fixture_1');
    assert.equal(reloadData.expenses[0].logged_currency, 'JPY');

    const expensesResult = await loadTool.execute({
      chat_id: 'telegram:test-chat',
      sender_id: 'user_1',
      scope: 'expenses'
    });
    const expensesData = JSON.parse(expensesResult.content[0].text);
    assert.equal(expensesData.scope, 'expenses');
    assert.equal(expensesData.expenses.length, 1);
    assert.equal(expensesData.trip.itinerary, undefined);

    const lookupResult = await lookupTool.execute({ city: 'Jaipur' });
    const cityData = JSON.parse(lookupResult.content[0].text);
    assert.equal(cityData.city, 'jaipur');
    assert.equal(cityData.landmark_directory, undefined);
    assert.equal(cityData.vlog_insights, undefined);
    assert.ok(cityData.city_insights.landmarks.includes('Amber Palace / Fort'));
    assert.ok(cityData.city_insights.local_tips.includes('Start old city walks early before the heat.'));

    const compactLookupResult = await lookupTool.execute({
      city: 'Jaipur',
      sections: ['vlog'],
      query: 'relaxed Jaipur plan with low walking and heat breaks',
      profile_hints: { budget: 'low_budget', pace: 'relaxed', traveler_type: 'friends_group', heat_sensitive: true },
      max_vlog_items: 3
    });
    const compactCityData = JSON.parse(compactLookupResult.content[0].text);
    assert.equal(compactCityData.city, 'jaipur');
    assert.equal(compactCityData.sections, undefined);
    assert.equal(compactCityData.landmark_directory, undefined);
    assert.equal(compactCityData.vlog_insights, undefined);
    assert.equal(compactCityData.vlog_context, undefined);
    assert.match(compactCityData.city_insights.itinerary_patterns[0], /Relaxed old city morning/);
    assert.doesNotMatch(JSON.stringify(compactCityData.city_insights), /youtu|source_url|video_id|transcript_retained/);
    assert.doesNotMatch(JSON.stringify(compactCityData), /travel-companion|data[\\/]+cities|RAW UNIQUE TRANSCRIPT/);

    const safetyLookupResult = await lookupTool.execute({ city: 'Jaipur', sections: ['vlog', 'scams'], query: 'safety warnings scams to avoid', max_vlog_items: 2 });
    const safetyCityData = JSON.parse(safetyLookupResult.content[0].text);
    assert.ok(safetyCityData.city_insights.scams_warnings.length > 0);
    assert.equal(safetyCityData.vlog_context, undefined);

    delete process.env.TELEGRAM_BOT_TOKEN;
    const pollFallbackResult = await sendPollTool.execute({
      chat_id: 'telegram:test-chat',
      sender_id: 'user_1',
      question: 'Where should we eat?',
      options: ['Local thali', 'Cafe']
    });
    const pollFallbackData = JSON.parse(pollFallbackResult.content[0].text);
    assert.equal(pollFallbackData.sent, false);
    assert.equal(pollFallbackData.native_poll, false);
    assert.equal(pollFallbackData.fallback_required, true);
    assert.equal(pollFallbackData.reason, 'telegram_token_missing');
    assert.match(pollFallbackData.text_fallback, /Poll: Where should we eat\?/);
    assert.match(pollFallbackData.text_fallback, /1\. Local thali/);

    let capturedTelegramRequest = null;
    process.env.TELEGRAM_BOT_TOKEN = 'test-token';
    globalThis.fetch = async (url, request) => {
      capturedTelegramRequest = {
        url,
        method: request.method,
        headers: request.headers,
        body: JSON.parse(request.body)
      };
      return {
        ok: true,
        status: 200,
        json: async () => ({ ok: true, result: { message_id: 456 } })
      };
    };
    const pollSuccessResult = await sendPollTool.execute({
      chat_id: 'telegram:test-chat',
      sender_id: 'user_1',
      question: 'Choose dinner plan',
      options: ['Street food walk', 'Sit-down dinner'],
      anonymous: false,
      allows_multiple_answers: false
    });
    const pollSuccessData = JSON.parse(pollSuccessResult.content[0].text);
    assert.equal(pollSuccessData.sent, true);
    assert.equal(pollSuccessData.native_poll, true);
    assert.equal(pollSuccessData.telegram_message_id, 456);
    assert.equal(capturedTelegramRequest.url, 'https://api.telegram.org/bottest-token/sendPoll');
    assert.equal(capturedTelegramRequest.method, 'POST');
    assert.equal(capturedTelegramRequest.body.chat_id, 'test-chat');
    assert.equal(capturedTelegramRequest.body.question, 'Choose dinner plan');
    assert.deepEqual(capturedTelegramRequest.body.options, ['Street food walk', 'Sit-down dinner']);
    assert.equal(capturedTelegramRequest.body.is_anonymous, false);
    assert.equal(capturedTelegramRequest.body.allows_multiple_answers, false);

    await assert.rejects(
      async () => sendPollTool.execute({
        chat_id: 'telegram:test-chat',
        sender_id: 'user_1',
        question: 'Duplicate options?',
        options: ['Cafe', 'cafe']
      }),
      /unique/
    );
    await assert.rejects(
      async () => sendPollTool.execute({
        chat_id: 'telegram:unregistered-chat',
        sender_id: 'user_1',
        question: 'Where now?',
        options: ['Fort', 'Cafe']
      }),
      /not registered/
    );

    const proposalResult = await proposePlanBTool.execute({
      chat_id: 'telegram:test-chat',
      sender_id: 'dispatcher',
      target_date: '2026-06-11',
      affected_stop_id: 'amber_fort',
      risk_type: 'weather',
      risk_level: 'high',
      trigger: 'eveningcheckin',
      summary: 'Heavy rain is likely during the fort visit.',
      alternatives: [
        {
          id: 'museum_swap',
          time: '09:30',
          title: 'Indoor Museum',
          location: 'City Museum'
        }
      ],
      now: '2026-06-10T18:30:00.000Z'
    });
    const proposalData = JSON.parse(proposalResult.content[0].text);
    assert.equal(proposalData.created, true);
    assert.equal(proposalData.intervention.status, 'proposed');
    assert.equal(proposalData.metrics.plan_b_proposals_total, 1);

    const duplicateResult = await proposePlanBTool.execute({
      chat_id: 'telegram:test-chat',
      sender_id: 'dispatcher',
      target_date: '2026-06-11',
      affected_stop_id: 'amber_fort',
      risk_type: 'weather',
      risk_level: 'high',
      trigger: 'eveningcheckin',
      summary: 'Heavy rain is still likely.',
      alternatives: [
        {
          id: 'second_swap',
          title: 'Another Museum'
        }
      ],
      now: '2026-06-10T19:00:00.000Z'
    });
    const duplicateData = JSON.parse(duplicateResult.content[0].text);
    assert.equal(duplicateData.created, false);
    assert.equal(duplicateData.suppressed, true);
    assert.equal(duplicateData.metrics.plan_b_checks_total, 2);
    assert.equal(duplicateData.metrics.plan_b_proposals_total, 1);

    const acceptanceResult = await resolvePlanBTool.execute({
      chat_id: 'telegram:test-chat',
      sender_id: 'user_1',
      intervention_id: proposalData.intervention.intervention_id,
      action: 'accept',
      option_number: 1,
      now: '2026-06-10T19:05:00.000Z'
    });
    const acceptanceData = JSON.parse(acceptanceResult.content[0].text);
    assert.equal(acceptanceData.resolved, true);
    assert.equal(acceptanceData.intervention.status, 'accepted');
    assert.equal(acceptanceData.metrics.plan_b_acceptances_total, 1);

    const postPlanBResult = await loadTool.execute({
      chat_id: 'telegram:test-chat',
      sender_id: 'user_1',
      scope: 'itinerary'
    });
    const postPlanBData = JSON.parse(postPlanBResult.content[0].text);
    const swappedStop = postPlanBData.trip.itinerary[0].stops[0];
    assert.equal(swappedStop.title, 'Indoor Museum');
    assert.equal(swappedStop.plan_b_intervention_id, proposalData.intervention.intervention_id);
    assert.equal(postPlanBData.trip.current_trip_state.pending_interventions[0].status, 'accepted');

    // Test 1: Unregistered group load
    const unregResult = await loadTool.execute({
      chat_id: 'telegram:unregistered-chat',
      sender_id: 'user_1'
    });
    const unregData = JSON.parse(unregResult.content[0].text);
    assert.equal(unregData.group, null);
    assert.equal(unregData.unregistered, true);

    // Test 1b: Synthetic placeholder IDs must not materialize as persistent files
    const syntheticLoad = await loadTool.execute({
      chat_id: 'default_telegram_chat_id',
      sender_id: 'default_telegram_sender_id'
    });
    const syntheticData = JSON.parse(syntheticLoad.content[0].text);
    assert.equal(syntheticData.group, null);
    assert.equal(syntheticData.unregistered, true);
    assert.equal(fs.existsSync(path.join(tempDir, 'groups', 'default_telegram_chat_id.json')), false);
    assert.equal(fs.existsSync(path.join(tempDir, 'users', 'default_telegram_sender_id.json')), false);
    assert.equal(fs.existsSync(path.join(tempDir, 'users', 'cron.json')), false);

    // Test 2: Unregistered group update throws error
    await assert.rejects(
      async () => {
        await saveTool.execute({
          chat_id: 'telegram:unregistered-chat',
          patch: { group: { group_title: 'Unregistered update' } }
        });
      },
      /Unauthorized database update/
    );

    // Test 3: Admin Onboarding via script
    const cp = await import('node:child_process');
    const { execSync } = cp;
    const scriptPath = path.join(__dirname, '../scripts/onboard-group.js');
    execSync(`node "${scriptPath}" "telegram:newly-onboarded" "Newly Onboarded Chat" "admin_1,admin_2"`, {
      env: { ...process.env, TRAVEL_COMPANION_DB_PATH: dbPath }
    });

    // Verify it loads now
    const onboardedResult = await loadTool.execute({
      chat_id: 'telegram:newly-onboarded',
      sender_id: 'admin_1'
    });
    const onboardedData = JSON.parse(onboardedResult.content[0].text);
    assert.equal(onboardedData.group.group_id, 'telegram:newly-onboarded');
    assert.equal(onboardedData.group.group_title, 'Newly Onboarded Chat');
    assert.deepEqual(onboardedData.group.authorized_admins, ['admin_1', 'admin_2']);
    assert.equal(onboardedData.unregistered, undefined);

    // Verify syncRegistry does not write unregistered rows to routine registry
    const unregGroup = {
      group_id: 'telegram:unregistered-active',
      group_title: 'Unregistered Active Group',
      active_trip_id: 'trip_unreg_active',
      is_registered: 0,
      created_at: '2026-06-09T00:00:00.000Z',
      trips: {
        trip_unreg_active: {
          trip_id: 'trip_unreg_active',
          group_id: 'telegram:unregistered-active',
          trip_name: 'Unregistered Trip',
          status: 'active'
        }
      }
    };
    fs.writeFileSync(path.join(tempDir, 'groups', 'telegram_unregistered-active.json'), JSON.stringify(unregGroup, null, 2), 'utf8');

    // Call saveTool on a registered group to trigger syncRegistry
    await saveTool.execute({
      chat_id: 'telegram:test-chat',
      patch: { group: { group_title: 'Fixture Travel Group updated' } }
    });

    // Verify registry content does not contain telegram:unregistered-active
    const registryResult = await loadSchedulerTool.execute({});
    const registryData = JSON.parse(registryResult.content[0].text);
    const hasUnregistered = registryData.targets.some(t => t.group_id === 'telegram:unregistered-active');
    assert.equal(hasUnregistered, false, 'Registry must not contain unregistered targets');

    // Test that the scheduler registry is successfully synced and loaded
    const schedResult = await loadSchedulerTool.execute({});
    const schedData = JSON.parse(schedResult.content[0].text);
    assert.ok(schedData.targets);
    const target = schedData.targets.find(t => t.group_id === 'telegram:test-chat');
    assert.ok(target);
    assert.equal(target.active_trip_id, 'trip_fixture_patna');
    assert.equal(target.trip_status, 'planning');
    assert.equal(schedData.dispatch.has_due_targets, false);

    const registryPath = path.join(tempDir, 'scheduler', 'routine_registry.json');
    fs.mkdirSync(path.dirname(registryPath), { recursive: true });
    fs.writeFileSync(registryPath, JSON.stringify({
      version: 1,
      updated_at: '2026-06-16T00:00:00.000Z',
      targets: [{
        group_id: 'telegram:expired-active',
        group_title: 'Expired Active Trip',
        delivery: { channel: 'telegram', to: 'expired-active' },
        active_trip_id: 'trip_expired',
        trip_status: 'active',
        trip_timezone: 'Asia/Kolkata',
        trip_window: { start_date: '2026-06-10', end_date: '2026-06-15' },
        routines: {
          morning_brief: { enabled: true, local_time: '09:00' },
          evening_checkin: { enabled: true, local_time: '21:00' }
        }
      }, {
        group_id: 'telegram:due-active',
        group_title: 'Due Active Trip',
        delivery: { channel: 'telegram', to: 'due-active' },
        active_trip_id: 'trip_due',
        trip_status: 'active',
        trip_timezone: 'Asia/Kolkata',
        trip_window: { start_date: '2026-06-10', end_date: '2026-06-20' },
        routines: {
          morning_brief: { enabled: true, local_time: '09:00' },
          evening_checkin: { enabled: true, local_time: '21:00' }
        }
      }]
    }, null, 2), 'utf8');

    const dispatchResult = await loadSchedulerTool.execute({ now: '2026-06-16T03:35:00.000Z' });
    const dispatchData = JSON.parse(dispatchResult.content[0].text);
    assert.equal(dispatchData.dispatch.has_due_targets, true);
    assert.deepEqual(
      dispatchData.dispatch.morning_brief.due_targets.map(t => t.group_id),
      ['telegram:due-active']
    );
    assert.deepEqual(dispatchData.dispatch.evening_checkin.due_targets, []);

    // Test: Cross-group user profile isolation and write-protection
    const otherGroup = {
      group_id: 'telegram:other-chat',
      group_title: 'Other Travel Group',
      active_trip_id: 'trip_fixture_other',
      is_registered: 1,
      created_at: '2026-06-09T00:00:00.000Z',
      profile_variables: {
        user_personas: {
          user_other: {
            user_id: 'user_other',
            display_name: 'Other User',
            username: 'other_user_1',
            taste_profile: { dining_preferences: ['non-vegetarian'] },
            profile_variables: {},
            created_at: '2026-06-09T00:00:00.000Z'
          }
        }
      },
      trips: {
        trip_fixture_other: {
          trip_id: 'trip_fixture_other',
          group_id: 'telegram:other-chat',
          trip_name: 'Other Fixture Trip',
          status: 'planning',
          timezone: 'Asia/Kolkata',
          trip_window: { start_date: '2026-06-12', end_date: '2026-06-18' },
          destinations: ['Jaipur'],
          participants: { user_other: { display_name: 'Other User' } },
          itinerary: [],
          current_trip_state: {},
          feedback_log: [],
          photo_gallery: [],
          home_currency: 'USD',
          tickets: [],
          expenses: []
        }
      }
    };
    fs.writeFileSync(path.join(tempDir, 'groups', 'telegram_other-chat.json'), JSON.stringify(otherGroup, null, 2), 'utf8');


    // Load telegram:test-chat and assert only user_1 is present in trip.user_profiles
    const loadTestChat = await loadTool.execute({
      chat_id: 'telegram:test-chat',
      sender_id: 'user_1',
      scope: 'profile'
    });
    const testChatData = JSON.parse(loadTestChat.content[0].text);
    assert.ok(testChatData.trip.user_profiles);
    assert.ok(testChatData.trip.user_profiles.user_1);
    assert.equal(testChatData.trip.user_profiles.user_other, undefined, 'test-chat should not contain other-chat user profiles');

    // Load telegram:other-chat and assert only user_other is present in trip.user_profiles
    const loadOtherChat = await loadTool.execute({
      chat_id: 'telegram:other-chat',
      sender_id: 'user_other',
      scope: 'profile'
    });
    const otherChatData = JSON.parse(loadOtherChat.content[0].text);
    assert.ok(otherChatData.trip.user_profiles);
    assert.ok(otherChatData.trip.user_profiles.user_other);
    assert.equal(otherChatData.trip.user_profiles.user_1, undefined, 'other-chat should not contain test-chat user profiles');

    // Attempt to update user_other from telegram:test-chat context, which must fail
    await assert.rejects(
      async () => {
        await saveTool.execute({
          chat_id: 'telegram:test-chat',
          sender_id: 'user_1',
          patch: {
            users: [
              { user_id: 'user_other', display_name: 'Hacker display name' }
            ]
          }
        });
      },
      /Unauthorized user profile update: user user_other is not a participant of active trip trip_fixture_patna/
    );

    const activeTripSelfMemoryRes = await saveTool.execute({
      chat_id: 'telegram:test-chat',
      sender_id: 'user_new_active',
      patch: {
        users: [
          {
            user_id: 'user_new_active',
            display_name: 'Active Chat Newcomer',
            profile_variables: { tone: 'friendly banter' }
          }
        ]
      }
    });
    assert.equal(JSON.parse(activeTripSelfMemoryRes.content[0].text).success, true);

    const savedActiveConversation = JSON.parse(fs.readFileSync(path.join(tempDir, 'groups', 'telegram_test-chat.json'), 'utf8'));
    const savedActiveNewUser = savedActiveConversation.profile_variables.user_personas.user_new_active;
    assert.equal(savedActiveNewUser.display_name, 'Active Chat Newcomer');
    assert.equal(savedActiveNewUser.profile_variables.tone, 'friendly banter');

    // Test: User profile update when there is NO active trip
    // 1. Clear active trip
    await saveTool.execute({
      chat_id: 'telegram:test-chat',
      patch: {
        group: { active_trip_id: null }
      }
    });

    // 2. Update user_1 (who is in group.authorized_admins / associated with previous trips) - should succeed
    const updateRes = await saveTool.execute({
      chat_id: 'telegram:test-chat',
      patch: {
        users: [
          { user_id: 'user_1', display_name: 'New Tester Name' }
        ]
      }
    });
    const updateResData = JSON.parse(updateRes.content[0].text);
    assert.equal(updateResData.success, true);

    // 3. Attempt to update user_other (unassociated) - should fail
    await assert.rejects(
      async () => {
        await saveTool.execute({
          chat_id: 'telegram:test-chat',
          sender_id: 'user_1',
          patch: {
            users: [
              { user_id: 'user_other', display_name: 'Hacker display name' }
            ]
          }
        });
      },
      /Unauthorized user profile update: user user_other is not associated with this group/
    );

    // 4. A non-admin/new sender may still save their own lightweight profile memory
    const selfMemoryRes = await saveTool.execute({
      chat_id: 'telegram:test-chat',
      sender_id: 'user_new',
      patch: {
        users: [
          {
            user_id: 'user_new',
            display_name: 'New Friend',
            profile_variables: { nickname: 'Newbie Planner' }
          }
        ]
      }
    });
    assert.equal(JSON.parse(selfMemoryRes.content[0].text).success, true);

    const savedNewConversation = JSON.parse(fs.readFileSync(path.join(tempDir, 'groups', 'telegram_test-chat.json'), 'utf8'));
    const savedNewUser = savedNewConversation.profile_variables.user_personas.user_new;
    assert.equal(savedNewUser.display_name, 'New Friend');
    assert.equal(savedNewUser.profile_variables.nickname, 'Newbie Planner');

    await assert.rejects(
      async () => {
        await saveTool.execute({
          chat_id: 'telegram:test-chat',
          sender_id: 'user_new',
          patch: {
            users: [
              { user_id: 'user_other', display_name: 'Still blocked' }
            ]
          }
        });
      },
      /Unauthorized user profile update: user user_other is not associated with this group/
    );

    // 5. Restore active trip
    await saveTool.execute({
      chat_id: 'telegram:test-chat',
      patch: {
        group: { active_trip_id: 'trip_fixture_patna' }
      }
    });

    // 6. Test travel_dna and _confidence field updates and load persistence
    const dnaUpdateRes = await saveTool.execute({
      chat_id: 'telegram:test-chat',
      sender_id: 'user_1',
      patch: {
        users: [
          {
            user_id: 'user_1',
            travel_dna: {
              scores: { food_hunter: 40, explorer: 35, budget_ninja: 25 },
              confidence: 0.72
            },
            _confidence: {
              social_role: 0.75,
              nickname: 0.95
            }
          }
        ]
      }
    });
    const dnaUpdateResData = JSON.parse(dnaUpdateRes.content[0].text);
    assert.equal(dnaUpdateResData.success, true);

    const checkDnaResult = await loadTool.execute({
      chat_id: 'telegram:test-chat',
      sender_id: 'user_1',
      scope: 'profile'
    });
    const checkDnaData = JSON.parse(checkDnaResult.content[0].text);
    assert.ok(checkDnaData.trip.user_profiles.user_1.travel_dna);
    assert.equal(checkDnaData.trip.user_profiles.user_1.travel_dna.confidence, 0.72);
    assert.equal(checkDnaData.trip.user_profiles.user_1.travel_dna.scores.food_hunter, 40);
    assert.ok(checkDnaData.trip.user_profiles.user_1._confidence);
    assert.equal(checkDnaData.trip.user_profiles.user_1._confidence.social_role, 0.75);

    const debugPromptResult = await debugPromptTool.execute({ chat_id: 'telegram:test-chat' });
    const debugPrompt = JSON.parse(debugPromptResult.content[0].text);
    assert.equal(debugPrompt.report_type, 'prompt');
    assert.ok(debugPrompt.context_sources.some((source) => source.name === 'load_current_chat_context.payload'));
    assert.ok(debugPrompt.loaded_files.some((source) => source.name === 'group_file'));
    assert.ok(debugPrompt.total_context.bytes > 0);
    assert.ok(Array.isArray(debugPrompt.largest_token_consumers));
    assert.equal(debugPrompt.prompt_visibility.exact_full_model_prompt_available, false);

    const debugMemoryResult = await debugMemoryTool.execute({ chat_id: 'telegram:test-chat' });
    const debugMemory = JSON.parse(debugMemoryResult.content[0].text);
    assert.equal(debugMemory.report_type, 'memory');
    assert.ok(debugMemory.retrieved.some((memory) => memory.name === 'participant_profiles'));
    assert.ok(debugMemory.retrieved_token_estimate > 0);
    assert.equal(debugMemory.participant_profile_loading.loaded_count, 1);
    assert.ok(Array.isArray(debugMemory.deterministic_memory_updates));
    assert.ok(Array.isArray(debugMemory.background_memory_updates));
    assert.ok(Array.isArray(debugMemory.recent_background_memory_errors));

    const debugToolsResult = await debugToolsTool.execute({ chat_id: 'telegram:test-chat' });
    const debugTools = JSON.parse(debugToolsResult.content[0].text);
    assert.equal(debugTools.report_type, 'tools');
    assert.ok(debugTools.tool_calls.some((call) => call.tool === 'load_current_chat_context'));
    assert.ok(debugTools.tool_calls.every((call) => Number.isFinite(call.duration_ms)));

    const debugRequestResult = await debugRequestTool.execute({ chat_id: 'telegram:test-chat' });
    const debugRequest = JSON.parse(debugRequestResult.content[0].text);
    assert.equal(debugRequest.report_type, 'request');
    assert.ok(debugRequest.timing.total_observed_ms >= 0);
    assert.equal(debugRequest.limitations.exact_model_prompt_tokens.includes('Not visible'), true);
    assert.ok(debugRequest.recommendations.minimum_context.normal_chat.includes('scope=summary'));

    const registeredTools = [];
    const hooks = {};
    plugin.register({
      registerTool: (toolDefinition) => registeredTools.push(toolDefinition),
      on: (eventName, handler) => {
        hooks[eventName] = handler;
      }
    });

    const registeredLoadTool = registeredTools.find((t) => t.name === 'load_current_chat_context');
    assert.ok(registeredLoadTool);
    assert.equal(typeof hooks.message_received, 'function');

    await registeredLoadTool.execute('tool-call-1', {
      chat_id: 'telegram:test-chat',
      sender_id: 'user_1',
      scope: 'profile'
    });

    const beforeHookReport = JSON.parse((await debugPromptTool.execute({ chat_id: 'telegram:test-chat' })).content[0].text);
    assert.ok(beforeHookReport.context_sources.some((source) => source.name === 'load_current_chat_context.payload'));

    await hooks.message_received(
      { senderId: 'user_1', threadId: 'telegram:test-chat' },
      { conversationId: 'telegram:test-chat', senderId: 'user_1' }
    );

    const afterHookReport = JSON.parse((await debugPromptTool.execute({ chat_id: 'telegram:test-chat' })).content[0].text);
    assert.ok(afterHookReport.context_sources.some((source) => source.name === 'auto_chat_brief'));

    const previousAutoRegister = process.env.TRAVEL_COMPANION_TEST_AUTO_REGISTER;
    process.env.TRAVEL_COMPANION_TEST_AUTO_REGISTER = '1';
    try {
      const nestedTitleEvent = {
        senderId: 'user_nested',
        threadId: 'telegram:-nested-title',
        content: 'hello from nested title group',
        message: {
          chat: { title: 'Nested Metadata Crew' },
          from: { first_name: 'Nisha', last_name: 'Rao', username: 'nisha_rao' }
        }
      };
      const nestedTitleCtx = { conversationId: 'telegram:-nested-title', senderId: 'user_nested' };
      await hooks.message_received(nestedTitleEvent, nestedTitleCtx);
      assert.equal(nestedTitleEvent.conversationTitle, 'Nested Metadata Crew');
      assert.equal(nestedTitleEvent.chatTitle, 'Nested Metadata Crew');
      assert.equal(nestedTitleEvent.groupTitle, 'Nested Metadata Crew');
      assert.equal(nestedTitleEvent.chat.title, 'Nested Metadata Crew');
      const nestedTitleGroup = JSON.parse(fs.readFileSync(path.join(tempDir, 'groups', 'telegram_-nested-title.json'), 'utf8'));
      assert.equal(nestedTitleGroup.group_title, 'Nested Metadata Crew');
      assert.equal(nestedTitleGroup.is_registered, 1);
      assert.ok(nestedTitleGroup.updated_at);
      assert.equal(nestedTitleGroup.profile_variables.user_personas.user_nested.display_name, 'Nisha Rao');
      assert.equal(nestedTitleGroup.profile_variables.user_personas.user_nested.username, 'nisha_rao');

      const nestedSummaryRes = await registeredLoadTool.execute('tool-call-title-summary', {
        chat_id: 'telegram:-nested-title',
        sender_id: 'user_nested',
        scope: 'summary'
      });
      const nestedSummary = JSON.parse(nestedSummaryRes.content[0].text);
      assert.equal(nestedSummary.group.group_title, 'Nested Metadata Crew');
      assert.equal(nestedSummary.chat_brief.group_title, 'Nested Metadata Crew');

      let diagnosticsAfterTitle = JSON.parse(fs.readFileSync(path.join(tempDir, 'diagnostics', 'recent_requests.json'), 'utf8'));
      let titleTrace = diagnosticsAfterTitle.requests.find((trace) => trace.chat_id === 'telegram:-nested-title' && trace.conversation_identity);
      assert.ok(titleTrace);
      assert.equal(titleTrace.conversation_identity.group_title, 'Nested Metadata Crew');
      assert.equal(titleTrace.conversation_identity.group_title_placeholder_used, false);
      assert.ok(['ctx.conversationTitle', 'event.conversationTitle', 'event.message.chat.title'].includes(titleTrace.conversation_identity.group_title_source));

      const placeholderGroup = {
        group_id: 'telegram:-placeholder-title',
        group_title: 'Trip Group',
        active_trip_id: null,
        trip_ids: [],
        authorized_admins: [],
        delivery: { channel: 'telegram', to: '-placeholder-title' },
        routine_preferences: {},
        packing_list: { items: [] },
        taste_profile: {},
        profile_variables: {},
        payment_preferences: {},
        is_registered: 1,
        created_at: '2026-06-09T00:00:00.000Z',
        trips: {}
      };
      fs.writeFileSync(path.join(tempDir, 'groups', 'telegram_-placeholder-title.json'), JSON.stringify(placeholderGroup, null, 2), 'utf8');
      const placeholderIntro = parseToolResult(await startIntroTool.execute({
        chat_id: 'telegram:-placeholder-title',
        sender_id: 'user_upgrade'
      }));
      assert.equal(placeholderIntro.group_title, 'Trip Group');
      assert.match(placeholderIntro.messages[0], /^Hey everyone,/);
      assert.doesNotMatch(placeholderIntro.messages[0], /Trip Group/);


      await hooks.message_received(
        {
          senderId: 'user_upgrade',
          threadId: 'telegram:-placeholder-title',
          content: 'upgrade title',
          chat: { title: 'Upgraded Crew' },
          from: { first_name: 'Kabir', username: 'kabir_trips' }
        },
        { conversationId: 'telegram:-placeholder-title', senderId: 'user_upgrade' }
      );
      let upgradedGroup = JSON.parse(fs.readFileSync(path.join(tempDir, 'groups', 'telegram_-placeholder-title.json'), 'utf8'));
      assert.equal(upgradedGroup.group_title, 'Upgraded Crew');
      assert.equal(upgradedGroup.profile_variables.user_personas.user_upgrade.display_name, 'Kabir');

      await hooks.message_received(
        { senderId: 'user_upgrade', threadId: 'telegram:-placeholder-title', content: 'no title in this event' },
        { conversationId: 'telegram:-placeholder-title', senderId: 'user_upgrade' }
      );
      upgradedGroup = JSON.parse(fs.readFileSync(path.join(tempDir, 'groups', 'telegram_-placeholder-title.json'), 'utf8'));
      assert.equal(upgradedGroup.group_title, 'Upgraded Crew');

      await hooks.message_received(
        {
          senderId: 'user_ctx_title',
          threadId: 'telegram:-ctx-title',
          content: 'ctx title event',
          from: { first_name: 'Mira' }
        },
        { conversationId: 'telegram:-ctx-title', senderId: 'user_ctx_title', conversation: { title: 'Context Title Crew' } }
      );
      const ctxTitleGroup = JSON.parse(fs.readFileSync(path.join(tempDir, 'groups', 'telegram_-ctx-title.json'), 'utf8'));
      assert.equal(ctxTitleGroup.group_title, 'Context Title Crew');

      const chatTitleEvent = {
        senderId: 'user_chat_title',
        threadId: 'telegram:-chat-title',
        content: 'chat title event',
        from: { first_name: 'Asha' },
        metadata: { chatTitle: 'Chat Title Crew' }
      };
      await hooks.message_received(chatTitleEvent, { conversationId: 'telegram:-chat-title', senderId: 'user_chat_title' });
      assert.equal(chatTitleEvent.conversationTitle, 'Chat Title Crew');
      assert.equal(chatTitleEvent.chatTitle, 'Chat Title Crew');
      assert.equal(chatTitleEvent.groupTitle, 'Chat Title Crew');
      assert.equal(chatTitleEvent.chat.title, 'Chat Title Crew');
      const chatTitleGroup = JSON.parse(fs.readFileSync(path.join(tempDir, 'groups', 'telegram_-chat-title.json'), 'utf8'));
      assert.equal(chatTitleGroup.group_title, 'Chat Title Crew');

      await hooks.message_received(
        {
          senderId: 'user_conversation_title',
          threadId: 'telegram:-conversation-title',
          content: 'conversation title event',
          conversationTitle: 'Conversation Title Crew',
          from: { first_name: 'Ira' }
        },
        { conversationId: 'telegram:-conversation-title', senderId: 'user_conversation_title' }
      );
      const conversationTitleGroup = JSON.parse(fs.readFileSync(path.join(tempDir, 'groups', 'telegram_-conversation-title.json'), 'utf8'));
      assert.equal(conversationTitleGroup.group_title, 'Conversation Title Crew');

      await hooks.message_received(
        { senderId: 'user_fallback_title', threadId: 'telegram:-fallback-title', content: 'fallback title event' },
        { conversationId: 'telegram:-fallback-title', senderId: 'user_fallback_title' }
      );
      const fallbackTitleGroup = JSON.parse(fs.readFileSync(path.join(tempDir, 'groups', 'telegram_-fallback-title.json'), 'utf8'));
      assert.equal(fallbackTitleGroup.group_title, 'Trip Group');

      await hooks.message_received(
        { senderId: 'user_session_title', threadId: 'telegram:-session-title', content: 'session title event' },
        { conversationId: 'telegram:-session-title', senderId: 'user_session_title' }
      );
      const sessionTitleGroup = JSON.parse(fs.readFileSync(path.join(tempDir, 'groups', 'telegram_-session-title.json'), 'utf8'));
      assert.equal(sessionTitleGroup.group_title, 'banglore trip');
      const sessionIntro = parseToolResult(await startIntroTool.execute({
        chat_id: 'telegram:-session-title',
        sender_id: 'user_session_title'
      }));
      assert.equal(sessionIntro.group_title, 'banglore trip');
      assert.match(sessionIntro.messages[0], /^Hey banglore trip,/);

      fs.writeFileSync(path.join(tempDir, 'groups', 'telegram_-real-title.json'), JSON.stringify({
        ...placeholderGroup,
        group_id: 'telegram:-real-title',
        group_title: 'Already Real Crew',
        delivery: { channel: 'telegram', to: '-real-title' }
      }, null, 2), 'utf8');
      await hooks.message_received(
        { senderId: 'user_real_title', threadId: 'telegram:-real-title', content: 'real title should stay' },
        { conversationId: 'telegram:-real-title', senderId: 'user_real_title' }
      );
      const realTitleGroup = JSON.parse(fs.readFileSync(path.join(tempDir, 'groups', 'telegram_-real-title.json'), 'utf8'));
      assert.equal(realTitleGroup.group_title, 'Already Real Crew');

      await hooks.message_received(
        { senderId: 'user_event_wins', threadId: 'telegram:-event-wins', content: 'event title wins', chat: { title: 'Exact Event Crew' } },
        { conversationId: 'telegram:-event-wins', senderId: 'user_event_wins' }
      );
      const eventWinsGroup = JSON.parse(fs.readFileSync(path.join(tempDir, 'groups', 'telegram_-event-wins.json'), 'utf8'));
      assert.equal(eventWinsGroup.group_title, 'Exact Event Crew');

      await hooks.message_received(
        {
          senderId: 'direct_user_1',
          threadId: 'telegram:777001',
          content: 'direct hello',
          message: { from: { first_name: 'Dev', last_name: 'Traveler', username: 'devtraveler' } }
        },
        { conversationId: 'telegram:777001', senderId: 'direct_user_1' }
      );
      const directGroup = JSON.parse(fs.readFileSync(path.join(tempDir, 'groups', 'telegram_777001.json'), 'utf8'));
      const directUser = directGroup.profile_variables.user_personas.direct_user_1;
      assert.equal(directGroup.group_title, 'Direct Chat with Dev Traveler');
      assert.equal(directGroup.schema_version, 3);
      assert.equal(directGroup.profile_variables.group_persona, '');
      assert.ok(Array.isArray(directGroup.profile_variables.custom_findings));
      assert.ok(Array.isArray(directGroup.profile_variables.negative_preferences));
      assert.ok(Array.isArray(directGroup.profile_variables.regret_log));
      assert.ok(Array.isArray(directGroup.profile_variables.lore));
      assert.equal(directGroup.taste_profile.group_travel_dna.scores.food_hunter, 0);
      assert.equal(directUser.display_name, 'Dev Traveler');
      assert.equal(directUser.username, 'devtraveler');
      assert.ok(Array.isArray(directUser.profile_variables.custom_findings));
      assert.ok(Array.isArray(directUser.profile_variables.negative_preferences));
      assert.equal(directUser.travel_dna.scores.explorer, 0);

      const richExistingGroup = {
        group_id: 'telegram:-rich-existing',
        group_title: 'Real Crew Name',
        active_trip_id: 'trip_rich',
        trip_ids: ['trip_rich'],
        authorized_admins: ['owner_user'],
        delivery: { channel: 'telegram', to: '-rich-existing', parse_mode: 'HTML' },
        routine_preferences: { morning_brief: { enabled: true, local_time: '08:30' } },
        packing_list: { items: [{ id: 'passport', claimed_by: 'owner_user' }] },
        taste_profile: {
          dining_preferences: ['chaat'],
          custom_food_findings: [{ finding_id: 'old_food', food_item_or_cuisine: 'kachori', type: 'like' }]
        },
        profile_variables: {
          group_persona: 'Playful food-first planning group.',
          group_vibe: { alignment: { value: 'mixed', confidence: 0.7 } },
          conversation_style: { humor_style: { value: 'banter', confidence: 0.8 } },
          custom_findings: [{ finding_id: 'old_group_finding', category: 'pace', description: 'Slow mornings.' }],
          negative_preferences: [{ preference_id: 'old_group_avoid', item_to_avoid: 'packed buses' }],
          regret_log: [{ regret_id: 'old_regret', summary: 'Too many temples in one day.' }],
          lore: [{ lore_id: 'old_lore', title: 'Kachori vote' }],
          user_personas: {
            owner_user: {
              user_id: 'owner_user',
              display_name: 'Owner',
              profile_variables: { custom_findings: [{ finding_id: 'owner_note', category: 'role' }] },
              travel_dna: { scores: { explorer: 25 }, confidence: 0.5 }
            }
          }
        },
        payment_preferences: { currency: 'INR' },
        is_registered: 1,
        created_at: '2026-06-09T00:00:00.000Z',
        unknown_group_field: { keep: true },
        trips: {
          trip_rich: {
            trip_id: 'trip_rich',
            group_id: 'telegram:-rich-existing',
            trip_name: 'Rich Trip',
            status: 'planning',
            participants: { owner_user: { display_name: 'Owner' } },
            itinerary: [],
            unknown_trip_field: 'keep-trip-field'
          }
        }
      };
      fs.writeFileSync(path.join(tempDir, 'groups', 'telegram_-rich-existing.json'), JSON.stringify(richExistingGroup, null, 2), 'utf8');

      await hooks.message_received(
        {
          senderId: 'new_joiner',
          threadId: 'telegram:-rich-existing',
          content: 'hello everyone',
          from: { first_name: 'New', last_name: 'Joiner', username: 'newjoiner' }
        },
        { conversationId: 'telegram:-rich-existing', senderId: 'new_joiner' }
      );
      const richAfterJoin = JSON.parse(fs.readFileSync(path.join(tempDir, 'groups', 'telegram_-rich-existing.json'), 'utf8'));
      assert.equal(richAfterJoin.group_title, 'Real Crew Name');
      assert.deepEqual(richAfterJoin.authorized_admins, ['owner_user']);
      assert.equal(richAfterJoin.unknown_group_field.keep, true);
      assert.equal(richAfterJoin.trips.trip_rich.unknown_trip_field, 'keep-trip-field');
      assert.equal(richAfterJoin.profile_variables.group_persona, 'Playful food-first planning group.');
      assert.equal(richAfterJoin.profile_variables.user_personas.owner_user.display_name, 'Owner');
      assert.equal(richAfterJoin.profile_variables.user_personas.new_joiner.display_name, 'New Joiner');
      assert.equal(richAfterJoin.profile_variables.user_personas.new_joiner.username, 'newjoiner');
      assert.equal(richAfterJoin.profile_variables.user_personas.new_joiner.travel_dna.scores.nightlife_explorer, 0);
    } finally {
      if (previousAutoRegister === undefined) {
        delete process.env.TRAVEL_COMPANION_TEST_AUTO_REGISTER;
      } else {
        process.env.TRAVEL_COMPANION_TEST_AUTO_REGISTER = previousAutoRegister;
      }
    }

    const mergeSafeGroup = {
      group_id: 'telegram:-merge-safe',
      group_title: 'Merge Safe Crew',
      active_trip_id: 'trip_merge_safe',
      trip_ids: ['trip_merge_safe'],
      authorized_admins: ['owner_user'],
      delivery: { channel: 'telegram', to: '-merge-safe', parse_mode: 'HTML' },
      routine_preferences: {
        morning_brief: { enabled: true, local_time: '08:00' },
        quiet_hours: { start: '23:00', end: '07:00' }
      },
      packing_list: { items: [{ id: 'passport', claimed_by: 'owner_user' }], note: 'carry physical IDs' },
      taste_profile: { dining_preferences: ['vegetarian'] },
      profile_variables: { custom_findings: [{ finding_id: 'existing_group_note', category: 'pace' }] },
      payment_preferences: { currency: 'INR', split_style: 'equal' },
      is_registered: 1,
      created_at: '2026-06-09T00:00:00.000Z',
      trips: {
        trip_merge_safe: {
          trip_id: 'trip_merge_safe',
          group_id: 'telegram:-merge-safe',
          trip_name: 'Merge Safe Trip',
          status: 'planning',
          timezone: 'Asia/Kolkata',
          trip_window: { start_date: '2026-07-01' },
          destinations: ['Jaipur'],
          participants: { owner_user: { display_name: 'Owner' } },
          itinerary: [],
          current_trip_state: { mood: 'calm' },
          feedback_log: [],
          photo_gallery: [],
          home_currency: 'INR',
          tickets: [],
          expenses: [],
          unknown_trip_field: 'keep-existing-trip-field'
        }
      }
    };
    fs.writeFileSync(path.join(tempDir, 'groups', 'telegram_-merge-safe.json'), JSON.stringify(mergeSafeGroup, null, 2), 'utf8');

    const mergeSafeRes = await saveTool.execute({
      chat_id: 'telegram:-merge-safe',
      sender_id: 'owner_user',
      patch: {
        group: {
          delivery: { thread_id: 'thread-1' },
          routine_preferences: { evening_checkin: { enabled: false, local_time: '21:30' } },
          packing_list: { weather_note: 'rain expected' },
          payment_preferences: { upi_enabled: true },
          profile_variables: {
            custom_findings: [{ finding_id: 'new_group_note', category: 'budget', description: 'Likes prepaid bookings.' }]
          }
        },
        trip: {
          trip_id: 'trip_merge_safe',
          status: 'active',
          current_trip_state: { phase: 'booking' },
          experimental_trip_note: 'patch-added-note'
        }
      }
    });
    assert.equal(JSON.parse(mergeSafeRes.content[0].text).success, true);
    const mergeSafeAfter = JSON.parse(fs.readFileSync(path.join(tempDir, 'groups', 'telegram_-merge-safe.json'), 'utf8'));
    assert.equal(mergeSafeAfter.delivery.parse_mode, 'HTML');
    assert.equal(mergeSafeAfter.delivery.thread_id, 'thread-1');
    assert.equal(mergeSafeAfter.routine_preferences.morning_brief.local_time, '08:00');
    assert.equal(mergeSafeAfter.routine_preferences.evening_checkin.enabled, false);
    assert.equal(mergeSafeAfter.packing_list.items[0].id, 'passport');
    assert.equal(mergeSafeAfter.packing_list.weather_note, 'rain expected');
    assert.equal(mergeSafeAfter.payment_preferences.currency, 'INR');
    assert.equal(mergeSafeAfter.payment_preferences.upi_enabled, true);
    assert.equal(mergeSafeAfter.profile_variables.custom_findings.some((finding) => finding.finding_id === 'existing_group_note'), true);
    assert.equal(mergeSafeAfter.profile_variables.custom_findings.some((finding) => finding.finding_id === 'new_group_note'), true);
    assert.equal(mergeSafeAfter.trips.trip_merge_safe.unknown_trip_field, 'keep-existing-trip-field');
    assert.equal(mergeSafeAfter.trips.trip_merge_safe.experimental_trip_note, 'patch-added-note');
    assert.equal(mergeSafeAfter.trips.trip_merge_safe.current_trip_state.mood, 'calm');
    assert.equal(mergeSafeAfter.trips.trip_merge_safe.current_trip_state.phase, 'booking');

    delete process.env.TRAVEL_COMPANION_ENABLE_DETERMINISTIC_MEMORY;
    await hooks.message_received(
      { senderId: 'user_1', threadId: 'telegram:test-chat', content: 'take bus 29 to the old market' },
      { conversationId: 'telegram:test-chat', senderId: 'user_1' }
    );
    const noDefaultDeterministicConversation = JSON.parse(fs.readFileSync(path.join(tempDir, 'groups', 'telegram_test-chat.json'), 'utf8'));
    assert.equal(noDefaultDeterministicConversation.profile_variables.user_personas.user_1.profile_variables.demographics?.age, undefined, 'deterministic regex memory must be opt-in and must not infer age from transit numbers');

    process.env.TRAVEL_COMPANION_ENABLE_DETERMINISTIC_MEMORY = '1';
    await hooks.message_received(
      { senderId: 'user_1', threadId: 'telegram:test-chat', content: 'hey, my age is 29' },
      { conversationId: 'telegram:test-chat', senderId: 'user_1' }
    );

    const ageConversation = JSON.parse(fs.readFileSync(path.join(tempDir, 'groups', 'telegram_test-chat.json'), 'utf8'));
    const ageUser = ageConversation.profile_variables.user_personas.user_1;
    assert.equal(ageUser.profile_variables.demographics.age, 29);
    assert.equal(ageUser.profile_variables.behavioral_profile.age_group.value, 'Millennial');
    assert.equal(ageUser._confidence['profile_variables.demographics.age'], 1);
    assert.equal(ageUser.profile_variables.custom_findings.some((finding) => finding.finding_id === 'det_explicit_age'), true);

    await hooks.message_received(
      { senderId: 'user_1', threadId: 'telegram:test-chat', content: 'I love coffee and I hate buses' },
      { conversationId: 'telegram:test-chat', senderId: 'user_1' }
    );

    const dynamicConversation = JSON.parse(fs.readFileSync(path.join(tempDir, 'groups', 'telegram_test-chat.json'), 'utf8'));
    const dynamicUser = dynamicConversation.profile_variables.user_personas.user_1;
    assert.equal(dynamicUser.taste_profile.custom_food_findings.some((finding) => finding.food_item_or_cuisine === 'coffee' && finding.type === 'like'), true);
    assert.equal(dynamicUser.profile_variables.negative_preferences.some((pref) => pref.item_to_avoid === 'buses' && pref.strength === 'dislike'), true);

    const dynamicSaveRes = await saveTool.execute({
      chat_id: 'telegram:test-chat',
      sender_id: 'user_1',
      patch: {
        users: [
          {
            user_id: 'user_1',
            profile_variables: {
              behavioral_profile: {
                luggage_philosophy: {
                  value: 'minimalist',
                  confidence: 0.77,
                  reasoning: 'Prefers carry-on only.',
                  detected_at: '2026-06-16T00:00:00Z',
                  updated_at: '2026-06-16T00:00:00Z'
                }
              },
              custom_findings: [
                {
                  finding_id: 'det_carry_on_only',
                  category: 'packing',
                  description: 'Travels with carry-on only.',
                  source_turn: 'I only travel with a carry-on.',
                  confidence: 0.9,
                  detected_at: '2026-06-16T00:00:00Z'
                }
              ]
            }
          }
        ]
      }
    });
    assert.equal(JSON.parse(dynamicSaveRes.content[0].text).success, true);

    const mergedConversation = JSON.parse(fs.readFileSync(path.join(tempDir, 'groups', 'telegram_test-chat.json'), 'utf8'));
    const mergedUser = mergedConversation.profile_variables.user_personas.user_1;
    assert.equal(mergedUser.profile_variables.behavioral_profile.age_group.value, 'Millennial');
    assert.equal(mergedUser.profile_variables.behavioral_profile.luggage_philosophy.value, 'minimalist');
    assert.equal(mergedUser.profile_variables.custom_findings.some((finding) => finding.finding_id === 'det_carry_on_only'), true);

    const diagnostics = JSON.parse(fs.readFileSync(path.join(tempDir, 'diagnostics', 'recent_requests.json'), 'utf8'));
    const ageTraces = diagnostics.requests.filter((trace) => Array.isArray(trace.deterministic_memory_updates) && trace.deterministic_memory_updates.some((update) => Array.isArray(update.updates) && update.updates.some((item) => item.type === 'explicit_age')));
    const foodTraces = diagnostics.requests.filter((trace) => Array.isArray(trace.deterministic_memory_updates) && trace.deterministic_memory_updates.some((update) => Array.isArray(update.updates) && update.updates.some((item) => item.type === 'food_like')));
    const dislikeTraces = diagnostics.requests.filter((trace) => Array.isArray(trace.deterministic_memory_updates) && trace.deterministic_memory_updates.some((update) => Array.isArray(update.updates) && update.updates.some((item) => item.type === 'food_dislike')));
    assert.ok(ageTraces.length >= 1);
    assert.ok(foodTraces.length >= 1);
    assert.ok(dislikeTraces.length >= 1);
    assert.equal(ageTraces[ageTraces.length - 1].lifecycle_hooks, true);

    // Group Chat Memory Isolation Test
    const groupGroup = {
      group_id: 'telegram:-test-group',
      group_title: 'Fixture Group Chat',
      active_trip_id: 'trip_fixture_patna',
      trip_ids: ['trip_fixture_patna'],
      authorized_admins: ['user_1'],
      delivery: { channel: 'telegram', to: '-test-group' },
      routine_preferences: { morning_brief: { enabled: true, local_time: '09:00' } },
      packing_list: { items: [] },
      taste_profile: {},
      profile_variables: {},
      payment_preferences: {},
      is_registered: 1,
      created_at: '2026-06-09T00:00:00.000Z',
      trips: {
        trip_fixture_patna: {
          trip_id: 'trip_fixture_patna',
          group_id: 'telegram:-test-group',
          trip_name: 'Patna Fixture Trip',
          status: 'planning',
          participants: { user_1: { display_name: 'Tester' } },
          itinerary: []
        }
      }
    };
    fs.writeFileSync(path.join(tempDir, 'groups', 'telegram_-test-group.json'), JSON.stringify(groupGroup, null, 2), 'utf8');

    // Call message_received hook on group chat
    await hooks.message_received(
      { senderId: 'user_1', threadId: 'telegram:-test-group', content: 'hey, my age is 35' },
      { conversationId: 'telegram:-test-group', senderId: 'user_1' }
    );

    // Verify the same sender's separate direct/test conversation record was NOT updated by the group chat.
    const testChatConversation = JSON.parse(fs.readFileSync(path.join(tempDir, 'groups', 'telegram_test-chat.json'), 'utf8'));
    const userGlobalObj = testChatConversation.profile_variables.user_personas.user_1;
    assert.notEqual(userGlobalObj.profile_variables.demographics?.age, 35);

    // Verify group file WAS updated under profile_variables.user_personas['user_1']
    let groupSaved = JSON.parse(fs.readFileSync(path.join(tempDir, 'groups', 'telegram_-test-group.json'), 'utf8'));
    let groupUserObj = groupSaved.profile_variables?.user_personas?.user_1;
    assert.ok(groupUserObj);
    assert.equal(groupUserObj.profile_variables.demographics.age, 35);
    assert.equal(groupUserObj.profile_variables.behavioral_profile.age_group.value, 'Millennial');

    await hooks.message_received(
      { senderId: 'group_only_user', threadId: 'telegram:-test-group', content: 'I am vegan' },
      { conversationId: 'telegram:-test-group', senderId: 'group_only_user' }
    );
    groupSaved = JSON.parse(fs.readFileSync(path.join(tempDir, 'groups', 'telegram_-test-group.json'), 'utf8'));
    assert.ok(groupSaved.profile_variables?.user_personas?.group_only_user?.taste_profile?.custom_food_findings?.some((finding) => finding.type === 'dietary_restriction' && finding.food_item_or_cuisine === 'vegan'));
    assert.equal(fs.existsSync(path.join(tempDir, 'users', 'group_only_user.json')), false, 'group-only users must not be written to stale global user files');
    delete process.env.TRAVEL_COMPANION_ENABLE_DETERMINISTIC_MEMORY;
    // Verify load_current_chat_context on group chat loads from group file and ignores global user file
    groupSaved.profile_variables.user_personas.user_1.persona = 'Group specific persona narrative';
    fs.writeFileSync(path.join(tempDir, 'groups', 'telegram_-test-group.json'), JSON.stringify(groupSaved, null, 2), 'utf8');

    const groupLoadRes = await loadTool.execute({
      chat_id: 'telegram:-test-group',
      sender_id: 'user_1',
      scope: 'profile'
    });
    const groupLoadData = JSON.parse(groupLoadRes.content[0].text);
    assert.equal(groupLoadData.trip.user_profiles.user_1.persona, 'Group specific persona narrative');

    // Test end-to-end memory-updater.mjs script execution
    const http = await import('node:http');

    // Create a mock completions server
    let lastRequestBody = null;
    mockServer = http.createServer((req, res) => {
      let body = '';
      req.on('data', chunk => { body += chunk; });
      req.on('end', () => {
        try {
          lastRequestBody = JSON.parse(body);
        } catch {}
        const isGroupProfileRequest = lastRequestBody?.messages?.[0]?.content?.includes('Group Travel Persona Memory Decider');
        const content = isGroupProfileRequest
          ? {
              has_updates: true,
              reasoning: "Group test reasoning",
              group_persona: "Fixture group likes relaxed food-first planning.",
              group_vibe: {
                pace: { value: "relaxed", confidence: 0.8, reasoning: "Test group signal" }
              },
              conversation_style: {
                language_mix: { value: "hinglish", confidence: 0.75, evidence: "Fixture group uses Hinglish casually", updated_at: "2026-06-24T00:00:00.000Z" },
                reply_length: { value: "short", confidence: 0.7, evidence: "Fixture group prefers compact replies", updated_at: "2026-06-24T00:00:00.000Z" }
              },
              user_conversation_style: {
                humor_style: { value: "teasing", confidence: 0.72, evidence: "Fixture sender banters with light teasing", updated_at: "2026-06-24T00:00:00.000Z" }
              }
            }
          : {
              has_updates: true,
              reasoning: "Test reasoning",
              persona_narrative: "Dynamic updated test narrative"
            };
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({
          choices: [
            {
              message: {
                content: JSON.stringify(content)
              }
            }
          ]
        }));
      });
    });

    // Start server on a dynamic port
    await new Promise((resolve) => {
      mockServer.listen(0, '127.0.0.1', () => {
        resolve();
      });
    });
    const mockPort = mockServer.address().port;

    // Create mock openclaw.json config
    const mockConfig = {
      gateway: {
        port: mockPort,
        auth: { token: 'mock-token' }
      },
      agents: {
        list: [
          { id: 'travel-companion', model: 'mock-model' }
        ]
      }
    };
    const mockConfigPath = path.join(tempDir, 'openclaw.json');
    fs.writeFileSync(mockConfigPath, JSON.stringify(mockConfig), 'utf8');

    // Set config env and run script for group chat
    const updaterScriptPath = path.join(__dirname, '../scripts/memory-updater.mjs');
    const { exec } = await import('node:child_process');
    await new Promise((resolve, reject) => {
      exec(`node "${updaterScriptPath}" "user" "telegram:-test-group" "user_1" "hello" "hi"`, {
        env: {
          ...process.env,
          OPENCLAW_CONFIG_PATH: mockConfigPath,
          TRAVEL_COMPANION_DB_PATH: dbPath
        }
      }, (error) => {
        if (error) reject(error);
        else resolve();
      });
    });

    // Verify group file was updated by script
    const groupSavedAfterScript = JSON.parse(fs.readFileSync(path.join(tempDir, 'groups', 'telegram_-test-group.json'), 'utf8'));
    assert.equal(
      groupSavedAfterScript.profile_variables?.user_personas?.user_1?.persona,
      "Dynamic updated test narrative"
    );
    assert.equal(lastRequestBody.model, 'openclaw/travel-companion');

    // Run a second time to verify the existing narrative is correctly read and passed in the completions payload
    await new Promise((resolve, reject) => {
      exec(`node "${updaterScriptPath}" "user" "telegram:-test-group" "user_1" "new message" "new reply"`, {
        env: {
          ...process.env,
          OPENCLAW_CONFIG_PATH: mockConfigPath,
          TRAVEL_COMPANION_DB_PATH: dbPath
        }
      }, (error) => {
        if (error) reject(error);
        else resolve();
      });
    });

    // Assert that the completions API received the existing narrative
    assert.ok(lastRequestBody);
    assert.ok(lastRequestBody.messages[1].content.includes("Dynamic updated test narrative"));
    const groupUpdaterScriptPath = path.join(__dirname, '../scripts/memory-updater.mjs');
    await new Promise((resolve, reject) => {
      exec(`node "${groupUpdaterScriptPath}" "group" "telegram:-test-group" "user_1" "we want a chill food trip" "I will keep it relaxed and food-first."`, {
        env: {
          ...process.env,
          OPENCLAW_CONFIG_PATH: mockConfigPath,
          TRAVEL_COMPANION_DB_PATH: dbPath
        }
      }, (error) => {
        if (error) reject(error);
        else resolve();
      });
    });

    const groupAfterGroupUpdater = JSON.parse(fs.readFileSync(path.join(tempDir, 'groups', 'telegram_-test-group.json'), 'utf8'));
    assert.equal(groupAfterGroupUpdater.profile_variables.group_persona, 'Fixture group likes relaxed food-first planning.');
    assert.equal(groupAfterGroupUpdater.profile_variables.group_vibe.pace.value, 'relaxed');
    assert.equal(groupAfterGroupUpdater.profile_variables.conversation_style.language_mix.value, 'hinglish');
    assert.equal(groupAfterGroupUpdater.profile_variables.conversation_style.reply_length.value, 'short');
    assert.ok(groupAfterGroupUpdater.profile_variables.user_personas.user_1, 'group updater must not delete user personas');
    assert.equal(groupAfterGroupUpdater.profile_variables.user_personas.user_1.profile_variables.conversation_style.humor_style.value, 'teasing');

    // Verify explicit opt-in fallback can save conservative memory when the gateway returns 404.
    fallbackServer = http.createServer((req, res) => {
      req.resume();
      res.writeHead(404, { 'Content-Type': 'text/plain' });
      res.end('Not Found');
    });
    await new Promise((resolve) => {
      fallbackServer.listen(0, '127.0.0.1', () => resolve());
    });
    const fallbackConfigPath = path.join(tempDir, 'openclaw-fallback.json');
    fs.writeFileSync(fallbackConfigPath, JSON.stringify({
      gateway: { port: fallbackServer.address().port, auth: { token: 'mock-token' } },
      agents: { list: [{ id: 'travel-companion' }] }
    }), 'utf8');

    fs.writeFileSync(path.join(tempDir, 'groups', 'telegram_fallback-private.json'), JSON.stringify({
      group_id: 'telegram:fallback-private',
      group_title: 'Direct Chat with fallback_user',
      active_trip_id: null,
      trip_ids: [],
      authorized_admins: ['fallback_user'],
      delivery: { channel: 'telegram', to: 'fallback-private' },
      routine_preferences: {},
      packing_list: { items: [] },
      taste_profile: {},
      profile_variables: { user_personas: {} },
      payment_preferences: {},
      is_registered: 1,
      created_at: '2026-06-09T00:00:00.000Z',
      trips: {}
    }, null, 2), 'utf8');

    await new Promise((resolve, reject) => {
      exec(`node "${updaterScriptPath}" "user" "telegram:fallback-private" "fallback_user" "I am vegan and I prefer slow pacing" "I will remember that for food and pacing."`, {
        env: {
          ...process.env,
          OPENCLAW_CONFIG_PATH: fallbackConfigPath,
          TRAVEL_COMPANION_DB_PATH: dbPath,
          TRAVEL_COMPANION_ENABLE_MEMORY_FALLBACK: '1'
        }
      }, (error) => {
        if (error) reject(error);
        else resolve();
      });
    });
    const fallbackConversation = JSON.parse(fs.readFileSync(path.join(tempDir, 'groups', 'telegram_fallback-private.json'), 'utf8'));
    const fallbackUser = fallbackConversation.profile_variables.user_personas.fallback_user;
    assert.match(fallbackUser.persona, /vegan|slow pacing/);
    assert.equal(fallbackUser.profile_variables.persona_narrative, fallbackUser.persona);
    assert.ok(fallbackUser.taste_profile.custom_food_findings.some((finding) => finding.type === 'dietary_restriction' && finding.food_item_or_cuisine === 'vegan'));
    assert.equal(fallbackUser.profile_variables.travel_preferences.pace_preference.value, 'slow pacing');

    await new Promise((resolve, reject) => {
      exec(`node "${groupUpdaterScriptPath}" "group" "telegram:-test-group" "user_1" "we want a budget trip" "I will keep the plan budget-focused."`, {
        env: {
          ...process.env,
          OPENCLAW_CONFIG_PATH: fallbackConfigPath,
          TRAVEL_COMPANION_DB_PATH: dbPath,
          TRAVEL_COMPANION_ENABLE_MEMORY_FALLBACK: '1'
        }
      }, (error) => {
        if (error) reject(error);
        else resolve();
      });
    });
    const fallbackGroup = JSON.parse(fs.readFileSync(path.join(tempDir, 'groups', 'telegram_-test-group.json'), 'utf8'));
    assert.equal(fallbackGroup.profile_variables.group_vibe.budget_style.value, 'budget');
    assert.ok(fallbackGroup.profile_variables.memory_events.some((event) => event.category === 'group_persona'));

  } finally {
    if (mockServer) {
      try { mockServer.close(); } catch {}
    }
    if (fallbackServer) {
      try { fallbackServer.close(); } catch {}
    }
    delete process.env.TRAVEL_COMPANION_DB_PATH;
    if (previousTelegramBotToken === undefined) {
      delete process.env.TELEGRAM_BOT_TOKEN;
    } else {
      process.env.TELEGRAM_BOT_TOKEN = previousTelegramBotToken;
    }
    if (previousOpenClawStateDir === undefined) {
      delete process.env.OPENCLAW_STATE_DIR;
    } else {
      process.env.OPENCLAW_STATE_DIR = previousOpenClawStateDir;
    }
    if (previousFetch === undefined) {
      delete globalThis.fetch;
    } else {
      globalThis.fetch = previousFetch;
    }
    fs.rmSync(tempDir, { recursive: true, force: true });
  }
});

test('travel context loader end-to-end city-updater.mjs execution', async () => {
  const tempDir = fs.mkdtempSync(fs.realpathSync(os.tmpdir()) + path.sep + 'travel-context-loader-city-test-');
  const dbPath = path.join(tempDir, 'travel_companion_fixture.db');
  process.env.TRAVEL_COMPANION_DB_PATH = dbPath;

  try {
    fs.mkdirSync(path.join(tempDir, 'groups'), { recursive: true });
    fs.mkdirSync(path.join(tempDir, 'cities'), { recursive: true });

    // Seed a group file with an active trip and unmerged feedback
    const group = {
      group_id: 'telegram:-test-group',
      group_title: 'Test Group',
      active_trip_id: 'trip_123',
      trip_ids: ['trip_123'],
      authorized_admins: ['user_1'],
      is_registered: 1,
      created_at: new Date().toISOString(),
      trips: {
        trip_123: {
          trip_id: 'trip_123',
          group_id: 'telegram:-test-group',
          trip_name: 'Test Trip',
          status: 'active',
          destinations: ['Jaipur'],
          feedback_log: [
            {
              feedback_id: 'feed_1',
              user_id: 'user_1',
              stop_id: 'amber_fort',
              rating: 5,
              comment: 'Great view and climb at Amber Fort',
              created_at: new Date().toISOString()
            }
          ]
        }
      }
    };
    fs.writeFileSync(path.join(tempDir, 'groups', 'telegram_-test-group.json'), JSON.stringify(group, null, 2), 'utf8');

    // Create a mock completions server
    const http = await import('node:http');
    let lastRequestBody = null;
    let mockServer = null;
    mockServer = http.createServer((req, res) => {
      let body = '';
      req.on('data', chunk => { body += chunk; });
      req.on('end', () => {
        try {
          lastRequestBody = JSON.parse(body);
        } catch {}
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({
          choices: [
            {
              message: {
                content: JSON.stringify({
                  has_updates: true,
                  updated_cities: {
                    jaipur: {
                      city: 'jaipur',
                      commute_guide: { methods: [] },
                      scams_warnings: [],
                      landmark_directory: {
                        amber_fort: {
                          name: 'Amber Fort',
                          average_visitor_score: 5.0,
                          user_reviews: ['Great view and climb at Amber Fort']
                        }
                      },
                      dining_directory: {}
                    }
                  },
                  merged_feedback_ids: ['feed_1']
                })
              }
            }
          ]
        }));
      });
    });

    // Start server on a dynamic port
    await new Promise((resolve) => {
      mockServer.listen(0, '127.0.0.1', () => {
        resolve();
      });
    });
    const mockPort = mockServer.address().port;

    // Create mock openclaw.json config
    const mockConfig = {
      gateway: {
        port: mockPort,
        auth: { token: 'mock-token' }
      },
      agents: {
        list: [
          { id: 'travel-companion', model: 'mock-model' }
        ]
      }
    };
    const mockConfigPath = path.join(tempDir, 'openclaw.json');
    fs.writeFileSync(mockConfigPath, JSON.stringify(mockConfig), 'utf8');

    // Set config env and run script for group chat
    const updaterScriptPath = path.join(__dirname, '../scripts/city-updater.mjs');
    const { exec } = await import('node:child_process');
    await new Promise((resolve, reject) => {
      exec(`node "${updaterScriptPath}" "telegram:-test-group"`, {
        env: {
          ...process.env,
          OPENCLAW_CONFIG_PATH: mockConfigPath,
          TRAVEL_COMPANION_DB_PATH: dbPath
        }
      }, (error) => {
        if (error) reject(error);
        else resolve();
      });
    });

    // Verify city file was updated and feedback log was marked as merged
    const jaipurFilePath = path.join(tempDir, 'cities', 'jaipur.json');
    assert.ok(fs.existsSync(jaipurFilePath));
    const cityData = JSON.parse(fs.readFileSync(jaipurFilePath, 'utf8'));
    assert.equal(cityData.city, 'jaipur');
    assert.equal(cityData.landmark_directory.amber_fort.name, 'Amber Fort');
    assert.equal(cityData.landmark_directory.amber_fort.average_visitor_score, 5.0);
    assert.equal(lastRequestBody.model, 'openclaw/travel-companion');

    const groupSavedAfterScript = JSON.parse(fs.readFileSync(path.join(tempDir, 'groups', 'telegram_-test-group.json'), 'utf8'));
    assert.equal(groupSavedAfterScript.trips.trip_123.feedback_log[0].merged_to_public, true);

    // Clean up mock completions server
    mockServer.close();
  } finally {
    try { mockServer?.close(); } catch {}
    delete process.env.TRAVEL_COMPANION_DB_PATH;
    fs.rmSync(tempDir, { recursive: true, force: true });
  }
});
test('vlog-knowledge-ingester.mjs stores refined YouTube transcript insights without raw transcript text', async () => {
  const tempDir = fs.mkdtempSync(fs.realpathSync(os.tmpdir()) + path.sep + 'travel-context-loader-vlog-test-');
  const dbPath = path.join(tempDir, 'travel_companion_fixture.db');
  process.env.TRAVEL_COMPANION_DB_PATH = dbPath;

  try {
    fs.mkdirSync(path.join(tempDir, 'cities'), { recursive: true });
    fs.writeFileSync(path.join(tempDir, 'cities', 'jaipur.json'), JSON.stringify({
      city: 'jaipur',
      commute_guide: { methods: [{ type: 'Metro', description: 'Existing metro note.' }] },
      scams_warnings: [],
      landmark_directory: { hawa_mahal: { name: 'Hawa Mahal' } },
      dining_directory: {},
      last_updated: '2026-06-09T00:00:00.000Z'
    }, null, 2), 'utf8');

    const http = await import('node:http');
    let lastRequestBody = null;
    let mockServer = null;
    mockServer = http.createServer((req, res) => {
      let body = '';
      req.on('data', chunk => { body += chunk; });
      req.on('end', () => {
        try {
          lastRequestBody = JSON.parse(body);
        } catch {}
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({
          choices: [
            {
              message: {
                content: JSON.stringify({
                  has_updates: true,
                  updated_city: {
                    city: 'jaipur',
                    commute_guide: {
                      methods: [
                        { type: 'E-rickshaw', description: 'Use e-rickshaws inside the old city lanes.' }
                      ]
                    },
                    scams_warnings: [
                      { target_location: 'Hawa Mahal road', scam_type: 'Overpriced photo spots', description: 'Agree on photo prices first.', reports_count: 1 }
                    ],
                    landmark_directory: {
                      hawa_mahal: { name: 'Hawa Mahal', crowd_avoidance_tip: 'Go near sunrise for cleaner photos.' }
                    },
                    dining_directory: {},
                    city_insights: {
                      overview: ['Jaipur old city is best experienced early, on foot, with short e-rickshaw hops.'],
                      landmarks: [{ name: 'Johri Bazaar', category: 'market', confidence: 0.74 }],
                      food: [],
                      commute: [{ text: 'Use e-rickshaws inside the old city lanes.', confidence: 0.78 }],
                      scams_warnings: [],
                      stay_areas: [],
                      itinerary_patterns: [{ text: 'Start with Hawa Mahal, then walk into Johri Bazaar before lunch.', confidence: 0.82 }],
                      budget_tips: [],
                      season_weather: [],
                      local_tips: [{ text: 'Carry cash for short e-rickshaw rides in the old city.', confidence: 0.78 }],
                      audience_fit: { friends: [], couples: [], family: [], solo: [], mixed: [] },
                      trip_length_fit: { half_day: [], one_day: [], weekend_2_3_days: [], short_trip_4_7_days: [], under_1_month: [] }
                    }
                  }
                })
              }
            }
          ]
        }));
      });
    });

    await new Promise(resolve => mockServer.listen(0, '127.0.0.1', resolve));
    const mockPort = mockServer.address().port;
    const mockConfigPath = path.join(tempDir, 'openclaw.json');
    fs.writeFileSync(mockConfigPath, JSON.stringify({
      gateway: { port: mockPort, auth: { token: 'mock-token' } },
      agents: { list: [{ id: 'travel-companion', model: 'mock-model' }] }
    }), 'utf8');

    const transcriptText = 'RAW UNIQUE TRANSCRIPT SHOULD NEVER BE STORED. We reached Hawa Mahal at sunrise, used e-rickshaw lanes, and walked to Johri Bazaar.';
    const scriptPath = path.join(__dirname, '../scripts/vlog-knowledge-ingester.mjs');
    const { execFile } = await import('node:child_process');
    await new Promise((resolve, reject) => {
      execFile('node', [
        scriptPath,
        '--city', 'Jaipur',
        '--url', 'https://www.youtube.com/watch?v=abc123fixture',
        '--budget-level', 'low_budget',
        '--traveler-type', 'friends_group',
        '--trip-vibe', 'raw_local',
        '--creator-type', 'local_creator',
        '--risk-profile', 'safe_mainstream'
      ], {
        env: {
          ...process.env,
          OPENCLAW_CONFIG_PATH: mockConfigPath,
          TRAVEL_COMPANION_DB_PATH: dbPath,
          TRAVEL_COMPANION_TRANSCRIPT_TEXT: transcriptText,
          TRAVEL_COMPANION_TRANSCRIPT_TITLE: 'Jaipur old city local vlog'
        }
      }, (error) => {
        if (error) reject(error);
        else resolve();
      });
    });

    const cityData = JSON.parse(fs.readFileSync(path.join(tempDir, 'cities', 'jaipur.json'), 'utf8'));
    const serialized = JSON.stringify(cityData);
    assert.equal(cityData.city, 'jaipur');
    assert.equal(cityData.city_insights.local_tips[0].text || cityData.city_insights.local_tips[0], 'Carry cash for short e-rickshaw rides in the old city.');
    assert.doesNotMatch(JSON.stringify(cityData.city_insights), /source_url|video_id|transcript_retained|creator_type/);
    assert.equal(cityData.landmark_directory.hawa_mahal.crowd_avoidance_tip, 'Go near sunrise for cleaner photos.');
    assert.equal(serialized.includes('RAW UNIQUE TRANSCRIPT SHOULD NEVER BE STORED'), false);
    assert.equal(lastRequestBody.model, 'openclaw/travel-companion');
    assert.ok(lastRequestBody.messages[0].content.includes('"city_insights"'));
    assert.ok(lastRequestBody.messages[1].content.includes('RAW UNIQUE TRANSCRIPT SHOULD NEVER BE STORED'));

    mockServer.close();
  } finally {
    try { mockServer?.close(); } catch {}
    delete process.env.TRAVEL_COMPANION_DB_PATH;
    fs.rmSync(tempDir, { recursive: true, force: true });
  }
});

test('vlog-knowledge-ingester.mjs skips cleanly when public captions are unavailable', async () => {
  const tempDir = fs.mkdtempSync(fs.realpathSync(os.tmpdir()) + path.sep + 'travel-context-loader-vlog-skip-test-');
  const dbPath = path.join(tempDir, 'travel_companion_fixture.db');
  process.env.TRAVEL_COMPANION_DB_PATH = dbPath;

  try {
    fs.mkdirSync(path.join(tempDir, 'cities'), { recursive: true });
    const cityPath = path.join(tempDir, 'cities', 'jaipur.json');
    const originalCity = { city: 'jaipur', commute_guide: { methods: [] }, scams_warnings: [], landmark_directory: {}, dining_directory: {} };
    fs.writeFileSync(cityPath, JSON.stringify(originalCity, null, 2), 'utf8');

    const mockConfigPath = path.join(tempDir, 'openclaw.json');
    fs.writeFileSync(mockConfigPath, JSON.stringify({ gateway: { port: 9, auth: { token: 'mock-token' } }, agents: { list: [{ id: 'travel-companion' }] } }), 'utf8');

    const scriptPath = path.join(__dirname, '../scripts/vlog-knowledge-ingester.mjs');
    const { execFile } = await import('node:child_process');
    await new Promise((resolve, reject) => {
      execFile('node', [scriptPath, '--city', 'Jaipur', '--url', 'https://www.youtube.com/watch?v=abc123fixture'], {
        env: {
          ...process.env,
          OPENCLAW_CONFIG_PATH: mockConfigPath,
          TRAVEL_COMPANION_DB_PATH: dbPath,
          TRAVEL_COMPANION_TRANSCRIPT_UNAVAILABLE: '1'
        }
      }, (error) => {
        if (error) reject(error);
        else resolve();
      });
    });

    const cityAfter = JSON.parse(fs.readFileSync(cityPath, 'utf8'));
    assert.deepEqual(cityAfter, originalCity);
  } finally {
    delete process.env.TRAVEL_COMPANION_DB_PATH;
    fs.rmSync(tempDir, { recursive: true, force: true });
  }
});
test('vlog-knowledge-ingester.mjs uses Supadata transcript fallback when configured', async () => {
  const tempDir = fs.mkdtempSync(fs.realpathSync(os.tmpdir()) + path.sep + 'travel-context-loader-supadata-test-');
  const dbPath = path.join(tempDir, 'travel_companion_fixture.db');
  process.env.TRAVEL_COMPANION_DB_PATH = dbPath;

  try {
    fs.mkdirSync(path.join(tempDir, 'cities'), { recursive: true });
    const http = await import('node:http');
    let supadataAuthorized = false;
    const mockServer = http.createServer((req, res) => {
      let body = '';
      req.on('data', chunk => { body += chunk; });
      req.on('end', () => {
        if (req.url.startsWith('/transcript')) {
          supadataAuthorized = req.headers['x-api-key'] === 'fake-supadata-key';
          res.writeHead(200, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ content: [{ text: 'Supadata transcript says use the ferry and avoid late-night taxi overcharging.' }], title: 'Supadata Goa vlog', language: 'en' }));
          return;
        }
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({
          choices: [{ message: { content: JSON.stringify({
            has_updates: true,
            updated_city: {
              city: 'goa',
              commute_guide: { methods: [{ type: 'Ferry', description: 'Use ferry crossings when they fit the route.' }] },
              scams_warnings: [{ target_location: 'Taxi stands', scam_type: 'Late-night overcharging', description: 'Confirm fare before boarding.', reports_count: 1 }],
              landmark_directory: {},
              dining_directory: {},
              city_insights: { overview: [], landmarks: [], food: [], commute: [], scams_warnings: [], stay_areas: [], itinerary_patterns: [], budget_tips: [], season_weather: [], local_tips: [{ text: 'Use ferry crossings for a slower but scenic local route.', confidence: 0.76 }], audience_fit: { friends: [], couples: [], family: [], solo: [], mixed: [] }, trip_length_fit: { half_day: [], one_day: [], weekend_2_3_days: [], short_trip_4_7_days: [], under_1_month: [] } }
            }
          }) } }]
        }));
      });
    });
    await new Promise(resolve => mockServer.listen(0, '127.0.0.1', resolve));
    const mockPort = mockServer.address().port;
    const mockConfigPath = path.join(tempDir, 'openclaw.json');
    fs.writeFileSync(mockConfigPath, JSON.stringify({ gateway: { port: mockPort, auth: { token: 'mock-token' } }, agents: { list: [{ id: 'travel-companion' }] } }), 'utf8');

    const scriptPath = path.join(__dirname, '../scripts/vlog-knowledge-ingester.mjs');
    const { execFile } = await import('node:child_process');
    await new Promise((resolve, reject) => {
      execFile('node', [scriptPath, '--city', 'Goa', '--url', 'https://www.youtube.com/watch?v=supadata123', '--providers', 'supadata'], {
        env: {
          ...process.env,
          OPENCLAW_CONFIG_PATH: mockConfigPath,
          TRAVEL_COMPANION_DB_PATH: dbPath,
          SUPADATA_API_KEY: 'fake-supadata-key',
          SUPADATA_TRANSCRIPT_ENDPOINT: `http://127.0.0.1:${mockPort}/transcript`
        }
      }, (error) => error ? reject(error) : resolve());
    });

    const cityData = JSON.parse(fs.readFileSync(path.join(tempDir, 'cities', 'goa.json'), 'utf8'));
    assert.equal(supadataAuthorized, true);
    assert.equal(cityData.city_insights.local_tips[0].text || cityData.city_insights.local_tips[0], 'Use ferry crossings for a slower but scenic local route.');
    assert.doesNotMatch(JSON.stringify(cityData.city_insights), /provider|transcript_retained|source_url/);
    assert.equal(JSON.stringify(cityData).includes('Supadata transcript says'), false);
    const diagnosticLog = fs.readFileSync(path.join(tempDir, 'diagnostics', 'vlog-knowledge-ingester.log'), 'utf8');
    assert.equal(diagnosticLog.includes('fake-supadata-key'), false);
    mockServer.close();
  } finally {
    try { mockServer?.close(); } catch {}
    delete process.env.TRAVEL_COMPANION_DB_PATH;
    fs.rmSync(tempDir, { recursive: true, force: true });
  }
});

test('vlog-knowledge-ingester.mjs uses Gemini structured fallback when transcript providers fail', async () => {
  const tempDir = fs.mkdtempSync(fs.realpathSync(os.tmpdir()) + path.sep + 'travel-context-loader-gemini-test-');
  const dbPath = path.join(tempDir, 'travel_companion_fixture.db');
  process.env.TRAVEL_COMPANION_DB_PATH = dbPath;

  try {
    fs.mkdirSync(path.join(tempDir, 'cities'), { recursive: true });
    const scriptPath = path.join(__dirname, '../scripts/vlog-knowledge-ingester.mjs');
    const geminiResponse = JSON.stringify({
      has_updates: true,
      updated_city: {
        city: 'varanasi',
        commute_guide: { methods: [] },
        scams_warnings: [],
        landmark_directory: {},
        dining_directory: {},
        city_insights: {
          overview: [],
          landmarks: [{ name: 'Dashashwamedh Ghat', category: 'ghat', confidence: 0.88 }],
          food: [],
          commute: [],
          scams_warnings: [],
          stay_areas: [],
          itinerary_patterns: [{ text: 'Do ghats before sunrise, temple after breakfast.', confidence: 0.81 }],
          budget_tips: [],
          season_weather: [],
          local_tips: [],
          audience_fit: { friends: [], couples: [], family: [], solo: [], mixed: [] },
          trip_length_fit: { half_day: [], one_day: [], weekend_2_3_days: [], short_trip_4_7_days: [], under_1_month: [] }
        }
      }
    });
    const { execFile } = await import('node:child_process');
    await new Promise((resolve, reject) => {
      execFile('node', [scriptPath, '--city', 'Varanasi', '--url', 'https://www.youtube.com/watch?v=gemini12345', '--providers', 'gemini'], {
        env: {
          ...process.env,
          TRAVEL_COMPANION_DB_PATH: dbPath,
          TRAVEL_COMPANION_GEMINI_RESPONSE_JSON: geminiResponse
        }
      }, (error) => error ? reject(error) : resolve());
    });

    const cityData = JSON.parse(fs.readFileSync(path.join(tempDir, 'cities', 'varanasi.json'), 'utf8'));
    assert.equal(cityData.city_insights.itinerary_patterns[0].text || cityData.city_insights.itinerary_patterns[0], 'Do ghats before sunrise, temple after breakfast.');
    assert.doesNotMatch(JSON.stringify(cityData.city_insights), /provider|video_id|source_url/);
  } finally {
    delete process.env.TRAVEL_COMPANION_DB_PATH;
    fs.rmSync(tempDir, { recursive: true, force: true });
  }
});

test('vlog-batch-ingest.mjs processes a curated manifest and continues with sanitized reporting', async () => {
  const tempDir = fs.mkdtempSync(fs.realpathSync(os.tmpdir()) + path.sep + 'travel-context-loader-vlog-batch-test-');
  const dbPath = path.join(tempDir, 'travel_companion_fixture.db');
  process.env.TRAVEL_COMPANION_DB_PATH = dbPath;

  try {
    fs.mkdirSync(path.join(tempDir, 'cities'), { recursive: true });
    const manifestPath = path.join(tempDir, 'manifest.json');
    fs.writeFileSync(manifestPath, JSON.stringify({ sources: [{ city: 'Jaipur', url: 'https://www.youtube.com/watch?v=batch12345', budget_level: 'low_budget', traveler_type: 'solo', priority: 1 }] }), 'utf8');

    const http = await import('node:http');
    const mockServer = http.createServer((req, res) => {
      req.on('data', () => {});
      req.on('end', () => {
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ choices: [{ message: { content: JSON.stringify({ has_updates: true, updated_city: { city: 'jaipur', commute_guide: { methods: [] }, scams_warnings: [], landmark_directory: {}, dining_directory: {}, city_insights: { overview: [], landmarks: [], food: [], commute: [], scams_warnings: [], stay_areas: [], itinerary_patterns: [], budget_tips: [], season_weather: [], local_tips: [{ text: 'Batch fixture local tip.', confidence: 0.7 }], audience_fit: { friends: [], couples: [], family: [], solo: [], mixed: [] }, trip_length_fit: { half_day: [], one_day: [], weekend_2_3_days: [], short_trip_4_7_days: [], under_1_month: [] } } } }) } }] }));
      });
    });
    await new Promise(resolve => mockServer.listen(0, '127.0.0.1', resolve));
    const mockPort = mockServer.address().port;
    const mockConfigPath = path.join(tempDir, 'openclaw.json');
    fs.writeFileSync(mockConfigPath, JSON.stringify({ gateway: { port: mockPort, auth: { token: 'mock-token' } }, agents: { list: [{ id: 'travel-companion' }] } }), 'utf8');

    const scriptPath = path.join(__dirname, '../scripts/vlog-batch-ingest.mjs');
    const { execFile } = await import('node:child_process');
    let stdout = '';
    await new Promise((resolve, reject) => {
      execFile('node', [scriptPath, '--manifest', manifestPath, '--limit', '1', '--providers', 'python'], {
        env: {
          ...process.env,
          OPENCLAW_CONFIG_PATH: mockConfigPath,
          TRAVEL_COMPANION_DB_PATH: dbPath,
          TRAVEL_COMPANION_PYTHON_TRANSCRIPT_TEXT: 'Batch transcript fixture.'
        }
      }, (error, out) => {
        stdout = out;
        error ? reject(error) : resolve();
      });
    });

    const summary = JSON.parse(stdout);
    assert.equal(summary.total, 1);
    assert.equal(summary.succeeded, 1);
    assert.equal(summary.failed, 0);
    const logText = fs.readFileSync(path.join(tempDir, 'diagnostics', 'vlog-batch-ingest.log'), 'utf8');
    assert.equal(logText.includes('Batch transcript fixture'), false);
    mockServer.close();
  } finally {
    try { mockServer?.close(); } catch {}
    delete process.env.TRAVEL_COMPANION_DB_PATH;
    fs.rmSync(tempDir, { recursive: true, force: true });
  }
});

test('vlog-discover-ingest.mjs ranks discovered videos and dry-runs without city mutation', async () => {
  const tempDir = fs.mkdtempSync(fs.realpathSync(os.tmpdir()) + path.sep + 'travel-context-loader-vlog-discovery-dry-test-');
  const dbPath = path.join(tempDir, 'travel_companion_fixture.db');
  const fixture = [
    { id: 'goodA12345', webpage_url: 'https://www.youtube.com/watch?v=goodA12345', title: 'Jaipur old city food itinerary travel vlog', channel: 'Local Jaipur', duration: 1200, view_count: 250000, upload_date: '20260601', description: 'Old city food, Hawa Mahal, Johri Bazaar and e-rickshaw travel guide.' },
    { id: 'goodA12345', webpage_url: 'https://www.youtube.com/watch?v=goodA12345', title: 'Duplicate Jaipur vlog', channel: 'Dup', duration: 900, view_count: 10, upload_date: '20260602' },
    { id: 'short12345', webpage_url: 'https://www.youtube.com/shorts/short12345', title: 'Jaipur shorts food', channel: 'Shorts', duration: 45, view_count: 1000000, upload_date: '20260603' },
    { id: 'luxury9999', webpage_url: 'https://www.youtube.com/watch?v=luxury9999', title: 'Jaipur luxury palace travel vlog', channel: 'Luxury Trips', duration: 1800, view_count: 2000000, upload_date: '20240101', description: 'Premium palace stay and city tour.' }
  ].map(item => JSON.stringify(item)).join('\n');

  try {
    fs.mkdirSync(path.join(tempDir, 'cities'), { recursive: true });
    const scriptPath = path.join(__dirname, '../scripts/vlog-discover-ingest.mjs');
    const { execFile } = await import('node:child_process');
    let stdout = '';
    await new Promise((resolve, reject) => {
      execFile('node', [scriptPath, '--city', 'Jaipur', '--query', 'old city food itinerary', '--max-candidates', '4', '--take', '2', '--providers', 'python', '--dry-run'], {
        env: {
          ...process.env,
          TRAVEL_COMPANION_DB_PATH: dbPath,
          TRAVEL_COMPANION_YTDLP_JSONL: fixture,
          TRAVEL_COMPANION_PYTHON_TRANSCRIPT_TEXT: 'Discovery dry-run transcript fixture.'
        }
      }, (error, out) => {
        stdout = out;
        error ? reject(error) : resolve();
      });
    });

    const summary = JSON.parse(stdout);
    assert.equal(summary.discovered, 4);
    assert.equal(summary.candidates, 2);
    assert.equal(summary.rejected, 2);
    assert.equal(summary.transcript_positive, 2);
    assert.equal(summary.selected, 2);
    assert.equal(summary.ingested, 0);
    assert.equal(summary.top_sources[0].video_id, 'goodA12345');
    assert.ok(summary.rejected_reasons.some(item => item.reason === 'duplicate_video'));
    assert.ok(summary.rejected_reasons.some(item => item.reason === 'shorts_video'));
    assert.equal(fs.existsSync(path.join(tempDir, 'cities', 'jaipur.json')), false);
  } finally {
    fs.rmSync(tempDir, { recursive: true, force: true });
  }
});

test('vlog-discover-ingest.mjs stores discovery metadata through structured ingestion', async () => {
  const tempDir = fs.mkdtempSync(fs.realpathSync(os.tmpdir()) + path.sep + 'travel-context-loader-vlog-discovery-ingest-test-');
  const dbPath = path.join(tempDir, 'travel_companion_fixture.db');
  const fixture = [
    { id: 'goodA12345', webpage_url: 'https://www.youtube.com/watch?v=goodA12345', title: 'Jaipur old city food itinerary travel vlog', channel: 'Local Jaipur', duration: 1200, view_count: 250000, upload_date: '20260601', description: 'Old city food, Hawa Mahal, Johri Bazaar and e-rickshaw travel guide.' },
    { id: 'luxury9999', webpage_url: 'https://www.youtube.com/watch?v=luxury9999', title: 'Jaipur luxury palace travel vlog', channel: 'Luxury Trips', duration: 1800, view_count: 2000000, upload_date: '20240101', description: 'Premium palace stay and city tour.' }
  ].map(item => JSON.stringify(item)).join('\n');

  try {
    fs.mkdirSync(path.join(tempDir, 'cities'), { recursive: true });
    const http = await import('node:http');
    const mockServer = http.createServer((req, res) => {
      req.on('data', () => {});
      req.on('end', () => {
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ choices: [{ message: { content: JSON.stringify({ has_updates: true, updated_city: { city: 'jaipur', commute_guide: { methods: [] }, scams_warnings: [], landmark_directory: {}, dining_directory: {}, city_insights: { overview: [], landmarks: [], food: [], commute: [], scams_warnings: [], stay_areas: [], itinerary_patterns: [{ text: 'Start Jaipur old city early, then use e-rickshaws between food stops.', confidence: 0.84 }], budget_tips: [], season_weather: [], local_tips: [], audience_fit: { friends: [], couples: [], family: [], solo: [], mixed: [] }, trip_length_fit: { half_day: [], one_day: [], weekend_2_3_days: [], short_trip_4_7_days: [], under_1_month: [] } } } }) } }] }));
      });
    });
    await new Promise(resolve => mockServer.listen(0, '127.0.0.1', resolve));
    const mockPort = mockServer.address().port;
    const mockConfigPath = path.join(tempDir, 'openclaw.json');
    fs.writeFileSync(mockConfigPath, JSON.stringify({ gateway: { port: mockPort, auth: { token: 'mock-token' } }, agents: { list: [{ id: 'travel-companion' }] } }), 'utf8');

    const scriptPath = path.join(__dirname, '../scripts/vlog-discover-ingest.mjs');
    const { execFile } = await import('node:child_process');
    let stdout = '';
    await new Promise((resolve, reject) => {
      execFile('node', [scriptPath, '--city', 'Jaipur', '--query', 'old city food itinerary', '--max-candidates', '2', '--take', '1', '--providers', 'python'], {
        env: {
          ...process.env,
          OPENCLAW_CONFIG_PATH: mockConfigPath,
          TRAVEL_COMPANION_DB_PATH: dbPath,
          TRAVEL_COMPANION_YTDLP_JSONL: fixture,
          TRAVEL_COMPANION_PYTHON_TRANSCRIPT_TEXT: 'Discovery ingest transcript fixture.'
        }
      }, (error, out) => {
        stdout = out;
        error ? reject(error) : resolve();
      });
    });

    const summary = JSON.parse(stdout);
    assert.equal(summary.ingested, 1);
    assert.equal(summary.failed, 0);
    assert.equal(summary.top_sources[0].video_id, 'goodA12345');
    const cityData = JSON.parse(fs.readFileSync(path.join(tempDir, 'cities', 'jaipur.json'), 'utf8'));
    assert.equal(cityData.city_insights.itinerary_patterns[0].text || cityData.city_insights.itinerary_patterns[0], 'Start Jaipur old city early, then use e-rickshaws between food stops.');
    assert.doesNotMatch(JSON.stringify(cityData.city_insights), /goodA12345|Local Jaipur|discovery_query|discovery_score|quality_score|video_id/);
    assert.equal(JSON.stringify(cityData).includes('Discovery ingest transcript fixture'), false);
    const logText = fs.readFileSync(path.join(tempDir, 'diagnostics', 'vlog-discover-ingest.log'), 'utf8');
    assert.equal(logText.includes('Discovery ingest transcript fixture'), false);
    mockServer.close();
  } finally {
    fs.rmSync(tempDir, { recursive: true, force: true });
  }
});

test('background memory child failures capture exit code and stderr preview', async () => {
  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'travel-context-loader-child-failure-test-'));
  const dbPath = path.join(tempDir, 'travel_companion_fixture.db');
  const previousDbPath = process.env.TRAVEL_COMPANION_DB_PATH;
  const previousForceChild = process.env.TRAVEL_COMPANION_FORCE_MEMORY_CHILD;
  const previousOpenClawConfig = process.env.OPENCLAW_CONFIG_PATH;

  try {
    process.env.TRAVEL_COMPANION_DB_PATH = dbPath;
    process.env.TRAVEL_COMPANION_FORCE_MEMORY_CHILD = '1';
    process.env.OPENCLAW_CONFIG_PATH = path.join(tempDir, 'missing-openclaw.json');
    seedDatabase(dbPath);

    const tempPluginPath = buildMockedPluginModule(tempDir);
    const { default: plugin } = await import(pathToFileURL(tempPluginPath).href);
    const hooks = {};
    plugin.register({
      registerTool: () => {},
      on: (eventName, handler) => { hooks[eventName] = handler; }
    });

    await hooks.message_received(
      { senderId: 'user_1', threadId: 'telegram:test-chat', content: 'remember I prefer trains' },
      { conversationId: 'telegram:test-chat', senderId: 'user_1' }
    );
    await hooks.message_sent(
      { to: 'telegram:test-chat', content: 'Noted for travel planning.', success: true },
      { conversationId: 'telegram:test-chat', senderId: 'user_1' }
    );

    const diagnostics = JSON.parse(fs.readFileSync(path.join(tempDir, 'diagnostics', 'recent_requests.json'), 'utf8'));
    const updates = diagnostics.requests.flatMap((trace) => trace.background_memory_updates || []);
    const failed = updates.find((update) => update.status === 'failed');
    assert.ok(failed, 'failed background memory update must be recorded');
    assert.equal(failed.exit_code, 1);
    assert.match(failed.stderr_preview || '', /Config file not found|CLI run failed/);
  } finally {
    if (previousDbPath === undefined) delete process.env.TRAVEL_COMPANION_DB_PATH;
    else process.env.TRAVEL_COMPANION_DB_PATH = previousDbPath;
    if (previousForceChild === undefined) delete process.env.TRAVEL_COMPANION_FORCE_MEMORY_CHILD;
    else process.env.TRAVEL_COMPANION_FORCE_MEMORY_CHILD = previousForceChild;
    if (previousOpenClawConfig === undefined) delete process.env.OPENCLAW_CONFIG_PATH;
    else process.env.OPENCLAW_CONFIG_PATH = previousOpenClawConfig;
    fs.rmSync(tempDir, { recursive: true, force: true });
  }
});

test('travel context loader source avoids mojibake in user-facing strings', () => {
  const source = fs.readFileSync(path.join(__dirname, '../plugins/travel-context-loader/index.js'), 'utf8');
  assert.doesNotMatch(source, /[\u00c2\u00c3]|\u00e2[\u0080-\u00bf]{1,3}/u);
  assert.match(source, /\\u00b7/);
});

test('travel context loader send_place_image fetches, caches, and sends images', async () => {
  const tempDir = fs.mkdtempSync(fs.realpathSync(os.tmpdir()) + path.sep + 'travel-context-loader-image-test-');
  const dbPath = path.join(tempDir, 'travel_companion_fixture.db');
  const previousDbPath = process.env.TRAVEL_COMPANION_DB_PATH;
  const previousTelegramBotToken = process.env.TELEGRAM_BOT_TOKEN;
  const previousFetch = globalThis.fetch;

  try {
    process.env.TRAVEL_COMPANION_DB_PATH = dbPath;
    process.env.TELEGRAM_BOT_TOKEN = 'mock-bot-token';
    seedDatabase(dbPath);

    const tempPluginPath = buildMockedPluginModule(tempDir);
    const { default: plugin } = await import(pathToFileURL(tempPluginPath).href);
    const sendPlaceImageTool = plugin.tools((opts) => opts).find((t) => t.name === 'send_place_image');
    assert.ok(sendPlaceImageTool);

    // Track mock requests
    const fetchRequests = [];
    globalThis.fetch = async (url, options) => {
      fetchRequests.push({ url, options });
      
      // Mock Wikimedia Commons Search
      if (url.includes('commons.wikimedia.org')) {
        return {
          ok: true,
          json: async () => ({
            query: {
              pages: {
                '12345': {
                  pageid: 12345,
                  title: 'File:Amber Fort Jaipur.jpg',
                  imageinfo: [
                    {
                      url: 'https://upload.wikimedia.org/wikipedia/commons/a/af/Amber_Fort_Jaipur.jpg',
                      thumburl: 'https://upload.wikimedia.org/wikipedia/commons/thumb/a/af/Amber_Fort_Jaipur.jpg/1280px-Amber_Fort_Jaipur.jpg',
                      thumbwidth: 1280,
                      thumbheight: 960,
                      width: 3200,
                      height: 2400,
                      mime: 'image/jpeg',
                      extmetadata: {
                        Artist: { value: '<b>John Doe</b>' },
                        LicenseShortName: { value: 'CC BY-SA 4.0' }
                      }
                    }
                  ]
                }
              }
            }
          })
        };
      }

      // Mock Telegram sendPhoto
      if (url.includes('api.telegram.org')) {
        return {
          ok: true,
          json: async () => ({
            ok: true,
            result: { message_id: 999 }
          })
        };
      }

      return { ok: false, status: 404 };
    };

    // 1. Success case: first request (cache miss)
    const result1 = parseToolResult(await sendPlaceImageTool.execute({
      chat_id: 'telegram:test-chat',
      sender_id: 'user_1',
      place_name: 'Amber Fort',
      city: 'Jaipur'
    }));

    assert.equal(result1.sent, true);
    assert.equal(result1.image_url, 'https://upload.wikimedia.org/wikipedia/commons/thumb/a/af/Amber_Fort_Jaipur.jpg/1280px-Amber_Fort_Jaipur.jpg');
    assert.equal(result1.caption, 'Amber Fort, Jaipur · via Wikimedia Commons');
    assert.equal(result1.telegram_message_id, 999);

    // Verify cache file exists
    const cacheFile = path.join(tempDir, 'image_cache', 'amber-fort-jaipur.json');
    assert.ok(fs.existsSync(cacheFile));
    const cachedData = JSON.parse(fs.readFileSync(cacheFile, 'utf8'));
    assert.equal(cachedData.url, result1.image_url);
    assert.equal(cachedData.attribution, 'John Doe (CC BY-SA 4.0) via Wikimedia Commons');

    // Clear requests and call again to verify Cache Hit
    fetchRequests.length = 0;
    const result2 = parseToolResult(await sendPlaceImageTool.execute({
      chat_id: 'telegram:test-chat',
      sender_id: 'user_1',
      place_name: 'Amber Fort',
      city: 'Jaipur'
    }));

    assert.equal(result2.sent, true);
    assert.equal(result2.image_url, result1.image_url);
    // Wikimedia should not be called (cache hit)
    const wikimediaCalls = fetchRequests.filter(req => req.url.includes('commons.wikimedia.org'));
    assert.equal(wikimediaCalls.length, 0);
    // Telegram sendPhoto should still be called
    const telegramCalls = fetchRequests.filter(req => req.url.includes('api.telegram.org'));
    assert.equal(telegramCalls.length, 1);

    // 2. Map/Diagram filtering case
    globalThis.fetch = async (url, options) => {
      if (url.includes('commons.wikimedia.org')) {
        return {
          ok: true,
          json: async () => ({
            query: {
              pages: {
                '54321': {
                  pageid: 54321,
                  title: 'File:Amber Fort Tourist Map.png',
                  imageinfo: [
                    {
                      url: 'https://upload.wikimedia.org/wikipedia/commons/b/b1/Amber_Fort_Tourist_Map.png',
                      width: 1000,
                      height: 1000,
                      mime: 'image/png',
                      extmetadata: {}
                    }
                  ]
                }
              }
            }
          })
        };
      }
      return { ok: false, status: 404 };
    };

    const resultFilter = parseToolResult(await sendPlaceImageTool.execute({
      chat_id: 'telegram:test-chat',
      sender_id: 'user_1',
      place_name: 'Amber Fort Map',
      city: 'Jaipur'
    }));
    assert.equal(resultFilter.sent, false);
    assert.equal(resultFilter.reason, 'no_image_found');

    // 3. Unregistered group throws
    await assert.rejects(
      async () => {
        await sendPlaceImageTool.execute({
          chat_id: 'telegram:unregistered-chat',
          sender_id: 'user_1',
          place_name: 'Hawa Mahal'
        });
      },
      /Cannot send photo because this chat is not registered/
    );

  } finally {
    process.env.TRAVEL_COMPANION_DB_PATH = previousDbPath;
    process.env.TELEGRAM_BOT_TOKEN = previousTelegramBotToken;
    globalThis.fetch = previousFetch;
    fs.rmSync(tempDir, { recursive: true, force: true });
  }
});
