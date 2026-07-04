import { createServer } from "node:http";
import { readFileSync, readdirSync, existsSync, statSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const projectRoot = join(__dirname, "..");
const DB_PATH = process.env.TRAVEL_COMPANION_DB_PATH
  || join(projectRoot, "data", "travel_companion.db");
const DATA_DIR = dirname(DB_PATH);
const DIAGNOSTICS_DIR = join(DATA_DIR, "diagnostics");

function getAllTraces() {
  const traces = [];
  try {
    if (!existsSync(DIAGNOSTICS_DIR)) return [];
    const files = readdirSync(DIAGNOSTICS_DIR)
      .filter(f => f.endsWith(".jsonl"))
      .sort((a, b) => b.localeCompare(a)); // Newest days first
    
    for (const file of files) {
      const filePath = join(DIAGNOSTICS_DIR, file);
      const content = readFileSync(filePath, "utf8").trim();
      if (!content) continue;
      const lines = content.split("\n");
      // Read lines from bottom to top for newest requests first
      for (let i = lines.length - 1; i >= 0; i--) {
        if (!lines[i]) continue;
        try {
          traces.push(JSON.parse(lines[i]));
        } catch {}
      }
    }

    // Fallback to recent_requests.json if no daily rotated files exist yet
    if (traces.length === 0) {
      const recentPath = join(DIAGNOSTICS_DIR, "recent_requests.json");
      if (existsSync(recentPath)) {
        try {
          const content = readFileSync(recentPath, "utf8");
          const data = JSON.parse(content);
          if (Array.isArray(data.requests)) {
            traces.push(...data.requests.slice().reverse());
          }
        } catch {}
      }
    }
  } catch (err) {
    console.error("Error reading daily trace files:", err);
  }
  return traces;
}

function findTrajectoryForRequest(chatId, startedAtStr) {
  const HOME = process.env.USERPROFILE || process.env.HOME || "";
  const sessionsDir = join(HOME, ".openclaw", "agents", "travel-companion", "sessions");
  if (!existsSync(sessionsDir)) return null;

  try {
    const files = readdirSync(sessionsDir)
      .filter(f => f.endsWith(".trajectory.jsonl"));

    const targetTime = new Date(startedAtStr).getTime();
    const cleanChatId = chatId.replace("telegram:", "");

    let bestMatch = null;
    let bestDiff = 600000; // max 10 minutes difference

    for (const file of files) {
      const filePath = join(sessionsDir, file);
      try {
        const content = readFileSync(filePath, "utf8");
        const lines = content.trim().split("\n").filter(Boolean);
        const events = [];
        for (const line of lines) {
          try {
            events.push(JSON.parse(line));
          } catch {}
        }

        const candidateRunIds = new Set();
        for (const event of events) {
          const sessionKey = event.sessionKey || "";
          if (sessionKey.includes(cleanChatId)) {
            candidateRunIds.add(event.runId);
          }
        }

        for (const runId of candidateRunIds) {
          const runEvents = events.filter((event) => event.runId === runId);
          const anchorEvents = runEvents.filter((event) =>
            ["prompt.submitted", "tool.call", "session.started"].includes(event.type)
          );

          for (const event of anchorEvents) {
            const tsTime = new Date(event.ts).getTime();
            if (!Number.isFinite(tsTime)) continue;
            const tsDiff = Math.abs(tsTime - targetTime);
            if (tsDiff < bestDiff) {
              bestDiff = tsDiff;
              bestMatch = { filePath, runId, events: runEvents };
            }
          }
        }
      } catch (err) {
        // ignore individual read/parse errors
      }
    }

    if (!bestMatch) return null;

    const result = {
      systemPrompt: null,
      prompt: null,
      messagesSnapshot: null,
      modelId: null,
      provider: null,
      runId: bestMatch.runId,
      trajectoryFile: bestMatch.filePath,
      timeline: null,
      usage: null,
      toolCalls: []
    };

    const toolCallsMap = new Map();
    const eventTimes = {};
    for (const parsed of bestMatch.events) {
      if (parsed.type === "session.started") {
        result.modelId = parsed.modelId;
        result.provider = parsed.provider;
      } else if (parsed.type === "context.compiled") {
        result.systemPrompt = parsed.data?.systemPrompt;
      } else if (parsed.type === "prompt.submitted") {
        result.prompt = parsed.data?.prompt;
      } else if (parsed.type === "tool.call") {
        const callData = parsed.data || {};
        toolCallsMap.set(callData.toolCallId, {
          tool: callData.name,
          arguments: callData.arguments || {},
          startTs: parsed.ts,
          duration_ms: null,
          success: null,
          error: null
        });
      } else if (parsed.type === "tool.result") {
        const resultData = parsed.data || {};
        const call = toolCallsMap.get(resultData.toolCallId);
        if (call) {
          const isFailed = parsed.isError || resultData.success === false || !!resultData.error;
          call.success = !isFailed;
          call.error = resultData.error || (isFailed ? "Failed execution" : null);
          if (call.startTs) {
            call.duration_ms = Math.max(0, new Date(parsed.ts).getTime() - new Date(call.startTs).getTime());
          }
        }
      } else if (parsed.type === "model.completed") {
        result.messagesSnapshot = parsed.data?.messagesSnapshot;
        result.usage = parsed.data?.usage || null;
      }

      if (["prompt.submitted", "tool.call", "tool.result", "model.completed", "session.ended"].includes(parsed.type)) {
        eventTimes[parsed.type] = new Date(parsed.ts).getTime();
      }
    }

    result.toolCalls = Array.from(toolCallsMap.values()).map(c => {
      const { startTs, ...rest } = c;
      return rest;
    });

    result.timeline = {
      prompt_to_first_tool_ms: eventTimes["prompt.submitted"] && eventTimes["tool.call"]
        ? Math.max(0, eventTimes["tool.call"] - eventTimes["prompt.submitted"])
        : null,
      tool_execution_ms: eventTimes["tool.call"] && eventTimes["tool.result"]
        ? Math.max(0, eventTimes["tool.result"] - eventTimes["tool.call"])
        : null,
      post_tool_model_ms: eventTimes["tool.result"] && eventTimes["model.completed"]
        ? Math.max(0, eventTimes["model.completed"] - eventTimes["tool.result"])
        : null,
      prompt_to_completed_ms: eventTimes["prompt.submitted"] && eventTimes["model.completed"]
        ? Math.max(0, eventTimes["model.completed"] - eventTimes["prompt.submitted"])
        : null
    };

    return result;
  } catch (err) {
    console.error("Error finding or parsing trajectory:", err);
    return null;
  }
}

function estimateTokens(text) {
  if (!text) return 0;
  return Math.ceil(String(text).length / 4);
}

function measureText(text) {
  const value = String(text ?? "");
  return {
    chars: value.length,
    bytes: Buffer.byteLength(value, "utf8"),
    token_estimate: estimateTokens(value),
    token_method: "estimated_chars_div_4"
  };
}

function getContextBudgetReport() {
  const report = {};
  const paths = {
    "SOUL.md": join(projectRoot, "SOUL.md"),
    "IDENTITY.md": join(projectRoot, "IDENTITY.md"),
    "SKILL.md": join(projectRoot, "skills", "travel-companion-core", "SKILL.md")
  };

  let totalChars = 0;
  for (const [name, filePath] of Object.entries(paths)) {
    try {
      if (existsSync(filePath)) {
        const content = readFileSync(filePath, "utf8");
        const measure = measureText(content);
        report[name] = measure;
        totalChars += measure.chars;
      } else {
        report[name] = { chars: 0, bytes: 0, token_estimate: 0 };
      }
    } catch {
      report[name] = { chars: 0, bytes: 0, token_estimate: 0 };
    }
  }
  return { report, totalChars };
}

const PORT = parseInt(process.env.PORT || "8755", 10);

const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Travel Companion Observability Dashboard</title>
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700&family=Outfit:wght@400;500;600;700;800&display=swap" rel="stylesheet">
  <style>
    :root {
      --bg-main: #0b0f19;
      --bg-card: #151d30;
      --bg-hover: #1e2942;
      --border-color: #24324f;
      --text-main: #f3f4f6;
      --text-muted: #9ca3af;
      
      --accent-blue: #3b82f6;
      --accent-indigo: #6366f1;
      --accent-green: #10b981;
      --accent-yellow: #f59e0b;
      --accent-red: #ef4444;
      
      --font-outfit: 'Outfit', -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
      --font-inter: 'Inter', -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
    }

    * {
      box-sizing: border-box;
      margin: 0;
      padding: 0;
    }

    body {
      background-color: var(--bg-main);
      color: var(--text-main);
      font-family: var(--font-inter);
      overflow-x: hidden;
      min-height: 100vh;
      display: flex;
      flex-direction: column;
    }

    header {
      background-color: var(--bg-card);
      border-bottom: 1px solid var(--border-color);
      padding: 1rem 2rem;
      display: flex;
      justify-content: space-between;
      align-items: center;
      position: sticky;
      top: 0;
      z-index: 100;
      backdrop-filter: blur(12px);
      background-opacity: 0.85;
    }

    .brand {
      display: flex;
      align-items: center;
      gap: 0.75rem;
    }

    .brand h1 {
      font-family: var(--font-outfit);
      font-size: 1.5rem;
      font-weight: 700;
      letter-spacing: -0.025em;
      background: linear-gradient(135deg, #60a5fa 0%, #a78bfa 100%);
      -webkit-background-clip: text;
      -webkit-text-fill-color: transparent;
    }

    .brand .logo {
      font-size: 1.75rem;
    }

    .refresh-ctrl {
      display: flex;
      align-items: center;
      gap: 0.5rem;
    }

    .btn {
      background-color: var(--bg-hover);
      border: 1px solid var(--border-color);
      color: var(--text-main);
      padding: 0.5rem 1rem;
      border-radius: 6px;
      font-weight: 500;
      cursor: pointer;
      display: flex;
      align-items: center;
      gap: 0.5rem;
      transition: all 0.2s ease;
    }

    .btn:hover {
      background-color: var(--border-color);
      border-color: #3b82f6;
    }

    .nav-tabs {
      display: flex;
      gap: 0.5rem;
      padding: 1rem 2rem 0 2rem;
      border-bottom: 1px solid var(--border-color);
    }

    .tab {
      padding: 0.75rem 1.25rem;
      cursor: pointer;
      font-weight: 500;
      color: var(--text-muted);
      border-bottom: 2px solid transparent;
      font-family: var(--font-outfit);
      font-size: 1.05rem;
      transition: all 0.2s ease;
    }

    .tab:hover {
      color: var(--text-main);
    }

    .tab.active {
      color: var(--accent-blue);
      border-bottom-color: var(--accent-blue);
    }

    main {
      flex: 1;
      padding: 1.5rem 2rem;
      max-width: 1600px;
      width: 100%;
      margin: 0 auto;
      display: none;
    }

    main.active {
      display: block;
    }

    /* KPI Summary Cards */
    .kpis {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(240px, 1fr));
      gap: 1rem;
      margin-bottom: 1.5rem;
    }

    .kpi-card {
      background-color: var(--bg-card);
      border: 1px solid var(--border-color);
      border-radius: 12px;
      padding: 1.25rem;
      display: flex;
      flex-direction: column;
      gap: 0.5rem;
      box-shadow: 0 4px 6px -1px rgb(0 0 0 / 0.1);
      position: relative;
      overflow: hidden;
      transition: transform 0.2s ease;
    }

    .kpi-card:hover {
      transform: translateY(-2px);
    }

    .kpi-card::after {
      content: '';
      position: absolute;
      left: 0;
      top: 0;
      bottom: 0;
      width: 4px;
      background-color: var(--accent-indigo);
    }

    .kpi-card.blue::after { background-color: var(--accent-blue); }
    .kpi-card.green::after { background-color: var(--accent-green); }
    .kpi-card.yellow::after { background-color: var(--accent-yellow); }
    .kpi-card.red::after { background-color: var(--accent-red); }

    .kpi-label {
      font-size: 0.875rem;
      color: var(--text-muted);
      text-transform: uppercase;
      font-weight: 600;
      letter-spacing: 0.05em;
    }

    .kpi-value {
      font-size: 2rem;
      font-weight: 700;
      font-family: var(--font-outfit);
      letter-spacing: -0.03em;
    }

    /* Grid Layouts */
    .workspace-grid {
      display: grid;
      grid-template-columns: 420px 1fr;
      gap: 1.5rem;
      height: calc(100vh - 240px);
      min-height: 500px;
    }

    .list-pane {
      background-color: var(--bg-card);
      border: 1px solid var(--border-color);
      border-radius: 12px;
      display: flex;
      flex-direction: column;
      overflow: hidden;
    }

    .pane-header {
      padding: 1rem;
      border-bottom: 1px solid var(--border-color);
      display: flex;
      justify-content: space-between;
      align-items: center;
    }

    .pane-header h2 {
      font-family: var(--font-outfit);
      font-size: 1.2rem;
      font-weight: 600;
    }

    .filter-bar {
      display: flex;
      gap: 0.25rem;
      padding: 0.5rem 1rem;
      background-color: var(--bg-hover);
      border-bottom: 1px solid var(--border-color);
      overflow-x: auto;
    }

    .filter-btn {
      background: transparent;
      border: none;
      color: var(--text-muted);
      padding: 0.35rem 0.75rem;
      border-radius: 4px;
      font-size: 0.825rem;
      font-weight: 600;
      cursor: pointer;
      transition: all 0.2s ease;
      white-space: nowrap;
    }

    .filter-btn:hover {
      color: var(--text-main);
      background-color: rgba(255,255,255,0.05);
    }

    .filter-btn.active {
      color: var(--text-main);
      background-color: var(--accent-blue);
    }

    .scroll-list {
      flex: 1;
      overflow-y: auto;
    }

    .list-item {
      padding: 1rem;
      border-bottom: 1px solid var(--border-color);
      cursor: pointer;
      transition: all 0.2s ease;
      display: flex;
      flex-direction: column;
      gap: 0.5rem;
    }

    .list-item:hover {
      background-color: var(--bg-hover);
    }

    .list-item.selected {
      background-color: rgba(59, 130, 246, 0.1);
      border-left: 3px solid var(--accent-blue);
    }

    .item-top {
      display: flex;
      justify-content: space-between;
      align-items: center;
    }

    .item-id {
      font-family: monospace;
      font-size: 0.85rem;
      font-weight: 600;
      color: var(--accent-indigo);
    }

    .badge {
      font-size: 0.75rem;
      padding: 0.2rem 0.5rem;
      border-radius: 9999px;
      font-weight: 600;
      text-transform: uppercase;
    }

    .badge.info { background-color: rgba(59, 130, 246, 0.15); color: #60a5fa; border: 1px solid rgba(59, 130, 246, 0.3); }
    .badge.warn { background-color: rgba(245, 158, 11, 0.15); color: #fbbf24; border: 1px solid rgba(245, 158, 11, 0.3); }
    .badge.slow { background-color: rgba(99, 102, 241, 0.15); color: #818cf8; border: 1px solid rgba(99, 102, 241, 0.3); }
    .badge.error { background-color: rgba(239, 68, 68, 0.15); color: #f87171; border: 1px solid rgba(239, 68, 68, 0.3); }

    .item-mid {
      display: flex;
      justify-content: space-between;
      font-size: 0.8rem;
      color: var(--text-muted);
    }

    .item-bot {
      font-size: 0.85rem;
      color: var(--text-main);
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }

    .detail-pane {
      background-color: var(--bg-card);
      border: 1px solid var(--border-color);
      border-radius: 12px;
      display: flex;
      flex-direction: column;
      overflow: hidden;
      height: 100%;
    }

    .detail-content {
      flex: 1;
      padding: 1.5rem;
      overflow-y: auto;
      display: flex;
      flex-direction: column;
      gap: 1.5rem;
    }

    .detail-placeholder {
      display: flex;
      flex-direction: column;
      justify-content: center;
      align-items: center;
      height: 100%;
      color: var(--text-muted);
      gap: 1rem;
    }

    .detail-placeholder .icon {
      font-size: 3rem;
      opacity: 0.5;
    }

    /* Detail Inspector Elements */
    .detail-section-title {
      font-family: var(--font-outfit);
      font-size: 1.25rem;
      font-weight: 600;
      border-bottom: 1px solid var(--border-color);
      padding-bottom: 0.5rem;
      margin-bottom: 0.75rem;
      display: flex;
      justify-content: space-between;
      align-items: center;
    }

    .meta-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
      gap: 1rem;
    }

    .meta-item {
      display: flex;
      flex-direction: column;
      gap: 0.25rem;
      background-color: rgba(255,255,255,0.02);
      border: 1px solid var(--border-color);
      border-radius: 8px;
      padding: 0.75rem;
    }

    .meta-val {
      font-family: monospace;
      font-size: 0.95rem;
      color: var(--text-main);
      word-break: break-all;
    }

    /* Waterfall Latency Graphic */
    .waterfall {
      display: flex;
      flex-direction: column;
      gap: 0.75rem;
      background-color: rgba(0,0,0,0.2);
      padding: 1rem;
      border-radius: 8px;
      border: 1px solid var(--border-color);
    }

    .waterfall-bar-row {
      display: flex;
      align-items: center;
      font-size: 0.85rem;
    }

    .waterfall-label {
      width: 160px;
      font-weight: 500;
      color: var(--text-muted);
    }

    .waterfall-visual {
      flex: 1;
      height: 24px;
      background-color: rgba(255,255,255,0.03);
      border-radius: 4px;
      position: relative;
      overflow: hidden;
    }

    .waterfall-fill {
      height: 100%;
      border-radius: 4px;
      display: flex;
      align-items: center;
      padding-left: 0.5rem;
      color: #fff;
      font-size: 0.75rem;
      font-weight: 700;
      position: absolute;
      transition: width 0.3s ease;
    }

    .waterfall-fill.ctx { background: linear-gradient(90deg, #3b82f6, #60a5fa); }
    .waterfall-fill.mem { background: linear-gradient(90deg, #10b981, #34d399); }
    .waterfall-fill.tool { background: linear-gradient(90deg, #f59e0b, #fbbf24); }
    .waterfall-fill.inf { background: linear-gradient(90deg, #818cf8, #a78bfa); }

    .waterfall-value {
      width: 80px;
      text-align: right;
      font-family: monospace;
      font-weight: 600;
    }

    /* Tool list in detail */
    .detail-tools-list {
      display: flex;
      flex-direction: column;
      gap: 0.5rem;
    }

    .detail-tool-item {
      background-color: rgba(255,255,255,0.02);
      border: 1px solid var(--border-color);
      border-radius: 8px;
      padding: 0.75rem 1rem;
      display: flex;
      justify-content: space-between;
      align-items: center;
    }

    .detail-tool-name {
      font-family: monospace;
      font-weight: 700;
      color: var(--accent-blue);
    }

    .detail-tool-latency {
      font-family: monospace;
      font-weight: 600;
    }

    /* Tab Page Content Details */
    .grid-2x2 {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 1.5rem;
    }

    .card {
      background-color: var(--bg-card);
      border: 1px solid var(--border-color);
      border-radius: 12px;
      padding: 1.5rem;
      box-shadow: 0 4px 6px -1px rgb(0 0 0 / 0.1);
    }

    .card h3 {
      font-family: var(--font-outfit);
      font-size: 1.2rem;
      font-weight: 600;
      margin-bottom: 1rem;
      display: flex;
      justify-content: space-between;
      align-items: center;
    }

    /* SVG Chart Containers */
    .chart-container {
      height: 300px;
      display: flex;
      justify-content: center;
      align-items: center;
      position: relative;
    }

    /* Table styles */
    table {
      width: 100%;
      border-collapse: collapse;
      font-size: 0.9rem;
      text-align: left;
    }

    th {
      font-family: var(--font-outfit);
      font-weight: 600;
      color: var(--text-muted);
      border-bottom: 2px solid var(--border-color);
      padding: 0.75rem 0.5rem;
      font-size: 0.85rem;
      text-transform: uppercase;
      letter-spacing: 0.05em;
    }

    td {
      padding: 0.75rem 0.5rem;
      border-bottom: 1px solid var(--border-color);
    }

    tr:hover td {
      background-color: rgba(255,255,255,0.01);
    }

    pre {
      background-color: #05070a;
      border: 1px solid var(--border-color);
      border-radius: 8px;
      padding: 1rem;
      color: #38bdf8;
      font-family: monospace;
      font-size: 0.85rem;
      overflow-x: auto;
      max-height: 400px;
    }

    /* Toggle switches */
    .switch {
      position: relative;
      display: inline-block;
      width: 44px;
      height: 24px;
    }

    .switch input { 
      opacity: 0;
      width: 0;
      height: 0;
    }

    .slider {
      position: absolute;
      cursor: pointer;
      top: 0;
      left: 0;
      right: 0;
      bottom: 0;
      background-color: var(--bg-hover);
      transition: .4s;
      border-radius: 24px;
      border: 1px solid var(--border-color);
    }

    .slider:before {
      position: absolute;
      content: "";
      height: 16px;
      width: 16px;
      left: 3px;
      bottom: 3px;
      background-color: var(--text-muted);
      transition: .4s;
      border-radius: 50%;
    }

    input:checked + .slider {
      background-color: var(--accent-blue);
      border-color: var(--accent-blue);
    }

    input:checked + .slider:before {
      transform: translateX(20px);
      background-color: white;
    }

    .loading-spinner {
      border: 3px solid rgba(255, 255, 255, 0.1);
      width: 40px;
      height: 40px;
      border-radius: 50%;
      border-left-color: var(--accent-blue);
      animation: spin 1s linear infinite;
    }

    @keyframes spin {
      0% { transform: rotate(0deg); }
      100% { transform: rotate(360deg); }
    }
  </style>
</head>
<body>
  <header>
    <div class="brand">
      <span class="logo">✈️</span>
      <h1>Travel Companion Observability</h1>
      <span class="badge info" style="font-size: 0.7rem;">v1.3.0</span>
    </div>
    <div class="refresh-ctrl">
      <label class="switch">
        <input type="checkbox" id="auto-refresh" checked>
        <span class="slider"></span>
      </label>
      <span style="font-size: 0.85rem; color: var(--text-muted); margin-right: 1rem;">Auto Refresh (5s)</span>
      <button class="btn" onclick="fetchData()">
        <span>🔄</span> Refresh Now
      </button>
    </div>
  </header>

  <div class="nav-tabs">
    <div class="tab active" data-target="timeline">Request Timeline</div>
    <div class="tab" data-target="tools">Tool Performance</div>
    <div class="tab" data-target="prompts">Prompt Insights</div>
    <div class="tab" data-target="memory">Memory Quality</div>
  </div>

  <div id="loading" style="display: flex; justify-content: center; align-items: center; flex: 1;">
    <div class="loading-spinner"></div>
  </div>

  <!-- Page 1: Timeline -->
  <main id="tab-timeline" class="active">
    <div class="kpis">
      <div class="kpi-card blue">
        <div class="kpi-label">Total Requests</div>
        <div class="kpi-value" id="kpi-total-req">0</div>
      </div>
      <div class="kpi-card yellow">
        <div class="kpi-label">Average Latency</div>
        <div class="kpi-value" id="kpi-avg-latency">0ms</div>
      </div>
      <div class="kpi-card red">
        <div class="kpi-label">Error Rate</div>
        <div class="kpi-value" id="kpi-error-rate">0%</div>
      </div>
      <div class="kpi-card green">
        <div class="kpi-label">Slow Requests</div>
        <div class="kpi-value" id="kpi-slow-req">0</div>
      </div>
    </div>

    <div class="workspace-grid">
      <div class="list-pane">
        <div class="pane-header">
          <h2>Requests log</h2>
          <span style="font-size: 0.8rem; color: var(--text-muted);" id="request-count-label">0 total</span>
        </div>
        <div class="filter-bar">
          <button class="filter-btn active" data-filter="all">All</button>
          <button class="filter-btn" data-filter="info">Info</button>
          <button class="filter-btn" data-filter="warn">Warning</button>
          <button class="filter-btn" data-filter="slow">Slow</button>
          <button class="filter-btn" data-filter="error">Error</button>
        </div>
        <div class="scroll-list" id="requests-list-container">
          <!-- Items injected here -->
        </div>
      </div>

      <div class="detail-pane" id="request-detail-container">
        <div class="detail-placeholder">
          <div class="icon">🔍</div>
          <p>Select a request from the list to inspect trace waterfall and metrics</p>
        </div>
      </div>
    </div>
  </main>

  <!-- Page 2: Tool Performance -->
  <main id="tab-tools">
    <div class="grid-2x2">
      <div class="card" style="grid-column: span 2;">
        <h3>Tool Execution Frequencies & Average Latencies</h3>
        <div style="margin-top: 1rem; overflow-x: auto;">
          <table>
            <thead>
              <tr>
                <th>Tool Name</th>
                <th>Calls Count</th>
                <th>Success Rate</th>
                <th>Average Latency (ms)</th>
                <th>Max Latency (ms)</th>
              </tr>
            </thead>
            <tbody id="tool-performance-table-body">
              <!-- Rows injected here -->
            </tbody>
          </table>
        </div>
      </div>
      
      <div class="card" style="grid-column: span 2;">
        <h3>Tool Latency Comparison</h3>
        <div class="chart-container" id="tool-latency-chart">
          <!-- Custom SVG chart injected here -->
        </div>
      </div>
    </div>
  </main>

  <!-- Page 3: Prompt Insights -->
  <main id="tab-prompts">
    <div class="grid-2x2">
      <div class="card">
        <h3>Estimated Context Sizes over Time</h3>
        <div class="chart-container" id="prompt-size-chart">
          <!-- SVG Line Chart of Token Estimates -->
        </div>
      </div>
      <div class="card">
        <h3>Context Source Distributions</h3>
        <div class="chart-container" id="prompt-distribution-chart">
          <!-- SVG Bar Chart / Pie Chart of Context Sources -->
        </div>
      </div>
      <div class="card" style="grid-column: span 2;">
        <h3>Core Context Budget File Sizes</h3>
        <div style="overflow-x: auto;">
          <table>
            <thead>
              <tr>
                <th>File Name</th>
                <th>Characters Count</th>
                <th>Bytes Size</th>
                <th>Estimated Tokens</th>
              </tr>
            </thead>
            <tbody id="budget-report-table-body">
              <!-- Rows injected here -->
            </tbody>
          </table>
        </div>
      </div>
    </div>
  </main>

  <!-- Page 4: Memory Quality -->
  <main id="tab-memory">
    <div class="grid-2x2">
      <div class="card" style="grid-column: span 2;">
        <h3>Memory Retrieval Quality Analysis</h3>
        <div style="margin-top: 1rem; overflow-x: auto;">
          <table>
            <thead>
              <tr>
                <th>Trace Request ID</th>
                <th>Timestamp</th>
                <th>Memories Loaded</th>
                <th>Memories Used</th>
                <th>Memory Effectiveness Ratio</th>
                <th>Skipped Memories Count</th>
              </tr>
            </thead>
            <tbody id="memory-quality-table-body">
              <!-- Rows injected here -->
            </tbody>
          </table>
        </div>
      </div>
      <div class="card" style="grid-column: span 2;">
        <h3>Memory Usage Effectiveness</h3>
        <div class="chart-container" id="memory-efficiency-chart">
          <!-- SVG chart of memory efficiency -->
        </div>
      </div>
    </div>
  </main>

  <script>
    let globalTraces = [];
    let selectedTraceId = null;
    let selectedFilter = 'all';

    function toggleVisibility(id) {
      const el = document.getElementById(id);
      if (el.style.display === "none" || !el.style.display) {
        el.style.display = "block";
      } else {
        el.style.display = "none";
      }
    }

    function formatMaybeMs(value) {
      return Number.isFinite(value) ? \`\${value}ms\` : "n/a";
    }

    function renderTrajectorySummary(data) {
      const timeline = data.timeline || {};
      const usage = data.usage || {};
      const toolCalls = data.toolCalls || [];
      
      let toolsHtml = '';
      if (toolCalls.length === 0) {
        toolsHtml = '<p style="color:var(--text-muted); font-size:0.85rem;">No tools recorded in trajectory.</p>';
      } else {
        toolsHtml = '<div class="detail-tools-list" style="margin-top: 0.5rem;">';
        toolCalls.forEach((c, idx) => {
          const succColor = c.success ? 'var(--accent-green)' : 'var(--accent-red)';
          const succText = c.success ? 'Success' : 'Failed';
          const errHtml = c.error ? ('<div style="font-size:0.8rem; color:var(--accent-red); margin-top:0.25rem; font-family:monospace; word-break:break-all;">Error: ' + (typeof c.error === 'object' ? JSON.stringify(c.error) : c.error) + '</div>') : '';
          const argsId = 'tool-args-' + idx;
          const argsJson = JSON.stringify(c.arguments, null, 2);
          const argsButton = c.arguments && Object.keys(c.arguments).length > 0
            ? ('<button class="btn" onclick="toggleVisibility(&#39;' + argsId + '&#39;)" style="font-size:0.7rem; padding:0.15rem 0.4rem; margin-left:0.5rem; display:inline-block;">Args</button>')
            : '';
          
          toolsHtml += 
            '<div class="detail-tool-item" style="flex-direction: column; align-items: stretch; gap: 0.25rem; margin-bottom: 0.5rem;">' +
              '<div style="display:flex; justify-content:space-between; align-items:center;">' +
                '<div>' +
                  '<span class="detail-tool-name">' + c.tool + '</span>' +
                  '<span style="font-size:0.75rem; color:' + succColor + '; margin-left:0.5rem; font-weight:600;">' + succText + '</span>' +
                  argsButton +
                '</div>' +
                '<span class="detail-tool-latency">' + (c.duration_ms !== null ? c.duration_ms + 'ms' : 'n/a') + '</span>' +
              '</div>' +
              errHtml +
              '<pre id="' + argsId + '" style="display:none; margin-top:0.5rem; background-color:rgba(0,0,0,0.4); padding:0.5rem; font-size:0.8rem; border:1px solid var(--border-color); border-radius:6px; overflow-x:auto;"><code style="color:#e0f2fe;">' + argsJson + '</code></pre>' +
            '</div>';
        });
        toolsHtml += '</div>';
      }

      return \`
        <div class="grid-2x2" style="grid-template-columns: repeat(2, minmax(0, 1fr)); gap:0.75rem; margin-bottom:0.75rem;">
          <div class="meta-item">
            <span class="kpi-label">Prompt -> First Tool</span>
            <span class="meta-val">\${formatMaybeMs(timeline.prompt_to_first_tool_ms)}</span>
          </div>
          <div class="meta-item">
            <span class="kpi-label">Tool Call -> Result</span>
            <span class="meta-val">\${formatMaybeMs(timeline.tool_execution_ms)}</span>
          </div>
          <div class="meta-item">
            <span class="kpi-label">Tool Result -> Model Done</span>
            <span class="meta-val">\${formatMaybeMs(timeline.post_tool_model_ms)}</span>
          </div>
          <div class="meta-item">
            <span class="kpi-label">Prompt -> Model Done</span>
            <span class="meta-val">\${formatMaybeMs(timeline.prompt_to_completed_ms)}</span>
          </div>
        </div>
        <div class="grid-2x2" style="grid-template-columns: repeat(4, minmax(0, 1fr)); gap:0.75rem; margin-bottom:0.75rem;">
          <div class="meta-item">
            <span class="kpi-label">Input Tokens</span>
            <span class="meta-val">\${usage.input ?? "n/a"}</span>
          </div>
          <div class="meta-item">
            <span class="kpi-label">Output Tokens</span>
            <span class="meta-val">\${usage.output ?? "n/a"}</span>
          </div>
          <div class="meta-item">
            <span class="kpi-label">Cache Read</span>
            <span class="meta-val">\${usage.cacheRead ?? "n/a"}</span>
          </div>
          <div class="meta-item">
            <span class="kpi-label">Total Tokens</span>
            <span class="meta-val">\${usage.total ?? "n/a"}</span>
          </div>
        </div>
        <div style="margin-top: 1rem; margin-bottom: 1rem;">
          <div class="detail-section-title" style="font-size:1.1rem; border-bottom:1px solid var(--border-color); padding-bottom:0.25rem;">Trajectory Tool Executions</div>
          \${toolsHtml}
        </div>
      \`;
    }

    async function loadTrajectoryForDetail(requestId) {
      const loadingEl = document.getElementById("trajectory-loading");
      const containerEl = document.getElementById("trajectory-container");
      
      if (!loadingEl || !containerEl) return;
      
      loadingEl.style.display = "block";
      loadingEl.textContent = "Loading raw prompts from system trajectory...";
      containerEl.style.display = "none";
      
      try {
        const res = await fetch(\`/api/trajectory?request_id=\${requestId}\`);
        if (!res.ok) {
          throw new Error(await res.text() || "Failed to load trajectory");
        }
        const data = await res.json();
        
        document.getElementById("trajectory-summary").innerHTML = renderTrajectorySummary(data);
        document.getElementById("system-prompt-code").textContent = data.systemPrompt || "No system prompt compiled.";
        document.getElementById("user-prompt-code").textContent = data.prompt || "No user prompt compiled.";
        document.getElementById("messages-code").textContent = data.messagesSnapshot ? JSON.stringify(data.messagesSnapshot, null, 2) : "No message snapshot available.";
        
        loadingEl.style.display = "none";
        containerEl.style.display = "flex";
      } catch (err) {
        loadingEl.textContent = \`Could not load trajectory: \${err.message}\`;
      }
    }

    // Auto-refresh interval
    let autoRefreshTimer = null;

    document.addEventListener("DOMContentLoaded", () => {
      // Tab switcher
      const tabs = document.querySelectorAll(".tab");
      tabs.forEach(tab => {
        tab.addEventListener("click", () => {
          tabs.forEach(t => t.classList.remove("active"));
          tab.classList.add("active");
          
          document.querySelectorAll("main").forEach(m => m.classList.remove("active"));
          const target = document.getElementById("tab-" + tab.dataset.target);
          if (target) target.classList.add("active");
          
          renderTabPage(tab.dataset.target);
        });
      });

      // Filter switcher
      const filterBtns = document.querySelectorAll(".filter-btn");
      filterBtns.forEach(btn => {
        btn.addEventListener("click", () => {
          filterBtns.forEach(b => b.classList.remove("active"));
          btn.classList.add("active");
          selectedFilter = btn.dataset.filter;
          renderRequestsList();
        });
      });

      // Auto refresh setup
      const refreshCheckbox = document.getElementById("auto-refresh");
      refreshCheckbox.addEventListener("change", (e) => {
        if (e.target.checked) {
          startAutoRefresh();
        } else {
          stopAutoRefresh();
        }
      });

      fetchData();
      startAutoRefresh();
    });

    function startAutoRefresh() {
      stopAutoRefresh();
      autoRefreshTimer = setInterval(() => {
        fetchData(true);
      }, 5000);
    }

    function stopAutoRefresh() {
      if (autoRefreshTimer) {
        clearInterval(autoRefreshTimer);
        autoRefreshTimer = null;
      }
    }

    async function fetchData(silent = false) {
      if (!silent) {
        document.getElementById("loading").style.display = "flex";
      }
      try {
        const res = await fetch("/api/traces");
        if (!res.ok) throw new Error("Failed to fetch api/traces");
        const data = await res.json();
        globalTraces = data || [];
        
        updateKPIs();
        renderRequestsList();
        
        // Render currently active tab page
        const activeTab = document.querySelector(".tab.active").dataset.target;
        renderTabPage(activeTab);
      } catch (err) {
        console.error("Dashboard error:", err);
      } finally {
        document.getElementById("loading").style.display = "none";
      }
    }

    function updateKPIs() {
      document.getElementById("kpi-total-req").textContent = globalTraces.length;
      
      if (globalTraces.length === 0) {
        document.getElementById("kpi-avg-latency").textContent = "0ms";
        document.getElementById("kpi-error-rate").textContent = "0%";
        document.getElementById("kpi-slow-req").textContent = 0;
        return;
      }

      let totalLatency = 0;
      let errors = 0;
      let slow = 0;

      globalTraces.forEach(t => {
        totalLatency += (t.metrics?.request_latency_ms || t.timing?.total_observed_ms || 0);
        if (t.metrics?.success === false || t.success === false) {
          errors++;
        }
        if (t.level === "slow" || t.metrics?.level === "slow") {
          slow++;
        }
      });

      const avgLatency = Math.round(totalLatency / globalTraces.length);
      const errorRate = Math.round((errors / globalTraces.length) * 100);

      document.getElementById("kpi-avg-latency").textContent = avgLatency + "ms";
      document.getElementById("kpi-error-rate").textContent = errorRate + "%";
      document.getElementById("kpi-slow-req").textContent = slow;
    }

    function renderRequestsList() {
      const container = document.getElementById("requests-list-container");
      container.innerHTML = "";

      let filtered = globalTraces;
      if (selectedFilter !== "all") {
        filtered = globalTraces.filter(t => t.level === selectedFilter || t.metrics?.level === selectedFilter);
      }

      document.getElementById("request-count-label").textContent = \`\${filtered.length} filtered / \${globalTraces.length} total\`;

      if (filtered.length === 0) {
        container.innerHTML = '<div style="padding:2rem; text-align:center; color:var(--text-muted);">No requests match the filter.</div>';
        return;
      }

      filtered.forEach(t => {
        const item = document.createElement("div");
        item.className = "list-item";
        if (t.request_id === selectedTraceId) {
          item.classList.add("selected");
        }

        const date = t.timestamp ? new Date(t.timestamp) : new Date(t.started_at);
        const timeStr = date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
        
        const latency = t.metrics?.request_latency_ms ?? t.timing?.total_observed_ms ?? 0;
        const level = t.metrics?.level ?? t.level ?? "info";
        const toolCount = t.metrics?.tool_count ?? (t.tool_calls || []).length;
        
        // Find user query message
        const lastMsg = t.user_message || (t.tool_calls?.[0]?.params?.chat_id ? 'Tool execution details' : '');
        
        item.innerHTML = \`
          <div class="item-top">
            <span class="item-id">\${t.request_id.substring(0, 16)}</span>
            <span class="badge \${level}">\${level}</span>
          </div>
          <div class="item-bot">\${lastMsg || 'Telegram interaction'}</div>
          <div class="item-mid">
            <span>\${timeStr} | chat: \${(t.chat_id || 'unknown').replace('telegram:', '')}</span>
            <span style="font-weight:600; color:var(--text-main)">\${latency}ms | \${toolCount} tools</span>
          </div>
        \`;

        item.addEventListener("click", () => {
          selectedTraceId = t.request_id;
          document.querySelectorAll(".list-item").forEach(el => el.classList.remove("selected"));
          item.classList.add("selected");
          renderRequestDetail(t);
        });

        container.appendChild(item);
      });

      // Keep details panel refreshed if active
      if (selectedTraceId) {
        const current = globalTraces.find(t => t.request_id === selectedTraceId);
        if (current) {
          renderRequestDetail(current);
        }
      }
    }

    function renderRequestDetail(trace) {
      const container = document.getElementById("request-detail-container");
      
      const total = trace.timing?.total_observed_ms || trace.metrics?.request_latency_ms || 0;
      const ctxLoad = trace.timing?.context_loading_ms || 0;
      const memRetr = trace.timing?.memory_retrieval_ms || 0;
      const calls = trace.tool_calls || [];
      const toolDurationSum = calls.reduce((sum, call) => sum + (call.duration_ms || 0), 0);
      const toolExec = trace.timing?.tool_execution_ms || trace.metrics?.tool_latency_ms || toolDurationSum || 0;
      
      const derivedInf = trace.timing?.llm_inference_ms !== null 
        ? trace.timing.llm_inference_ms 
        : Math.max(0, total - (ctxLoad + memRetr + toolExec));

      const ctxPercent = total > 0 ? Math.round((ctxLoad / total) * 100) : 0;
      const memPercent = total > 0 ? Math.round((memRetr / total) * 100) : 0;
      const toolPercent = total > 0 ? Math.round((toolExec / total) * 100) : 0;
      const infPercent = total > 0 ? Math.round((derivedInf / total) * 100) : 0;

      const dateStr = new Date(trace.started_at || trace.timestamp).toLocaleString();
      const statusLevel = trace.level || trace.metrics?.level || "info";

      // Tools execution
      let toolsHtml = '';
      if (calls.length === 0) {
        toolsHtml = '<p style="color:var(--text-muted); font-size:0.9rem;">No tools executed for this request.</p>';
      } else {
        toolsHtml = '<div class="detail-tools-list">';
        calls.forEach(c => {
          const succColor = c.success ? 'var(--accent-green)' : 'var(--accent-red)';
          const succText = c.success ? 'Success' : 'Failed';
          toolsHtml += \`
            <div class="detail-tool-item">
              <div>
                <span class="detail-tool-name">\${c.tool}</span>
                <span style="font-size:0.75rem; color:\${succColor}; margin-left:0.5rem; font-weight:600;">\${succText}</span>
              </div>
              <span class="detail-tool-latency">\${c.duration_ms || 0}ms</span>
            </div>
          \`;
        });
        toolsHtml += '</div>';
      }

      // Memory loaded vs used
      const memLoaded = trace.memory?.memory_loaded || trace.metrics?.memory_loaded || (trace.memory?.retrieved || []).length || 0;
      const memUsed = trace.memory?.memory_used || trace.metrics?.memory_used || 0;
      const ratio = memLoaded > 0 ? Math.round((memUsed / memLoaded) * 100) : 0;

      container.innerHTML = \`
        <div class="pane-header">
          <h2>Request Details</h2>
          <span class="badge \${statusLevel}">\${statusLevel}</span>
        </div>
        <div class="detail-content">
          <div>
            <div class="detail-section-title">Request Metadata</div>
            <div class="meta-grid">
              <div class="meta-item">
                <span class="kpi-label">Trace Request ID</span>
                <span class="meta-val">\${trace.request_id}</span>
              </div>
              <div class="meta-item">
                <span class="kpi-label">Timestamp</span>
                <span class="meta-val">\${dateStr}</span>
              </div>
              <div class="meta-item">
                <span class="kpi-label">Chat ID</span>
                <span class="meta-val">\${trace.chat_id || 'unknown'}</span>
              </div>
              <div class="meta-item">
                <span class="kpi-label">Sender ID</span>
                <span class="meta-val">\${trace.sender_id || 'unknown'}</span>
              </div>
            </div>
          </div>

          <div>
            <div class="detail-section-title">Observed Latency Waterfall</div>
            <div class="waterfall">
              <div class="waterfall-bar-row">
                <span class="waterfall-label">Context Loading</span>
                <div class="waterfall-visual">
                  <div class="waterfall-fill ctx" style="width: \${ctxPercent}%">\${ctxPercent}%</div>
                </div>
                <span class="waterfall-value">\${ctxLoad}ms</span>
              </div>
              
              <div class="waterfall-bar-row">
                <span class="waterfall-label">Memory Retrieval</span>
                <div class="waterfall-visual">
                  <div class="waterfall-fill mem" style="width: \${memPercent}%">\${memPercent}%</div>
                </div>
                <span class="waterfall-value">\${memRetr}ms</span>
              </div>

              <div class="waterfall-bar-row">
                <span class="waterfall-label">Tool Execution</span>
                <div class="waterfall-visual">
                  <div class="waterfall-fill tool" style="width: \${toolPercent}%">\${toolPercent}%</div>
                </div>
                <span class="waterfall-value">\${toolExec}ms</span>
              </div>

              <div class="waterfall-bar-row">
                <span class="waterfall-label">Post-tool Model/Delivery (Derived)</span>
                <div class="waterfall-visual">
                  <div class="waterfall-fill inf" style="width: \${infPercent}%">\${infPercent}%</div>
                </div>
                <span class="waterfall-value">\${derivedInf}ms</span>
              </div>
              
              <div style="border-top:1px solid var(--border-color); margin-top:0.5rem; padding-top:0.5rem; display:flex; justify-content:space-between; font-weight:700;">
                <span>Total Latency</span>
                <span style="font-family:monospace; color:var(--accent-blue)">\${total}ms</span>
              </div>
            </div>
          </div>

          <div class="grid-2x2" style="grid-template-columns: 1fr 1fr; gap:1rem;">
            <div class="card" style="padding:1rem;">
              <h4 style="font-family:var(--font-outfit); font-size:1rem; margin-bottom:0.5rem;">Memory Retrieval Effectiveness</h4>
              <p style="font-size:0.85rem; color:var(--text-muted); margin-bottom:0.5rem;">Loaded vs. Used</p>
              <div style="display:flex; align-items:center; gap:1rem;">
                <span style="font-size:1.75rem; font-weight:700; font-family:var(--font-outfit)">\${memUsed} / \${memLoaded}</span>
                <span class="badge info" style="background-color:rgba(16,185,129,0.1); color:var(--accent-green)">\${ratio}% effective</span>
              </div>
            </div>
            <div class="card" style="padding:1rem;">
              <h4 style="font-family:var(--font-outfit); font-size:1rem; margin-bottom:0.5rem;">Plugin Context Bytes</h4>
              <p style="font-size:0.85rem; color:var(--text-muted); margin-bottom:0.5rem;">Tool payload + loaded context only</p>
              <div style="display:flex; align-items:center; gap:1rem;">
                <span style="font-size:1.75rem; font-weight:700; font-family:var(--font-outfit)">\${trace.metrics?.memory_bytes || (trace.context_sources || []).reduce((sum,s)=>sum+s.bytes,0)} B</span>
              </div>
            </div>
          </div>

          <div>
            <div class="detail-section-title">Executed Tools Details</div>
            \${toolsHtml}
          </div>

          <div>
            <div class="detail-section-title">Model Prompt Details (From Telemetry Trajectory)</div>
            <div id="trajectory-loading" style="color:var(--text-muted); font-size:0.9rem;">Loading raw prompts from system trajectory...</div>
            <div id="trajectory-container" style="display:none; flex-direction:column; gap:0.75rem;">
              <div id="trajectory-summary"></div>
              <div>
                <button class="btn" onclick="toggleVisibility('system-prompt-pre')" style="margin-bottom:0.5rem; font-size:0.85rem; padding:0.35rem 0.75rem;">Toggle System Prompt</button>
                <pre id="system-prompt-pre" style="display:none; max-height:400px; overflow-y:auto; background-color:rgba(0,0,0,0.3); border:1px solid var(--border-color); padding:0.75rem; border-radius:6px; font-size:0.85rem; font-family:monospace; white-space:pre-wrap; word-break:break-all;"><code id="system-prompt-code"></code></pre>
              </div>
              <div>
                <button class="btn" onclick="toggleVisibility('user-prompt-pre')" style="margin-bottom:0.5rem; font-size:0.85rem; padding:0.35rem 0.75rem;">Toggle Compiled User Context & Prompt</button>
                <pre id="user-prompt-pre" style="display:none; max-height:400px; overflow-y:auto; background-color:rgba(0,0,0,0.3); border:1px solid var(--border-color); padding:0.75rem; border-radius:6px; font-size:0.85rem; font-family:monospace; white-space:pre-wrap; word-break:break-all;"><code id="user-prompt-code"></code></pre>
              </div>
              <div>
                <button class="btn" onclick="toggleVisibility('messages-pre')" style="margin-bottom:0.5rem; font-size:0.85rem; padding:0.35rem 0.75rem;">Toggle Turn Message History</button>
                <pre id="messages-pre" style="display:none; max-height:400px; overflow-y:auto; background-color:rgba(0,0,0,0.3); border:1px solid var(--border-color); padding:0.75rem; border-radius:6px; font-size:0.85rem; font-family:monospace; white-space:pre-wrap; word-break:break-all;"><code id="messages-code"></code></pre>
              </div>
            </div>
          </div>

          <div>
            <div class="detail-section-title">Raw Request JSON Dump</div>
            <pre><code>\${JSON.stringify(trace, null, 2)}</code></pre>
          </div>
        </div>
      \`;

      setTimeout(() => loadTrajectoryForDetail(trace.request_id), 50);
    }

    function renderTabPage(tab) {
      if (globalTraces.length === 0) return;

      if (tab === "tools") {
        renderToolsTab();
      } else if (tab === "prompts") {
        renderPromptsTab();
      } else if (tab === "memory") {
        renderMemoryTab();
      }
    }

    function renderToolsTab() {
      const toolMap = new Map();
      
      globalTraces.forEach(t => {
        const calls = t.tool_calls || [];
        calls.forEach(c => {
          if (!toolMap.has(c.tool)) {
            toolMap.set(c.tool, { count: 0, success: 0, totalLatency: 0, maxLatency: 0 });
          }
          const data = toolMap.get(c.tool);
          data.count++;
          if (c.success !== false) data.success++;
          const duration = c.duration_ms || 0;
          data.totalLatency += duration;
          if (duration > data.maxLatency) data.maxLatency = duration;
        });
      });

      const tbody = document.getElementById("tool-performance-table-body");
      tbody.innerHTML = "";
      
      if (toolMap.size === 0) {
        tbody.innerHTML = '<tr><td colspan="5" style="text-align:center; padding:2rem; color:var(--text-muted);">No tool calls have been logged.</td></tr>';
        document.getElementById("tool-latency-chart").innerHTML = '<p style="color:var(--text-muted)">No tool metrics available</p>';
        return;
      }

      const toolsDataList = [];
      toolMap.forEach((val, key) => {
        const avg = Math.round(val.totalLatency / val.count);
        const rate = Math.round((val.success / val.count) * 100);
        toolsDataList.push({ name: key, ...val, avg, rate });

        const row = document.createElement("tr");
        row.innerHTML = \`
          <td style="font-family:monospace; font-weight:700; color:var(--accent-blue)">\${key}</td>
          <td>\${val.count}</td>
          <td><span class="badge info" style="background-color:rgba(16,185,129,0.15); color:var(--accent-green)">\${rate}%</span></td>
          <td style="font-family:monospace; font-weight:600;">\${avg}ms</td>
          <td style="font-family:monospace;">\${val.maxLatency}ms</td>
        \`;
        tbody.appendChild(row);
      });

      // Render simple horizontal bar chart via SVG
      let svgContent = \`<svg width="100%" height="\${Math.max(200, toolsDataList.length * 50)}" style="background:transparent;">\`;
      
      // Find max avg latency to normalize bar widths
      const maxAvg = Math.max(...toolsDataList.map(t => t.avg));
      
      toolsDataList.forEach((t, i) => {
        const y = 30 + i * 50;
        const barWidth = maxAvg > 0 ? (t.avg / maxAvg) * 50 : 0; // percent of width (max 50% for labels)
        
        svgContent += \`
          <text x="10" y="\${y + 15}" fill="var(--text-muted)" font-family="monospace" font-size="12" font-weight="bold">\${t.name}</text>
          <rect x="200" y="\${y}" width="\${barWidth}%" height="20" fill="url(#tool-gradient)" rx="4"/>
          <text x="210" y="\${y + 15}" fill="#fff" font-family="monospace" font-size="11" font-weight="bold">\${t.avg}ms</text>
        \`;
      });
      
      svgContent += \`
        <defs>
          <linearGradient id="tool-gradient" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stop-color="#3b82f6"/>
            <stop offset="100%" stop-color="#6366f1"/>
          </linearGradient>
        </defs>
      </svg>\`;
      
      document.getElementById("tool-latency-chart").innerHTML = svgContent;
    }

    async function renderPromptsTab() {
      // 1. Core context budget files
      const tbody = document.getElementById("budget-report-table-body");
      tbody.innerHTML = '<tr><td colspan="4" style="text-align:center; padding:1rem;">Loading budget report...</td></tr>';
      
      try {
        const res = await fetch("/api/budget");
        if (!res.ok) throw new Error("Failed to fetch budget");
        const budgetReport = await res.json();
        
        tbody.innerHTML = "";
        Object.entries(budgetReport).forEach(([filename, measure]) => {
          const row = document.createElement("tr");
          row.innerHTML = \`
            <td style="font-weight:600; color:var(--accent-indigo)">\${filename}</td>
            <td>\${measure.chars || 0}</td>
            <td>\${measure.bytes || 0} bytes</td>
            <td style="font-family:monospace; font-weight:700;">\${measure.token_estimate || 0}</td>
          \`;
          tbody.appendChild(row);
        });
      } catch (err) {
        tbody.innerHTML = '<tr><td colspan="4" style="text-align:center; padding:2rem; color:var(--text-muted);">No context budget reports logged yet. Send a request that loads files.</td></tr>';
      }

      // 2. prompt size over time SVG chart
      const chartPoints = globalTraces.slice().reverse().map((t, idx) => {
        const tokens = t.metrics?.prompt_tokens_estimate ?? 0;
        return { x: idx, y: tokens };
      });

      if (chartPoints.length === 0) {
        document.getElementById("prompt-size-chart").innerHTML = '<p style="color:var(--text-muted)">No data</p>';
        return;
      }

      const maxTokens = Math.max(...chartPoints.map(p => p.y), 1000);
      const width = 600;
      const height = 250;
      const padding = 40;

      let polylinePoints = '';
      chartPoints.forEach(p => {
        const px = padding + (p.x / Math.max(chartPoints.length - 1, 1)) * (width - padding * 2);
        const py = height - padding - (p.y / maxTokens) * (height - padding * 2);
        polylinePoints += \`\${px},\${py} \`;
      });

      let svg = \`<svg width="100%" height="100%" viewBox="0 0 \${width} \${height}" style="background:transparent;">\`;
      
      // Axes
      svg += \`<line x1="\${padding}" y1="\${height - padding}" x2="\${width - padding}" y2="\${height - padding}" stroke="var(--border-color)" stroke-width="2"/>\`;
      svg += \`<line x1="\${padding}" y1="\${padding}" x2="\${padding}" y2="\${height - padding}" stroke="var(--border-color)" stroke-width="2"/>\`;
      
      // Grid lines
      for (let i = 1; i <= 4; i++) {
        const y = padding + (i / 5) * (height - padding * 2);
        const val = Math.round(maxTokens * (1 - (i / 5)));
        svg += \`<line x1="\${padding}" y1="\${y}" x2="\${width - padding}" y2="\${y}" stroke="var(--border-color)" stroke-dasharray="4" opacity="0.3"/>\`;
        svg += \`<text x="5" y="\${y + 4}" fill="var(--text-muted)" font-size="10" font-family="monospace">\${val}t</text>\`;
      }
      
      // Data line
      svg += \`<polyline fill="none" stroke="var(--accent-indigo)" stroke-width="3" points="\${polylinePoints}"/>\`;
      
      // Dots
      chartPoints.forEach(p => {
        const px = padding + (p.x / Math.max(chartPoints.length - 1, 1)) * (width - padding * 2);
        const py = height - padding - (p.y / maxTokens) * (height - padding * 2);
        svg += \`<circle cx="\${px}" cy="\${py}" r="4" fill="var(--text-main)" stroke="var(--accent-indigo)" stroke-width="2"/>\`;
      });

      svg += \`</svg>\`;
      document.getElementById("prompt-size-chart").innerHTML = svg;

      // 3. Context source distributions
      // Pick latest trace context sources
      const latestTrace = globalTraces[0];
      const sources = latestTrace?.context_sources || [];
      const sourceMap = new Map();
      sources.forEach(s => {
        sourceMap.set(s.name, s.token_estimate || 0);
      });

      if (sourceMap.size === 0) {
        document.getElementById("prompt-distribution-chart").innerHTML = '<p style="color:var(--text-muted)">No context sources found in latest trace</p>';
        return;
      }

      // Render horizontal bar chart of sources
      let barSvg = \`<svg width="100%" height="100%" style="background:transparent; min-height:220px;">\`;
      const maxSourceTokens = Math.max(...Array.from(sourceMap.values()), 1);
      
      let index = 0;
      sourceMap.forEach((tokens, name) => {
        const y = 20 + index * 35;
        const wPercent = (tokens / maxSourceTokens) * 60; // max 60% width
        barSvg += \`
          <text x="10" y="\${y + 15}" fill="var(--text-muted)" font-family="monospace" font-size="11" font-weight="bold">\${name.substring(0, 24)}</text>
          <rect x="180" y="\${y}" width="\${wPercent}%" height="16" fill="var(--accent-blue)" rx="3"/>
          <text x="\${190 + (tokens / maxSourceTokens) * 150}" y="\${y + 13}" fill="var(--text-main)" font-family="monospace" font-size="10" font-weight="bold">\${tokens}t</text>
        \`;
        index++;
      });
      
      barSvg += \`</svg>\`;
      document.getElementById("prompt-distribution-chart").innerHTML = barSvg;
    }

    function renderMemoryTab() {
      const tbody = document.getElementById("memory-quality-table-body");
      tbody.innerHTML = "";

      const traceWithMemory = globalTraces.filter(t => t.memory);
      
      if (traceWithMemory.length === 0) {
        tbody.innerHTML = '<tr><td colspan="6" style="text-align:center; padding:2rem; color:var(--text-muted);">No memory metrics logged.</td></tr>';
        document.getElementById("memory-efficiency-chart").innerHTML = '<p style="color:var(--text-muted)">No memory efficiency data</p>';
        return;
      }

      const efficiencyPoints = [];

      traceWithMemory.forEach((t, idx) => {
        const loaded = t.memory?.memory_loaded || t.metrics?.memory_loaded || 0;
        const used = t.memory?.memory_used || t.metrics?.memory_used || 0;
        const ratio = loaded > 0 ? Math.round((used / loaded) * 100) : 0;
        const skipped = t.memory?.skipped?.length || t.metrics?.skipped_count || 0;
        const time = t.timestamp ? new Date(t.timestamp).toLocaleTimeString() : new Date(t.started_at).toLocaleTimeString();
        
        efficiencyPoints.push({ x: idx, ratio });

        const row = document.createElement("tr");
        row.innerHTML = \`
          <td style="font-family:monospace; font-weight:600; color:var(--accent-blue)">\${t.request_id.substring(0, 16)}</td>
          <td>\${time}</td>
          <td>\${loaded}</td>
          <td>\${used}</td>
          <td><span class="badge info" style="background-color:rgba(16,185,129,0.15); color:var(--accent-green)">\${ratio}%</span></td>
          <td>\${skipped}</td>
        \`;
        tbody.appendChild(row);
      });

      // Render line/bar chart for Memory Effectiveness Ratio over time
      const width = 600;
      const height = 250;
      const padding = 40;
      
      let svg = \`<svg width="100%" height="100%" viewBox="0 0 \${width} \${height}" style="background:transparent;">\`;
      
      // Axes
      svg += \`<line x1="\${padding}" y1="\${height - padding}" x2="\${width - padding}" y2="\${height - padding}" stroke="var(--border-color)" stroke-width="2"/>\`;
      svg += \`<line x1="\${padding}" y1="\${padding}" x2="\${padding}" y2="\${height - padding}" stroke="var(--border-color)" stroke-width="2"/>\`;
      
      // Y-axis grid lines (percentages)
      for (let i = 1; i <= 4; i++) {
        const y = padding + (i / 5) * (height - padding * 2);
        const val = 100 - i * 20;
        svg += \`<line x1="\${padding}" y1="\${y}" x2="\${width - padding}" y2="\${y}" stroke="var(--border-color)" stroke-dasharray="4" opacity="0.3"/>\`;
        svg += \`<text x="10" y="\${y + 4}" fill="var(--text-muted)" font-size="10" font-family="monospace">\text\${val}%</text>\`;
      }
      
      let polylinePoints = '';
      efficiencyPoints.reverse().forEach((p, idx) => {
        const px = padding + (idx / Math.max(efficiencyPoints.length - 1, 1)) * (width - padding * 2);
        const py = height - padding - (p.ratio / 100) * (height - padding * 2);
        polylinePoints += \`\${px},\${py} \`;
      });
      
      if (polylinePoints) {
        svg += \`<polyline fill="none" stroke="var(--accent-green)" stroke-width="3" points="\${polylinePoints}"/>\`;
      }
      
      efficiencyPoints.forEach((p, idx) => {
        const px = padding + (idx / Math.max(efficiencyPoints.length - 1, 1)) * (width - padding * 2);
        const py = height - padding - (p.ratio / 100) * (height - padding * 2);
        svg += \`<circle cx="\${px}" cy="\${py}" r="4" fill="var(--text-main)" stroke="var(--accent-green)" stroke-width="2"/>\`;
      });
      
      svg += \`</svg>\`;
      document.getElementById("memory-efficiency-chart").innerHTML = svg;
    }
  </script>
</body>
</html>
`;

const server = createServer((req, res) => {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");

  if (req.method === "OPTIONS") {
    res.writeHead(204);
    res.end();
    return;
  }

  if (req.method === "GET" && req.url === "/api/traces") {
    const traces = getAllTraces();
    res.writeHead(200, { "Content-Type": "application/json" });
    res.end(JSON.stringify(traces));
    return;
  }

  if (req.method === "GET" && req.url.startsWith("/api/trajectory")) {
    try {
      const urlObj = new URL(req.url, `http://localhost:${PORT}`);
      const requestId = urlObj.searchParams.get("request_id");
      
      if (!requestId) {
        res.writeHead(400, { "Content-Type": "application/json" });
        res.end(JSON.stringify({ error: "Missing request_id parameter" }));
        return;
      }

      const traces = getAllTraces();
      const trace = traces.find(t => t.request_id === requestId);
      if (!trace) {
        res.writeHead(404, { "Content-Type": "application/json" });
        res.end(JSON.stringify({ error: "Request trace not found" }));
        return;
      }

      const trajectory = findTrajectoryForRequest(trace.chat_id, trace.started_at);
      if (!trajectory) {
        res.writeHead(404, { "Content-Type": "application/json" });
        res.end(JSON.stringify({ error: "Trajectory file not found for this request" }));
        return;
      }

      res.writeHead(200, { "Content-Type": "application/json" });
      res.end(JSON.stringify(trajectory));
    } catch (err) {
      res.writeHead(500, { "Content-Type": "application/json" });
      res.end(JSON.stringify({ error: err.message }));
    }
    return;
  }

  if (req.method === "GET" && req.url === "/api/budget") {
    const budget = getContextBudgetReport();
    res.writeHead(200, { "Content-Type": "application/json" });
    res.end(JSON.stringify(budget.report));
    return;
  }

  if (req.method === "GET" && (req.url === "/" || req.url === "/index.html")) {
    res.writeHead(200, { "Content-Type": "text/html" });
    res.end(html);
    return;
  }

  res.writeHead(404, { "Content-Type": "text/plain" });
  res.end("Not Found");
});

server.listen(PORT, () => {
  console.log(`Dashboard Server running at http://localhost:${PORT}`);
});
