#!/usr/bin/env bash
# Package the client build as a YouTube Playables submission bundle.
#
# Playables expects a ZIP whose root contains index.html plus relative-path
# assets. Certification limits enforced here:
#   - initial bundle  MUST < 30 MiB   (SHOULD < 15 MiB)
#   - individual file MUST < 30 MiB   (SHOULD < 512 KiB)
#   - file count      MUST <= 8000
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
DIST="$ROOT/apps/client/dist"
OUT_DIR="$ROOT/build/playables"
OUT_ZIP="$OUT_DIR/the-world-is-watching.zip"

MUST_BUNDLE=$((30 * 1024 * 1024))
SHOULD_BUNDLE=$((15 * 1024 * 1024))
MUST_FILE=$((30 * 1024 * 1024))
MAX_FILES=8000

[ -d "$DIST" ] || { echo "ERROR: $DIST not found. Run 'npm run build' in apps/client first."; exit 1; }
[ -f "$DIST/index.html" ] || { echo "ERROR: index.html missing from bundle root."; exit 1; }

# Absolute asset references break when served from a nested Playables path.
if grep -qE '(src|href)="/[^/]' "$DIST/index.html"; then
  echo "ERROR: index.html contains absolute asset paths; vite 'base' must be './'."
  exit 1
fi

rm -rf "$OUT_DIR"
mkdir -p "$OUT_DIR"

# Exclude sourcemaps and dotfiles from the shipped bundle.
( cd "$DIST" && zip -q -r -X "$OUT_ZIP" . -x '*.map' -x '.*' -x '*/.*' )

file_count=$(find "$DIST" -type f ! -name '*.map' | wc -l)
zip_size=$(stat -c%s "$OUT_ZIP")
largest=$(find "$DIST" -type f ! -name '*.map' -printf '%s\n' | sort -nr | head -1)

echo "bundle : $OUT_ZIP"
echo "size   : $zip_size bytes ($((zip_size / 1024)) KiB)"
echo "files  : $file_count"
echo "largest: $largest bytes ($((largest / 1024)) KiB)"

fail=0
[ "$zip_size" -lt "$MUST_BUNDLE" ] || { echo "FAIL: bundle >= 30 MiB"; fail=1; }
[ "$file_count" -le "$MAX_FILES" ] || { echo "FAIL: file count > $MAX_FILES"; fail=1; }
[ "$largest" -lt "$MUST_FILE" ]   || { echo "FAIL: a file is >= 30 MiB"; fail=1; }
[ "$zip_size" -lt "$SHOULD_BUNDLE" ] || echo "WARN: bundle >= 15 MiB (SHOULD limit)"

# Secrets / dev-leak scan over the shipped bundle.
if grep -rqE 'localhost|127\.0\.0\.1|BEGIN [A-Z ]*PRIVATE KEY|AIza[0-9A-Za-z_-]{30,}|sk-[A-Za-z0-9]{30,}' "$DIST" --exclude='*.map'; then
  echo "FAIL: bundle contains localhost reference or credential-shaped string."
  fail=1
fi

[ "$fail" -eq 0 ] && echo "PASS: bundle satisfies Playables packaging limits."
exit "$fail"
