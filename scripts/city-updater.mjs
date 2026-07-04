import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';

function log(message) {
  try {
    const DB_PATH = process.env.TRAVEL_COMPANION_DB_PATH || path.join(process.env.TRAVEL_COMPANION_DATA_DIR || "/home/node/.openclaw/workspace/projects/travel-companion/data", "travel_companion.db");
    const DATA_DIR = path.dirname(DB_PATH);
    const diagDir = path.join(DATA_DIR, "diagnostics");
    fs.mkdirSync(diagDir, { recursive: true });
    const logPath = path.join(diagDir, "city-updater.log");
    fs.appendFileSync(logPath, `[${new Date().toISOString()}] ${message}\n`, "utf8");
  } catch (err) {
    console.error("Failed to write to city-updater log:", err);
  }
}

function mergeCityData(existing, incoming) {
  const merged = {
    ...existing,
    city: existing.city || incoming.city,
  };

  // 1. Merge commute_guide
  if (incoming.commute_guide) {
    merged.commute_guide = merged.commute_guide || {};
    // Merge methods
    if (Array.isArray(incoming.commute_guide.methods)) {
      const existingMethods = Array.isArray(merged.commute_guide.methods) ? [...merged.commute_guide.methods] : [];
      for (const incMethod of incoming.commute_guide.methods) {
        if (!incMethod || typeof incMethod !== 'object') continue;
        const idx = existingMethods.findIndex(m => 
          String(m.type || m.mode || '').toLowerCase() === String(incMethod.type || incMethod.mode || '').toLowerCase()
        );
        if (idx >= 0) {
          existingMethods[idx] = { ...existingMethods[idx], ...incMethod };
        } else {
          existingMethods.push(incMethod);
        }
      }
      merged.commute_guide.methods = existingMethods;
    }
    // Merge modes
    if (Array.isArray(incoming.commute_guide.modes)) {
      const existingModes = Array.isArray(merged.commute_guide.modes) ? [...merged.commute_guide.modes] : [];
      for (const m of incoming.commute_guide.modes) {
        if (typeof m === 'string' && !existingModes.map(e => e.toLowerCase()).includes(m.toLowerCase())) {
          existingModes.push(m);
        }
      }
      merged.commute_guide.modes = existingModes;
    }
  }

  // 2. Merge scams_warnings
  if (Array.isArray(incoming.scams_warnings)) {
    const existingScams = Array.isArray(merged.scams_warnings) ? [...merged.scams_warnings] : [];
    for (const incScam of incoming.scams_warnings) {
      if (!incScam || typeof incScam !== 'object') continue;
      const idx = existingScams.findIndex(s => {
        const keyA = s.scam_type || s.warning || s.area || '';
        const keyB = incScam.scam_type || incScam.warning || incScam.area || '';
        return keyA && keyB && String(keyA).toLowerCase() === String(keyB).toLowerCase();
      });
      if (idx >= 0) {
        existingScams[idx] = { ...existingScams[idx], ...incScam };
      } else {
        existingScams.push(incScam);
      }
    }
    merged.scams_warnings = existingScams;
  }

  // 3. Merge landmark_directory
  if (incoming.landmark_directory && typeof incoming.landmark_directory === 'object') {
    merged.landmark_directory = merged.landmark_directory || {};
    for (const [key, incLandmark] of Object.entries(incoming.landmark_directory)) {
      if (!incLandmark || typeof incLandmark !== 'object') continue;
      if (merged.landmark_directory[key]) {
        const existingLandmark = merged.landmark_directory[key];
        const mergedLandmark = { ...existingLandmark, ...incLandmark };
        
        // Merge user_reviews
        if (Array.isArray(incLandmark.user_reviews)) {
          const existingReviews = Array.isArray(existingLandmark.user_reviews) ? [...existingLandmark.user_reviews] : [];
          for (const rev of incLandmark.user_reviews) {
            if (typeof rev === 'string' && !existingReviews.includes(rev)) {
              existingReviews.push(rev);
            }
          }
          mergedLandmark.user_reviews = existingReviews;
        }
        merged.landmark_directory[key] = mergedLandmark;
      } else {
        merged.landmark_directory[key] = incLandmark;
      }
    }
  }

  // 4. Merge dining_directory
  if (incoming.dining_directory && typeof incoming.dining_directory === 'object') {
    merged.dining_directory = merged.dining_directory || {};
    for (const [key, incDining] of Object.entries(incoming.dining_directory)) {
      if (!incDining || typeof incDining !== 'object') continue;
      if (merged.dining_directory[key]) {
        const existingDining = merged.dining_directory[key];
        const mergedDining = { ...existingDining, ...incDining };
        
        // Merge tips
        if (Array.isArray(incDining.tips_from_reddit_and_maps)) {
          const existingTips = Array.isArray(existingDining.tips_from_reddit_and_maps) ? [...existingDining.tips_from_reddit_and_maps] : [];
          for (const tip of incDining.tips_from_reddit_and_maps) {
            if (typeof tip === 'string' && !existingTips.includes(tip)) {
              existingTips.push(tip);
            }
          }
          mergedDining.tips_from_reddit_and_maps = existingTips;
        }
        merged.dining_directory[key] = mergedDining;
      } else {
        merged.dining_directory[key] = incDining;
      }
    }
  }

  // 5. Preserving vlog_insights
  if (existing.vlog_insights) {
    if (!incoming.vlog_insights) {
      merged.vlog_insights = existing.vlog_insights;
    } else {
      merged.vlog_insights = merged.vlog_insights || {};
      const keys = ['sources', 'itinerary_patterns', 'local_tips', 'place_mentions', 'warnings', 'experience_summaries'];
      for (const k of keys) {
        if (Array.isArray(incoming.vlog_insights[k])) {
          const existingArr = Array.isArray(existing.vlog_insights[k]) ? [...existing.vlog_insights[k]] : [];
          for (const item of incoming.vlog_insights[k]) {
            const itemStr = JSON.stringify(item);
            if (!existingArr.some(x => JSON.stringify(x) === itemStr)) {
              existingArr.push(item);
            }
          }
          merged.vlog_insights[k] = existingArr;
        } else if (Array.isArray(existing.vlog_insights[k])) {
          merged.vlog_insights[k] = existing.vlog_insights[k];
        }
      }
    }
  }

  return merged;
}

export async function runCityUpdate(chatId) {
  if (!chatId) {
    const errMsg = "Error: Missing required chatId argument.";
    log(errMsg);
    throw new Error(errMsg);
  }

  log(`Started background city update for chatId=${chatId}`);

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

    const DB_PATH = process.env.TRAVEL_COMPANION_DB_PATH || path.join(process.env.TRAVEL_COMPANION_DATA_DIR || "/home/node/.openclaw/workspace/projects/travel-companion/data", "travel_companion.db");
    const DATA_DIR = path.dirname(DB_PATH);
    const CITIES_DIR = path.join(DATA_DIR, 'cities');
    const GROUPS_DIR = path.join(DATA_DIR, 'groups');

    const safeFilename = chatId.replace(/:/g, '_') + '.json';
    const targetFilePath = path.join(GROUPS_DIR, safeFilename);
    if (!fs.existsSync(targetFilePath)) {
      log(`Group file not found at ${targetFilePath}. Exiting.`);
      return;
    }

    const groupObj = JSON.parse(fs.readFileSync(targetFilePath, 'utf8'));
    const activeTripId = groupObj.active_trip_id;
    if (!activeTripId) {
      log("No active trip found for this group. Exiting.");
      return;
    }

    const trip = groupObj.trips?.[activeTripId];
    if (!trip) {
      log(`Trip ${activeTripId} not found in group data. Exiting.`);
      return;
    }

    const feedbackLog = trip.feedback_log || [];
    const unmergedEntries = feedbackLog.filter(entry => entry.merged_to_public !== true);
    if (unmergedEntries.length === 0) {
      log("No new unmerged feedback entries found. Exiting.");
      return;
    }

    const destinations = trip.destinations || [];
    if (destinations.length === 0) {
      log("No destinations configured for this trip. Exiting.");
      return;
    }

    log(`Found ${unmergedEntries.length} unmerged feedback logs. Destinations: ${destinations.join(', ')}`);

    // Load existing city guides
    const existingCitiesData = {};
    fs.mkdirSync(CITIES_DIR, { recursive: true });

    for (const dest of destinations) {
      const cityLower = dest.toLowerCase();
      const cityFilePath = path.join(CITIES_DIR, `${cityLower}.json`);
      if (fs.existsSync(cityFilePath)) {
        try {
          existingCitiesData[cityLower] = JSON.parse(fs.readFileSync(cityFilePath, 'utf8'));
        } catch (e) {
          log(`Warning: Failed to parse existing guide for ${dest}: ${e.message}`);
          existingCitiesData[cityLower] = {
            city: cityLower,
            commute_guide: { methods: [] },
            scams_warnings: [],
            landmark_directory: {},
            dining_directory: {}
          };
        }
      } else {
        existingCitiesData[cityLower] = {
          city: cityLower,
          commute_guide: { methods: [] },
          scams_warnings: [],
          landmark_directory: {},
          dining_directory: {}
        };
      }
    }

    const systemPrompt = `You are the Anonymized Travel Feedback Aggregator.
Your task is to take raw user feedback/rating entries from a trip group chat and merge them into the appropriate public city guides.

You are given:
1. A list of candidate destination cities: ${JSON.stringify(destinations)}
2. The existing public city guide JSON objects (if any exist) for those cities.
3. A list of new unmerged feedback entries from the trip.

For each feedback entry:
1. Associate it with the correct candidate city (by analyzing the stop_id, location, and comments). If it cannot be associated with any candidate city, skip it.
2. Completely anonymize the review/warning (strictly strip out user names, user IDs, Telegram group IDs, exact timestamps/dates, or specific chat references).
3. Classify and merge the entry into the city's guide:
   - **Landmark Rating**: If the review is about a landmark/sight:
     - Find the matching key in 'landmark_directory' (or create a new snake_case key if it's a new landmark).
     - Recalculate the running 'average_visitor_score'. (If the landmark has user_reviews, calculate the new average by counting the number of existing reviews). If it's a new landmark, set the average to the rating and start count at 1.
     - Append the anonymized review text to the 'user_reviews' array of the landmark.
   - **Dining Rating**: If the review is about a restaurant/dining venue:
     - Find the matching key in 'dining_directory' (or create a new snake_case key).
     - Recalculate 'average_score' similarly.
     - Append the anonymized comment/tip to 'tips_from_reddit_and_maps' array.
   - **Scam/Safety Warning**: If the comment mentions a scam, tourist trap, overcharging, or safety issue:
     - Add to or update the 'scams_warnings' array. If a similar scam type exists at that location, increment its 'reports_count'. Otherwise, append a new warning object.
   - **Transit Tip**: If the comment contains transit/commuting tips:
     - Update the 'commute_guide' methods.

You MUST respond strictly in the following JSON format:
{
  "has_updates": true or false,
  "updated_cities": {
    "city_name_lowercase": {
      "city": "city_name_lowercase",
      "commute_guide": { "methods": [...] },
      "scams_warnings": [...],
      "landmark_directory": {...},
      "dining_directory": {...},
      "last_updated": "ISO timestamp"
    }
  },
  "merged_feedback_ids": ["list of feedback_ids that were successfully merged"]
}`;

    const userPrompt = `Existing City Guides:
${JSON.stringify(existingCitiesData, null, 2)}

New Feedback Entries:
${JSON.stringify(unmergedEntries, null, 2)}`;

    const url = `http://127.0.0.1:${port}/v1/chat/completions`;
    log(`Calling Completions API at ${url} using model=${model}`);
    
    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      },
      body: JSON.stringify({
        model: model,
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userPrompt }
        ],
        response_format: { type: 'json_object' }
      })
    });

    if (!response.ok) {
      const errText = await response.text();
      throw new Error(`HTTP ${response.status}: ${errText}`);
    }

    const result = await response.json();
    let responseObj = null;

    try {
      let content = result.choices[0].message.content.trim();
      if (content.startsWith("```")) {
        content = content.replace(/^```json\s*/, "").replace(/^```\s*/, "").replace(/\s*```$/, "");
      }
      responseObj = JSON.parse(content);
    } catch (e) {
      const match = result.choices[0].message.content.match(/\{[\s\S]*\}/);
      if (match) {
        try {
          responseObj = JSON.parse(match[0]);
        } catch {}
      }
    }

    if (!responseObj) {
      throw new Error(`Failed to parse JSON response from assistant content: ${result.choices[0].message.content}`);
    }

    log(`Response parsed successfully. has_updates=${responseObj.has_updates}, merged_count=${responseObj.merged_feedback_ids?.length || 0}`);

    if (responseObj.has_updates && responseObj.updated_cities) {
      const now = new Date().toISOString();

      // Write updated city guides to disk
      for (const [cityName, cityData] of Object.entries(responseObj.updated_cities)) {
        const cityLower = cityName.toLowerCase();
        const cityFilePath = path.join(CITIES_DIR, `${cityLower}.json`);
        
        // Merge the incoming updates into existing structure to prevent state erasure
        const existingData = existingCitiesData[cityLower] || {
          city: cityLower,
          commute_guide: { methods: [] },
          scams_warnings: [],
          landmark_directory: {},
          dining_directory: {}
        };
        const mergedData = mergeCityData(existingData, cityData);
        mergedData.last_updated = now;
        
        fs.writeFileSync(cityFilePath, JSON.stringify(mergedData, null, 2), 'utf8');
        log(`Successfully saved updated public city guide to ${cityFilePath}`);
      }

      // Mark feedback log entries as merged
      const mergedIds = new Set(responseObj.merged_feedback_ids || []);
      if (mergedIds.size > 0) {
        let updatedLogsCount = 0;
        trip.feedback_log = feedbackLog.map(entry => {
          if (mergedIds.has(entry.feedback_id)) {
            updatedLogsCount++;
            return { ...entry, merged_to_public: true };
          }
          return entry;
        });

        if (updatedLogsCount > 0) {
          fs.writeFileSync(targetFilePath, JSON.stringify(groupObj, null, 2), 'utf8');
          log(`Successfully marked ${updatedLogsCount} feedback entries as merged in ${targetFilePath}`);
        }
      }
    } else {
      log("No public city guide updates needed.");
    }
  } catch (err) {
    log(`Error: ${err.message}\n${err.stack}`);
    throw err;
  }
}

import { fileURLToPath } from 'node:url';

if (process.argv[1] && (process.argv[1] === fileURLToPath(import.meta.url) || process.argv[1].endsWith('city-updater.mjs'))) {
  const [,, chatId] = process.argv;
  runCityUpdate(chatId)
    .then(() => process.exit(0))
    .catch((err) => {
      console.error("CLI run failed:", err);
      process.exit(1);
    });
}
