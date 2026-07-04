const fs = require('node:fs');
const path = require('node:path');

const dbPath = process.env.TRAVEL_COMPANION_DB_PATH
  || path.join(__dirname, '../data/travel_companion.db');

const dataDir = path.dirname(dbPath);
const groupsDir = path.join(dataDir, 'groups');

const args = process.argv.slice(2);
const groupId = args[0];
const groupTitle = args[1] || 'Registered Group';
const authorizedAdminsString = args[2] || '';

if (!groupId) {
  console.error('Usage: node scripts/onboard-group.js <group_id> [group_title] [authorized_admins_comma_separated]');
  console.error('Example: node scripts/onboard-group.js telegram:123456789 "My Friends Trip" 112233,445566');
  process.exit(1);
}

const admins = authorizedAdminsString
  ? authorizedAdminsString.split(',').map(id => id.trim()).filter(Boolean)
  : [];

console.log(`Onboarding group: ${groupId} (Title: "${groupTitle}", Admins: [${admins.join(', ')}])`);
console.log(`Target data dir: ${dataDir}`);

function getSafeFilename(id) {
  return id.replace(/:/g, '_') + '.json';
}

function syncRegistry(groupsDir, registryPath) {
  try {
    const targets = [];
    if (fs.existsSync(groupsDir)) {
      const files = fs.readdirSync(groupsDir);
      for (const file of files) {
        if (!file.endsWith('.json')) continue;
        try {
          const group = JSON.parse(fs.readFileSync(path.join(groupsDir, file), 'utf8'));
          if (group.is_registered !== 1 || !group.active_trip_id || !group.trips) continue;
          
          const trip = group.trips[group.active_trip_id];
          if (!trip) continue;

          const morning_brief = group.routine_preferences?.morning_brief || { enabled: true, local_time: '09:00' };
          const evening_checkin = group.routine_preferences?.evening_checkin || { enabled: true, local_time: '21:00' };

          targets.push({
            group_id: group.group_id,
            group_title: group.group_title,
            delivery: group.delivery && Object.keys(group.delivery).length > 0 ? group.delivery : {
              channel: 'telegram',
              to: group.group_id.replace('telegram:', '')
            },
            active_trip_id: group.active_trip_id,
            trip_status: trip.status,
            trip_timezone: trip.timezone,
            trip_window: trip.trip_window,
            routines: {
              morning_brief,
              evening_checkin
            }
          });
        } catch (err) {
          console.error(`Failed to parse group file ${file} during syncRegistry:`, err);
        }
      }
    }

    const registry = {
      version: 1,
      updated_at: new Date().toISOString(),
      targets
    };

    const dir = path.dirname(registryPath);
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(registryPath, JSON.stringify(registry, null, 2), 'utf8');
  } catch (err) {
    console.error('Failed to sync routine registry:', err);
  }
}

try {
  fs.mkdirSync(groupsDir, { recursive: true });
  const groupFilePath = path.join(groupsDir, getSafeFilename(groupId));
  
  let group = {};
  if (fs.existsSync(groupFilePath)) {
    console.log('Group already exists in database. Updating registration status...');
    group = JSON.parse(fs.readFileSync(groupFilePath, 'utf8'));
    
    const existingAdmins = group.authorized_admins || [];
    const mergedAdmins = Array.from(new Set([...existingAdmins, ...admins]));
    
    group.is_registered = 1;
    group.group_title = groupTitle;
    group.authorized_admins = mergedAdmins;
  } else {
    console.log('Creating new registered group entry...');
    group = {
      group_id: groupId,
      group_title: groupTitle,
      active_trip_id: null,
      trip_ids: [],
      authorized_admins: admins,
      delivery: {
        channel: 'telegram',
        to: groupId.replace(/^(telegram|tg):/i, '')
      },
      routine_preferences: {
        morning_brief: { enabled: true, local_time: '09:00' },
        evening_checkin: { enabled: true, local_time: '21:00' }
      },
      packing_list: { items: [] },
      taste_profile: { dining_preferences: [], custom_food_findings: [] },
      profile_variables: {
        food_habit_variables: { diet: 'any' },
        group_persona: '',
        group_vibe: {},
        conversation_style: {},
        memory_events: [],
        user_personas: {}
      },
      payment_preferences: {},
      is_registered: 1,
      created_at: new Date().toISOString(),
      trips: {}
    };
  }

  fs.writeFileSync(groupFilePath, JSON.stringify(group, null, 2), 'utf8');
  console.log(`Saved group details to ${groupFilePath}`);

  const registryPath = process.env.TRAVEL_COMPANION_REGISTRY_PATH
    || path.join(dataDir, 'scheduler', 'routine_registry.json');
  
  syncRegistry(groupsDir, registryPath);
  console.log(`Successfully onboarded and registered group: ${groupId}`);
} catch (error) {
  console.error('Failed to onboard group:', error);
  process.exit(1);
}
