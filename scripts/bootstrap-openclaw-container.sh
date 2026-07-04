#!/usr/bin/env bash
set -euo pipefail

PROJECT_ROOT="${TRAVEL_COMPANION_PROJECT_ROOT:-/home/node/.openclaw/workspace/projects/travel-companion}"
PLUGIN_SOURCE="${TRAVEL_CONTEXT_LOADER_SOURCE:-$PROJECT_ROOT/plugins/travel-context-loader}"
PLUGIN_RUNTIME="${TRAVEL_CONTEXT_LOADER_RUNTIME:-/app/local-openclaw-plugins/travel-context-loader}"
STALE_EXTENSION="${TRAVEL_CONTEXT_LOADER_STALE_EXTENSION:-/home/node/.openclaw/extensions/travel-context-loader}"
DISABLED_EXTENSIONS_DIR="${OPENCLAW_DISABLED_EXTENSIONS_DIR:-/home/node/.openclaw/disabled-extensions}"

missing=()
for bin in node npm openclaw curl git python3; do
  if ! command -v "$bin" >/dev/null 2>&1; then
    missing+=("$bin")
  fi
done

if ((${#missing[@]} > 0)); then
  printf 'Missing required binaries: %s\n' "${missing[*]}" >&2
  exit 1
fi

optional_missing=()
for bin in jq rg sqlite3; do
  if ! command -v "$bin" >/dev/null 2>&1; then
    optional_missing+=("$bin")
  fi
done

if ((${#optional_missing[@]} > 0)); then
  printf 'Optional diagnostics binaries missing: %s\n' "${optional_missing[*]}" >&2
fi

if [[ ! -f "$PLUGIN_SOURCE/package.json" || ! -f "$PLUGIN_SOURCE/index.js" ]]; then
  printf 'Travel context loader source is missing or incomplete: %s\n' "$PLUGIN_SOURCE" >&2
  exit 1
fi

if [[ -e "$STALE_EXTENSION" && "$STALE_EXTENSION" != "$PLUGIN_SOURCE" && "$STALE_EXTENSION" != "$PLUGIN_RUNTIME" ]]; then
  mkdir -p "$DISABLED_EXTENSIONS_DIR"
  stale_target="$DISABLED_EXTENSIONS_DIR/travel-context-loader-stale"
  rm -rf "$stale_target"
  mv "$STALE_EXTENSION" "$stale_target"
  printf 'Moved stale Travel Context Loader extension out of scanned path: %s -> %s\n' "$STALE_EXTENSION" "$stale_target"
fi

rm -rf "$PLUGIN_RUNTIME"
mkdir -p "$PLUGIN_RUNTIME"
cp -a "$PLUGIN_SOURCE/." "$PLUGIN_RUNTIME/"

cd "$PLUGIN_RUNTIME"
npm install --omit=dev --no-audit --no-fund
chmod -R go-w "$PLUGIN_RUNTIME" || true

node -e "import('node:sqlite').then(()=>console.log('node:sqlite ok'))"
node -e "import('typebox').then(()=>console.log('typebox ok'))"

openclaw config patch --stdin <<JSON
{
  "plugins": {
    "load": {
      "paths": ["$PLUGIN_RUNTIME"]
    }
  }
}
JSON

openclaw plugins registry --refresh

printf 'Travel Companion container bootstrap complete. Runtime plugin path: %s\n' "$PLUGIN_RUNTIME"
