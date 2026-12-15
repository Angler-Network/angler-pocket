#!/usr/bin/env bash
# Opens the Fake Wallet once and waits until its screen is the one in front. Sourced by run-e2e.sh.
#
# The emulator starts from a saved state on a runner that is busy, and for a few seconds the system server can be too slow:
# the launcher shows "not responding", and the Fake Wallet process may be there for a moment, gone the next, and back. A
# check of the process at one instant fails such a start. The check here is the activity that has the focus, read again
# until it is the Fake Wallet, and the launch is repeated when it does not get there.

fakewallet_in_front() {
  local activities
  activities="$(timeout 20 adb shell dumpsys activity activities 2>/dev/null || true)"
  [ -n "$(grep -E "ResumedActivity.*$1" <<<"$activities" || true)" ]
}

# open_fake_wallet <package> [attempts] [seconds to wait for each attempt]
open_fake_wallet() {
  local package="$1" attempts="${2:-3}" wait="${3:-20}" attempt _
  for attempt in $(seq 1 "$attempts"); do
    adb shell monkey -p "$package" -c android.intent.category.LAUNCHER 1 || true
    for _ in $(seq 1 "$wait"); do
      if fakewallet_in_front "$package"; then
        return 0
      fi
      sleep 1
    done
    echo "the Fake Wallet was not in front after $wait s (attempt $attempt of $attempts)" >&2
  done
  adb shell dumpsys window | grep -E "mCurrentFocus|mFocusedApp" >&2 || true
  return 1
}
