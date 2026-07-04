import fs from 'node:fs/promises';
import path from 'node:path';

async function readText(filePath) {
  return fs.readFile(filePath, 'utf8');
}

async function exists(filePath) {
  try {
    await fs.access(filePath);
    return true;
  } catch {
    return false;
  }
}

async function readJson(filePath) {
  return JSON.parse(await readText(filePath));
}

function findMissing(required, haystack) {
  return required.filter((value) => !haystack.includes(value));
}

function checkNoMatches(name, pattern, files) {
  const matches = [];
  for (const [file, text] of Object.entries(files)) {
    if (pattern.test(text)) matches.push(file);
  }
  return { name, missing: matches.map((file) => `unexpected match in ${file}`) };
}

const COMMAND_SUBSKILLS = [
  'travel-companion-setup',
  'travel-companion-itinerary',
  'travel-companion-expenses',
  'travel-companion-backup',
  'travel-companion-engagement',
  'travel-companion-guides',
  'travel-companion-reminders',
  'travel-companion-mcp',
  'travel-companion-intelligence',
  'travel-companion-food-analyst',
  'travel-companion-hotel-analyst',
  'travel-companion-live-signals',
  'weather'
];

export async function validateTravelArchitecture(rootDir) {
  const paths = {
    architecture: path.join(rootDir, 'docs', 'developer', 'ARCHITECTURE.md'),
    skills: path.join(rootDir, 'SKILLS.md'),
    tools: path.join(rootDir, 'TOOLS.md'),
    agents: path.join(rootDir, 'AGENTS.md'),
    soul: path.join(rootDir, 'SOUL.md'),
    coreSkill: path.join(rootDir, 'skills', 'travel-companion-core', 'SKILL.md'),
    mcpSkill: path.join(rootDir, 'sub-skills', 'travel-companion-mcp', 'SKILL.md'),
    loader: path.join(rootDir, 'plugins', 'travel-context-loader', 'index.js'),
    coreReferences: path.join(rootDir, 'skills', 'travel-companion-core', 'references'),
    configReadme: path.join(rootDir, 'config', 'README.md'),
    retrievalConfig: path.join(rootDir, 'config', 'retrieval.json'),
    sourceDomainsConfig: path.join(rootDir, 'config', 'source-domains.json'),
    citySourceOverridesConfig: path.join(rootDir, 'config', 'city-source-overrides.json'),
    openclaw: path.join(rootDir, 'openclaw.example.json'),
  };

  const [architecture, skills, tools, agents, soul, coreSkill, mcpSkill, loader, configReadme, retrievalConfig, sourceDomainsConfig, citySourceOverridesConfig, openclaw] = await Promise.all([
    readText(paths.architecture),
    readText(paths.skills),
    readText(paths.tools),
    readText(paths.agents),
    readText(paths.soul),
    readText(paths.coreSkill),
    readText(paths.mcpSkill),
    readText(paths.loader),
    readText(paths.configReadme),
    readJson(paths.retrievalConfig),
    readJson(paths.sourceDomainsConfig),
    readJson(paths.citySourceOverridesConfig),
    readText(paths.openclaw),
  ]);

  const currentDocs = {
    'docs/developer/ARCHITECTURE.md': architecture,
    'SKILLS.md': skills,
    'TOOLS.md': tools,
    'AGENTS.md': agents,
    'SOUL.md': soul,
    'skills/travel-companion-core/SKILL.md': coreSkill,
  };

  const intelligenceSkill = await readText(path.join(rootDir, 'sub-skills', 'travel-companion-intelligence', 'SKILL.md'));

  const referenceFiles = ['routing-and-activation.md', 'data-access-and-memory.md', 'runtime-gateways-and-diagnostics.md', 'voice-response-and-persona.md', 'legacy-core-full.md'];
  const referenceMissing = [];
  const referenceTexts = {};
  for (const file of referenceFiles) {
    const filePath = path.join(paths.coreReferences, file);
    if (!(await exists(filePath))) {
      referenceMissing.push(`skills/travel-companion-core/references/${file}`);
    } else {
      referenceTexts[file] = await readText(filePath);
    }
  }

  const subSkillMissing = [];
  for (const name of COMMAND_SUBSKILLS) {
    const filePath = path.join(rootDir, 'sub-skills', name, 'SKILL.md');
    if (!(await exists(filePath))) {
      subSkillMissing.push(`sub-skills/${name}/SKILL.md`);
    }
  }

  const subSkillTexts = {};
  for (const name of COMMAND_SUBSKILLS) {
    const filePath = path.join(rootDir, 'sub-skills', name, 'SKILL.md');
    if (await exists(filePath)) {
      subSkillTexts[`sub-skills/${name}/SKILL.md`] = await readText(filePath);
    }
  }

  const staleLazySkillPath = /(?<!sub-)skills[\\/]travel-companion-(?:setup|itinerary|expenses|backup|engagement|guides|mcp|intelligence|food-analyst|hotel-analyst|live-signals)[\\/]SKILL\.md|(?<!sub-)skills[\\/]weather[\\/]SKILL\.md/i;
  const privateFileMutation = /data[\\/](?:groups|users)[\\/]|data[\\/]scheduler[\\/]routine_registry\.json/i;

  const results = [
    {
      name: 'architecture layers',
      missing: findMissing(['automatic compact chat brief', 'Travel MCP', 'specialist services', 'travel-context-loader'], architecture),
    },
    {
      name: 'skill index layout',
      missing: findMissing(['Always-Loaded Skill', 'Lazy-Loaded Command Sub-Skills', 'sub-skills/travel-companion-setup/SKILL.md'], skills),
    },
    {
      name: 'core orchestrator contract',
      missing: findMissing(['Travel Companion Orchestration Skill', 'group-aware travel agent', 'chat brief', 'scope: "summary"', 'sub-skills/travel-companion-mcp/SKILL.md'], coreSkill),
    },
    {
      name: 'mcp router',
      missing: findMissing(['Travel MCP Routing Skill', 'Service Map', 'Normalized Output Contract'], mcpSkill),
    },
    {
      name: 'automatic chat brief runtime',
      missing: findMissing(['buildChatBrief', 'auto_chat_brief', 'chat_brief', 'deeper_context_policy'], loader),
    },
    {
      name: 'core reference files exist',
      missing: referenceMissing,
    },
    {
      name: 'restored core detail preserved in references',
      missing: [
        ...findMissing(['Memory Storage & Extraction Rules', 'Dynamic Self-Evolution', 'Negative Preferences'], referenceTexts['data-access-and-memory.md'] || ''),
        ...findMissing(['Silent Background Preference Tracking', 'Travel DNA & Compatibility Operations'], referenceTexts['runtime-gateways-and-diagnostics.md'] || ''),
        ...findMissing(['Natural Telegram Voice', 'Response Formatting Constraints'], referenceTexts['voice-response-and-persona.md'] || ''),
        ...findMissing(['When to Activate & Intent Routing', 'Sub-Skill Lazy Loading Rule'], referenceTexts['routing-and-activation.md'] || '')
      ],
    },
    {
      name: 'persona anchors preserved in always-loaded context',
      missing: [
        ...findMissing(['User-Intent Persona Anchors', 'Group-agent first', 'Friendly curiosity'], soul),
        ...findMissing(['Persona Must Stay Active', 'Ask at most one natural follow-up question', 'existing matching sub-skill first'], coreSkill),
      ],
    },
    {
      name: 'semantic indexes and labels present',
      missing: [
        ...findMissing(['Section Index', 'Hard Refusal Scope'], agents),
        ...findMissing(['Section Index', 'User-Intent Persona Anchors'], soul),
        ...findMissing(['Section Index', 'Restored Core Detail Audit Map'], coreSkill),
        ...findMissing(['Section Index', 'Lifecycle Persona, Onboarding, And Trip-End Learning Rules'], subSkillTexts['sub-skills/travel-companion-setup/SKILL.md'] || ''),
        ...findMissing(['Section Index', 'Compatibility, Vetoes, And Better Recommendation Rules'], subSkillTexts['sub-skills/travel-companion-guides/SKILL.md'] || ''),
        ...findMissing(['Section Index', 'Profile Fit, Regret, And Travel DNA Ranking Rules'], subSkillTexts['sub-skills/travel-companion-intelligence/SKILL.md'] || ''),
      ],
    },
    {
      name: 'restored behavior routed to category-owner sub-skills',
      missing: [
        ...findMissing(['Games, Travel DNA, Polls, And Group Memory Rules', '/my-dna', '/group-dna'], subSkillTexts['sub-skills/travel-companion-engagement/SKILL.md'] || ''),
        ...findMissing(['Compatibility, Vetoes, And Better Recommendation Rules', 'Hard vetoes first', 'Better Suggestion Rule'], subSkillTexts['sub-skills/travel-companion-guides/SKILL.md'] || ''),
        ...findMissing(['Profile Fit, Regret, And Travel DNA Ranking Rules', 'consensus regret', 'boost profile fit'], subSkillTexts['sub-skills/travel-companion-intelligence/SKILL.md'] || ''),
        ...findMissing(['Lifecycle Persona, Onboarding, And Trip-End Learning Rules', 'Trip Regrets', 'Group Lore'], subSkillTexts['sub-skills/travel-companion-setup/SKILL.md'] || ''),
        ...findMissing(['Plan B Proactivity, Restraint, And Learning Rules', 'Respect restraint', 'dismissal reason'], subSkillTexts['sub-skills/travel-companion-backup/SKILL.md'] || ''),
      ],
    },
    {
      name: 'active config files documented',
      missing: findMissing(['retrieval.json', 'source-domains.json', 'city-source-overrides.json', 'config.json', 'Pending Review'], configReadme),
    },
    {
      name: 'active retrieval config shape',
      missing: [
        ...(!retrievalConfig.source_trust_weights ? ['retrieval.json source_trust_weights'] : []),
        ...(!retrievalConfig.freshness_decay_windows ? ['retrieval.json freshness_decay_windows'] : []),
        ...(!retrievalConfig.limits ? ['retrieval.json limits'] : []),
        ...(!sourceDomainsConfig.categories ? ['source-domains.json categories'] : []),
        ...(!Array.isArray(sourceDomainsConfig.top_10_priority) ? ['source-domains.json top_10_priority'] : []),
        ...Object.entries(citySourceOverridesConfig).flatMap(([city, value]) => [
          ...(!Array.isArray(value.primary) ? [`city-source-overrides.json ${city}.primary`] : []),
          ...(typeof value.scam_check_query !== 'string' ? [`city-source-overrides.json ${city}.scam_check_query`] : []),
        ]),
      ],
    },
    {
      name: 'intelligence skill config routing',
      missing: findMissing(['config/retrieval.json', 'config/source-domains.json', 'config/city-source-overrides.json', 'No Restrictive Filtering', 'City-Specific Seed Hints'], intelligenceSkill),
    },
    {
      name: 'openclaw registration',
      missing: findMissing(['travel-companion-core'], openclaw),
    },
    {
      name: 'sub-skill files exist',
      missing: subSkillMissing,
    },
    checkNoMatches('no stale lazy skill paths in current docs', staleLazySkillPath, currentDocs),
    checkNoMatches('no private data file mutation instructions in sub-skills', privateFileMutation, subSkillTexts),
    {
      name: 'core prompt size',
      missing: coreSkill.length <= 14000 ? [] : [`core skill is ${coreSkill.length} chars; keep under 14000`],
    },
  ];

  return {
    ok: results.every((item) => item.missing.length === 0),
    results,
  };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const rootDir = process.argv[2];

  if (!rootDir) {
    console.error('Usage: node scripts/validate-travel-architecture.mjs <project-root>');
    process.exit(1);
  }

  const report = await validateTravelArchitecture(rootDir);

  if (!report.ok) {
    console.error(JSON.stringify(report, null, 2));
    process.exit(1);
  }

  console.log(JSON.stringify(report, null, 2));
}
