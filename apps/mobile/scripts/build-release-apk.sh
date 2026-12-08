#!/usr/bin/env bash
# Builds a release APK signed with your own keystore. Run it from anywhere; it needs Node, the Android SDK and a JDK.
#
#   EXPO_PUBLIC_API_URL        https URL of the deployed apps/api
#   ANGLER_KEYSTORE_FILE       path of the keystore (.jks)
#   ANGLER_KEYSTORE_PASSWORD   password of the keystore
#   ANGLER_KEY_ALIAS           alias of the key in the keystore
#   ANGLER_KEY_PASSWORD        password of the key
#   ANDROID_ABI                optional: build for another ABI than the app.json default (x86_64 for an emulator)
#
# The keystore settings are read by Gradle from the environment (see plugins/with-release-signing.js); nothing is
# written to disk, and this script never prints them.
set -euo pipefail

cd "$(dirname "${BASH_SOURCE[0]}")/.."

missing=()
for name in EXPO_PUBLIC_API_URL ANGLER_KEYSTORE_FILE ANGLER_KEYSTORE_PASSWORD ANGLER_KEY_ALIAS ANGLER_KEY_PASSWORD; do
  [ -n "${!name:-}" ] || missing+=("$name")
done
if [ "${#missing[@]}" -gt 0 ]; then
  echo "error: set ${missing[*]}" >&2
  exit 1
fi

case "$EXPO_PUBLIC_API_URL" in
  https://*) ;;
  *) echo "error: EXPO_PUBLIC_API_URL must start with https:// in a release build" >&2; exit 1 ;;
esac

# Gradle runs inside android/, so a relative path would point somewhere else.
ANGLER_KEYSTORE_FILE="$(realpath -e -- "$ANGLER_KEYSTORE_FILE")" || {
  echo "error: ANGLER_KEYSTORE_FILE does not exist" >&2
  exit 1
}
export ANGLER_KEYSTORE_FILE

# --clean regenerates the git-ignored android/ folder, so that the signing plugin is always applied to a fresh file.
NODE_ENV=production pnpm exec expo prebuild --platform android --clean --no-install
(cd android && ./gradlew assembleRelease --no-daemon ${ANDROID_ABI:+"-PreactNativeArchitectures=$ANDROID_ABI"})

apk=android/app/build/outputs/apk/release/app-release.apk
echo "built $(pwd)/$apk"
