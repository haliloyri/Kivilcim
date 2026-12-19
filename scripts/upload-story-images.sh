#!/usr/bin/env bash
# Uploads assets/stories/<id>/<id>-<crop>.webp to the public R2 bucket (served at https://img.alborapp.com/stories/...).
# Usage: scripts/upload-story-images.sh [--dry-run]
set -euo pipefail
cd "$(dirname "$0")/.."
rclone copy assets/stories "r2:albor-images/stories" \
  --include "*.webp" \
  --header-upload "Cache-Control: public, max-age=31536000, immutable" \
  --transfers 16 --progress "$@"
