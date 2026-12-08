#!/usr/bin/env bash
# Takes the screenshots of the README on the emulator that android-emulator-runner has started, with the app and the Metro
# server of the runner already running and the API in demo mode (see run-e2e.sh, which calls this before it stops the API).
# The story and the token are picked from the API's own data, so no id is written here and a new recording needs no change:
#   the story  the feed item of a liquid stock whose token has a multiplier (the chart and the multiplier line show)
#   the token  the largest holding of the recorded wallet
# The status bar is the demo status bar of Android (a fixed clock, a full battery), so the images do not carry the time of
# the run. The images are in readme-screenshots/, 1080x2400 (Pixel 8), named 01 to 07 in the order of the README.
#   API_PORT  the port of the API (default 8787)
set -euo pipefail

root="$(git rev-parse --show-toplevel)"
cd "$root"
export PATH="$HOME/.maestro/bin:$PATH"
api="http://127.0.0.1:${API_PORT:-8787}"
out="$root/readme-screenshots"
report="$root/e2e-report/readme"
expected=7

story=$(curl -fsS "$api/after-hours" | jq -r '
  [.items[] | select(.token.priceUsd != null and .token.multiplier != 1 and (.thinLiquidity | not))]
  | sort_by(-.token.liquidityUsd) | .[0].id // empty')
wallet=$(jq -r .wallet apps/api/fixtures/portfolio/wallet.json)
token=$(curl -fsS "$api/portfolio/$wallet" | jq -r '.holdings | sort_by(-.valueUsd) | .[0].mint // empty')
if [ -z "$story" ] || [ -z "$token" ]; then
  echo "no story with a multiplier token (story='$story') or no holding (token='$token') in the demo data" >&2
  exit 1
fi
echo "story $story, token $token"
# The recording must be of a closed market (#113); a run on an older recording still proves the flow, but not the images.
if [ "$(curl -fsS "$api/after-hours" | jq '[.items[] | select(.market.isOpen)] | length')" -gt 0 ]; then
  echo "::warning::the recording has rows with the market open: do not use these images for the README"
fi

demo() {
  adb shell am broadcast -a com.android.systemui.demo "$@" > /dev/null || true
}
adb shell settings put global sysui_demo_allowed 1 || true
demo -e command enter
demo -e command clock -e hhmm 0941
demo -e command battery -e level 100 -e plugged false
demo -e command network -e wifi show -e level 4
demo -e command network -e mobile show -e datatype none -e level 4
demo -e command notifications -e visible false
leave_demo() {
  demo -e command exit
}
trap leave_demo EXIT

rm -rf "$out" "$report"
mkdir -p "$out" "$report"
status=0
maestro test -e STORY_ID="$story" -e TOKEN_MINT="$token" --test-output-dir "$report" \
  apps/mobile/.maestro/readme/readme-screenshots.yaml || status=$?

find "$report" -path '*takeScreenshot/*.png' -exec cp {} "$out/" \;
count=$(find "$out" -name '*.png' | wc -l)
if [ "$count" -ne "$expected" ]; then
  echo "$count screenshots, $expected expected" >&2
  status=1
fi
exit "$status"
