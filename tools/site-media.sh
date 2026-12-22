#!/bin/sh
# Copies each template's preview clip and poster into site/templates/, so they are not stored twice in git.
# The pages workflow runs this before it publishes; run it once before previewing the site locally.
set -eu
cd "$(dirname "$0")/.."
mkdir -p site/templates
for dir in templates/*/; do
  id=$(basename "$dir")
  [ -f "$dir/template.json" ] || continue
  cp "$dir/sample.mp4" "site/templates/$id.mp4"
  cp "$dir/sample.jpg" "site/templates/$id.jpg"
done
