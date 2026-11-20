#!/usr/bin/env bash
# Rebuild email/tailwind-build.css (committed, like static/css/tailwind-build.css). Run from instances/improvazilla.
set -euo pipefail
cd "$(dirname "$0")/.."
npx tailwindcss -c email/tailwind.config.js -i email/input.css -o email/tailwind-build.css --minify
