#!/usr/bin/env bash
# Copies a reviewable subset of the visual QA matrix (apps/web/visual-qa, git-ignored) into docs/screenshots.
set -euo pipefail
SRC=apps/web/visual-qa; DST=docs/screenshots
rm -rf "$DST"; mkdir -p "$DST"
for theme in dark light; do
  for w in 320 390 768 1024 1280 1440 1920; do cp "$SRC/es-UY/$theme/discover@$w.png" "$DST/es-UY-$theme-discover@$w.png"; done
  for p in landing login dashboard demand-new demand-detail proposal-pending proposal-matched connection admin; do
    for w in 390 1440; do cp "$SRC/es-UY/$theme/$p@$w.png" "$DST/es-UY-$theme-$p@$w.png"; done
  done
done
for l in en-US pt-BR zh-CN; do
  for p in dashboard discover demand-new connection; do cp "$SRC/$l/dark/$p@1440.png" "$DST/$l-dark-$p@1440.png"; cp "$SRC/$l/light/$p@390.png" "$DST/$l-light-$p@390.png"; done
done
echo "curated $(ls "$DST" | wc -l | tr -d ' ') screenshots into $DST"
