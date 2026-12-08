#!/usr/bin/env bash
# Regenerates the git-ignored android/ folder: expo prebuild --clean, with the icon cache emptied first.
#
# Expo keeps the resized icons in .expo/web/cache and trusts every file it finds there. A prebuild that is killed while
# it writes (a crash, a reset of the machine, a full disk) leaves empty PNG files behind, and every later prebuild then
# fails at the icon step with "Could not find MIME for Buffer <null>" until the folder is removed. The cache holds a few
# dozen small images that take seconds to make again, so this script never reuses it.
#
# Extra arguments go to expo prebuild, for example --no-install.
set -euo pipefail

cd "$(dirname "${BASH_SOURCE[0]}")/.."

rm -rf .expo/web/cache
exec pnpm exec expo prebuild --platform android --clean "$@"
