import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const DATA_DIR = path.resolve(__dirname, '../data');
const GROUPS_DIR = path.join(DATA_DIR, 'groups');
const BACKUPS_DIR = path.join(GROUPS_DIR, '_backups_v2');

const TRAVEL_DNA_ARCHETYPES = [
  "explorer",
  "food_hunter",
  "budget_ninja",
  "luxury_seeker",
  "adventure_junkie",
  "culture_enthusiast",
  "nightlife_explorer"
];

function isPlainObject(value) {
  return !!value && typeof value === 'object' && !Array.isArray(value);
}

function slugify(value) {
  return String(value || '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 40) || 'value';
}

async function migrate() {
  const dryRun = process.argv.includes('--dry-run');
  console.log(`Starting migration... Dry run = ${dryRun}`);

  if (!fs.existsSync(GROUPS_DIR)) {
    console.error(`Groups directory not found: ${GROUPS_DIR}`);
    process.exit(1);
  }

  if (!dryRun) {
    fs.mkdirSync(BACKUPS_DIR, { recursive: true });
  }

  const files = fs.readdirSync(GROUPS_DIR).filter(f => f.endsWith('.json'));
  console.log(`Found ${files.length} JSON files in ${GROUPS_DIR}`);

  for (const file of files) {
    const filePath = path.join(GROUPS_DIR, file);
    
    // Skip backup directory if it somehow gets listed (shouldn't, since we filter endsWith('.json'))
    const stat = fs.statSync(filePath);
    if (stat.isDirectory()) continue;

    console.log(`\nProcessing file: ${file}`);
    const originalContent = fs.readFileSync(filePath, 'utf8');
    let data;
    try {
      data = JSON.parse(originalContent);
    } catch (err) {
      console.error(`Failed to parse JSON in ${file}:`, err);
      continue;
    }

    // 1. Back up original file
    if (!dryRun) {
      const backupPath = path.join(BACKUPS_DIR, file);
      fs.writeFileSync(backupPath, originalContent, 'utf8');
      console.log(`  Backed up to ${backupPath}`);
    }

    // Initialize/Normalize root structures
    data.schema_version = 3;
    data.updated_at = new Date().toISOString();
    
    const numericPart = String(data.group_id || file.replace('.json', '')).replace(/^telegram:/, '').replace(/^telegram_/, '');
    data.type = numericPart.startsWith('-') ? 'group' : 'dm';
    console.log(`  Type: ${data.type}`);

    data.profile_variables = data.profile_variables || {};
    data.taste_profile = data.taste_profile || {};

    // Remove legacy v1 fields from taste_profile
    const legacyTasteFields = ['budget_preference', 'pacing', 'interests', 'historical_fatigue_threshold'];
    for (const field of legacyTasteFields) {
      if (data.taste_profile[field] !== undefined) {
        console.log(`  Removed legacy taste_profile field: ${field}`);
        delete data.taste_profile[field];
      }
    }

    // Remove legacy v1 fields from profile_variables
    const legacyProfileFields = ['visit_history', 'pacing_tolerance', 'lifestyle_interest_weights', 'seasonal_awareness'];
    for (const field of legacyProfileFields) {
      if (data.profile_variables[field] !== undefined) {
        console.log(`  Removed legacy profile_variables field: ${field}`);
        delete data.profile_variables[field];
      }
    }

    // Initialize group_constraints and travel_preferences
    data.profile_variables.group_constraints = Array.isArray(data.profile_variables.group_constraints) 
      ? data.profile_variables.group_constraints 
      : [];
    data.profile_variables.travel_preferences = isPlainObject(data.profile_variables.travel_preferences)
      ? data.profile_variables.travel_preferences
      : {};
    data.profile_variables.group_vibe = isPlainObject(data.profile_variables.group_vibe)
      ? data.profile_variables.group_vibe
      : {};
    data.profile_variables.group_roles = isPlainObject(data.profile_variables.group_roles)
      ? data.profile_variables.group_roles
      : {};

    const constraints = [...data.profile_variables.group_constraints];

    // Helper to add constraint safely
    const addConstraint = (type, value, confidence, detected_at, reasoning = '') => {
      const slug = slugify(value);
      const existing = constraints.find(c => c.type === type && slugify(c.value) === slug);
      if (!existing) {
        const constraint = {
          constraint_id: `${type}_${slug}`,
          type,
          value,
          confidence: typeof confidence === 'number' ? confidence : 0.8,
          detected_at: detected_at || new Date().toISOString(),
        };
        if (reasoning) constraint.reasoning = reasoning;
        constraints.push(constraint);
        console.log(`  Added constraint: [${type}] ${value}`);
      }
    };

    // 2. Remove group_travel_dna from individual user personas & normalize user_personas
    if (isPlainObject(data.profile_variables.user_personas)) {
      for (const [userId, userPersona] of Object.entries(data.profile_variables.user_personas)) {
        if (userPersona.taste_profile && userPersona.taste_profile.group_travel_dna !== undefined) {
          console.log(`  Removed group_travel_dna from user persona: ${userId}`);
          delete userPersona.taste_profile.group_travel_dna;
        }
        // Normalize schema_version inside user_personas
        userPersona.schema_version = 3;
        userPersona.updated_at = userPersona.updated_at || new Date().toISOString();
      }
    }

    // 3. Normalize memory_events
    if (Array.isArray(data.profile_variables.memory_events)) {
      data.profile_variables.memory_events = data.profile_variables.memory_events.map((event, idx) => {
        if (typeof event === 'string') {
          console.log(`  Normalized memory_event string to object: "${event.slice(0, 30)}..."`);
          return {
            event_id: `legacy_event_${idx}_${Date.now()}`,
            type: "legacy_note",
            summary: event,
            confidence: 0.5,
            detected_at: null
          };
        }
        if (isPlainObject(event)) {
          return {
            event_id: event.event_id || `migrated_event_${idx}_${Date.now()}`,
            type: event.type || "general",
            summary: event.summary || event.value || "No summary provided",
            confidence: typeof event.confidence === 'number' ? event.confidence : 0.8,
            detected_at: event.detected_at || event.created_at || null,
            ...(event.reasoning ? { reasoning: event.reasoning } : {})
          };
        }
        return event;
      });
    }

    // 4. Consolidate dietary/constraint data into group_constraints
    // Check group_vibe keys
    const vibeKeys = Object.keys(data.profile_variables.group_vibe);
    for (const key of vibeKeys) {
      if (['dietary_constraint', 'jain_food_constraint'].includes(key)) {
        const item = data.profile_variables.group_vibe[key];
        if (item && item.value) {
          addConstraint('dietary', item.value, item.confidence, item.updated_at || item.detected_at, item.reasoning);
          delete data.profile_variables.group_vibe[key];
        }
      } else if (['allergen_constraint', 'allergen_severity_signal'].includes(key)) {
        const item = data.profile_variables.group_vibe[key];
        if (item && item.value) {
          addConstraint('allergy', item.value, item.confidence, item.updated_at || item.detected_at, item.reasoning);
          delete data.profile_variables.group_vibe[key];
        }
      }
    }

    // Check taste_profile.dietary_mix
    if (data.taste_profile.dietary_mix) {
      addConstraint('dietary', data.taste_profile.dietary_mix, 0.8, null, 'Extracted from dietary_mix');
      delete data.taste_profile.dietary_mix;
    }

    // Check taste_profile.notes for dietary items
    if (Array.isArray(data.taste_profile.notes)) {
      const remainingNotes = [];
      const dietaryRegex = /\b(?:allergy|allergies|allergic|vegan|veg|vegetarian|jain|halal|kosher|gluten|peanut|coconut|elderly|grandma|knee|mobility|accessibility|stairs|walk)\b/i;
      
      for (const note of data.taste_profile.notes) {
        if (typeof note === 'string' && dietaryRegex.test(note)) {
          const type = /\b(?:allergy|allergies|allergic|peanut|coconut)\b/i.test(note) ? 'allergy'
                     : /\b(?:elderly|grandma|knee|mobility|accessibility|stairs|walk)\b/i.test(note) ? 'accessibility'
                     : 'dietary';
          addConstraint(type, note, 0.8, null, 'Extracted from taste_profile notes');
        } else {
          remainingNotes.push(note);
        }
      }
      data.taste_profile.notes = remainingNotes;
    }

    // Save consolidated group_constraints back
    data.profile_variables.group_constraints = constraints;

    // 5. Split group_vibe (logistics keys to travel_preferences)
    const logisticsKeys = [
      'budget_style',
      'current_group_size',
      'group_size',
      'accessibility_trip_mode',
      'mobility_logistics_preference',
      'transport_mode_preference',
      'transport_tradeoff_style',
      'transport_fun_vs_practicality',
      'budget_planning_style',
      'meal_logistics_planning_style',
      'multigenerational_trip_mode',
      'origin_city'
    ];

    for (const key of logisticsKeys) {
      if (data.profile_variables.group_vibe[key] !== undefined) {
        console.log(`  Moving group_vibe key to travel_preferences: ${key}`);
        data.profile_variables.travel_preferences[key] = data.profile_variables.group_vibe[key];
        delete data.profile_variables.group_vibe[key];
      }
    }

    // 6. Normalize trip.participants
    if (isPlainObject(data.trips)) {
      for (const [tripId, trip] of Object.entries(data.trips)) {
        if (Array.isArray(trip.participants)) {
          console.log(`  Normalizing trip.participants array to object for trip: ${tripId}`);
          const participantsObj = {};
          for (const p of trip.participants) {
            participantsObj[p] = {
              display_name: p,
              username: ""
            };
          }
          trip.participants = participantsObj;
        }
      }
    }

    if (!dryRun) {
      fs.writeFileSync(filePath, JSON.stringify(data, null, 2), 'utf8');
      console.log(`  Successfully wrote migrated data to ${filePath}`);
    }
  }

  console.log('\nMigration complete!');
}

migrate();
