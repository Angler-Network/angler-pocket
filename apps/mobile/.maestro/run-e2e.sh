#!/usr/bin/env bash
# Runs on the emulator that android-emulator-runner has started: installs the app and the Fake Wallet, runs the Maestro
# flows against the API that the workflow started, then stops the API and runs the flows for a dead server.
#   API_PID   process id of the API (the workflow wrote it; it is the node process itself)
set -euo pipefail

root="$(git rev-parse --show-toplevel)"
cd "$root"
report="$root/e2e-report"
mkdir -p "$report"
export PATH="$HOME/.maestro/bin:$PATH"

fakewallet=com.solana.mobilewalletadapter.fakewallet
api_port="${API_PORT:-8787}"

recordings=/sdcard/e2e-recordings
finish() {
  adb shell pkill -INT screenrecord || true
  sleep 3
  adb pull "$recordings" "$report/video" || true
}
trap finish EXIT

# A small screen recording in pieces (screenrecord stops after 3 minutes), to see what a flow did when it fails.
adb shell mkdir -p "$recordings"
(
  piece=0
  while adb shell screenrecord --size 360x800 --bit-rate 800000 --time-limit 170 "$recordings/$piece.mp4"; do
    piece=$((piece + 1))
  done
) &

# The whole device log, kept while it runs: the buffer of the device is small and a crash is at the start of a flow.
adb logcat -v threadtime > "$report/logcat.txt" 2>&1 &

# The JavaScript console of the app, which the Maestro logs do not carry.
adb logcat -v time ReactNativeJS:V ReactNative:V AndroidRuntime:E DEBUG:E '*:S' > "$report/js.log" 2>&1 &

adb install -r apps/mobile/android/app/build/outputs/apk/debug/app-debug.apk
adb install -r fakewallet.apk
adb reverse tcp:8081 tcp:8081
# Android 13 asks for this at the first notification; a granted permission keeps the flows to the app.
adb shell pm grant network.angler.pocket android.permission.POST_NOTIFICATIONS || true

# The Fake Wallet makes its key when it is opened once. It is waited for, not guessed at: its process must be running.
adb shell monkey -p "$fakewallet" -c android.intent.category.LAUNCHER 1
for _ in $(seq 1 30); do
  [ -n "$(adb shell pidof "$fakewallet" | tr -d '\r')" ] && break
  sleep 1
done
if [ -z "$(adb shell pidof "$fakewallet" | tr -d '\r')" ]; then
  echo "the Fake Wallet did not start" >&2
  adb shell dumpsys window | grep -E "mCurrentFocus|mFocusedApp" >&2 || true
  exit 1
fi
# Its first screen needs a moment to draw before the app goes on top of it.
sleep 3
adb shell input keyevent KEYCODE_HOME

status=0
maestro test --format junit --output "$report/flows.xml" --test-output-dir "$report/flows" apps/mobile/.maestro/flows || status=$?

# The screenshots of the README, from the same app and API; a failure fails the run like any flow.
apps/mobile/.maestro/readme-screenshots.sh || status=$?

# Stopped for real: the flow for a dead server must not find one that is still answering.
kill "$API_PID" || true
for _ in $(seq 1 20); do
  curl -fsS "http://127.0.0.1:$api_port/health" >/dev/null 2>&1 || break
  sleep 1
done
if curl -fsS "http://127.0.0.1:$api_port/health" >/dev/null 2>&1; then
  echo "the API did not stop" >&2
  status=1
else
  maestro test --format junit --output "$report/edge.xml" --test-output-dir "$report/edge" apps/mobile/.maestro/edge || status=$?
fi

exit "$status"
