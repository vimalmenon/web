#!/usr/bin/env bash
# Build public/vimal-menon.pdf from resume/resume.html.
#
# Why HTML -> Chromium rather than a design tool: the PDF must have a text
# source in the repo, so an edit is a diff instead of a re-upload, and the
# printed text has to be what an ATS parser reads. Ligatures are disabled in
# the CSS - the previous PDF embedded ff/fi glyphs, which breaks keyword
# matching for words like "efficiency" and "certified".
set -euo pipefail

here="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
repo="$(dirname "$here")"
src="$here/resume.html"
out="${1:-$repo/public/vimal-menon.pdf}"

chromium \
  --headless \
  --disable-gpu \
  --no-sandbox \
  --no-pdf-header-footer \
  --run-all-compositor-stages-before-draw \
  --virtual-time-budget=4000 \
  --print-to-pdf="$out" \
  "file://$src" >/dev/null 2>&1

pages=$(pdfinfo "$out" | awk '/^Pages:/ {print $2}')
size=$(stat -c%s "$out")
echo "built $out"
echo "  pages: $pages"
echo "  bytes: $size"

if pdftotext "$out" - | grep -qE '[ﬀﬁﬂﬃﬄ]'; then
  echo "  WARNING: ligature glyphs found in the extracted text — ATS matching may break"
  exit 1
fi
echo "  ligatures: none in extracted text"
