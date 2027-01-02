#!/usr/bin/env bash
# End-to-end test of the real desktop app on Linux.
# Needs: ffmpeg, xvfb, webkit2gtk-driver, libheif-examples + libheif-plugin-x265, python3-pil, Playwright's Chromium (for fixture PDFs),
#        and `cargo install tauri-driver --locked`.
# Usage: tests/e2e/run.sh [screenshot-dir]   (default: docs/screenshots)
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
E2E="$ROOT/tests/e2e"
WORK="$(mktemp -d)"
SHOTS="${1:-$ROOT/docs/screenshots}"
mkdir -p "$SHOTS"

(cd "$E2E" && [ -d node_modules ] || npm install --no-audit --no-fund --silent)
python3 "$E2E/fixtures.py" "$WORK/fx"
node "$E2E/pdfs.cjs" "$WORK/fx"

# custom-protocol embeds the built interface instead of loading the dev server.
if [ "${SKIP_BUILD:-}" != 1 ]; then (cd "$ROOT" && npm run build --silent && cargo build -p fam-jam-utility-bam --features tauri/custom-protocol --quiet); fi

export DISPLAY=:99
Xvfb :99 -screen 0 "${SCREEN:-1440x900x24}" >/dev/null 2>&1 & XVFB=$!
mkdir -p "$WORK/home/.config"
ln -s "$WORK/fx/Pictures" "$WORK/home/Pictures"
echo 'XDG_PICTURES_DIR="$HOME/Pictures"' >"$WORK/home/.config/user-dirs.dirs"
# GitHub's machines set XDG_CONFIG_HOME, which would hide the Pictures folder named above.
HOME="$WORK/home" XDG_CONFIG_HOME="$WORK/home/.config" tauri-driver --port 4444 >"$WORK/driver.log" 2>&1 & DRIVER=$!
trap 'kill $DRIVER $XVFB 2>/dev/null || true; rm -rf "$WORK"' EXIT
sleep 2

APP="$ROOT/target/debug/fam-jam-utility-bam" FX="$WORK/fx" SHOTS="$SHOTS" node "$E2E/e2e.cjs"
