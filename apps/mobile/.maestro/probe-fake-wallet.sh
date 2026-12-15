#!/usr/bin/env bash
# TEMPORARY, removed before the merge: starts the Fake Wallet many times on a loaded emulator, once with the old check
# (the process must exist, read twice) and once with the new check, and counts the failures of each.
set -uo pipefail
root="$(git rev-parse --show-toplevel)"
fakewallet=com.solana.mobilewalletadapter.fakewallet
rounds="${ROUNDS:-40}"
# shellcheck source=open-fake-wallet.sh
. "$root/apps/mobile/.maestro/open-fake-wallet.sh"

adb install -r "$root/fakewallet.apk" >/dev/null

old_open() {
  adb shell monkey -p "$fakewallet" -c android.intent.category.LAUNCHER 1 >/dev/null 2>&1
  for _ in $(seq 1 30); do
    [ -n "$(adb shell pidof "$fakewallet" | tr -d '\r')" ] && break
    sleep 1
  done
  [ -n "$(adb shell pidof "$fakewallet" | tr -d '\r')" ]
}

# Load on the emulator (two busy loops) and on the runner (four), as on a snapshot start that is still settling.
adb shell 'sh -c "while :; do :; done"' &
adb shell 'sh -c "while :; do :; done"' &
for _ in 1 2 3 4; do (while :; do :; done) & done

old_fail=0
new_fail=0
for round in $(seq 1 "$rounds"); do
  adb shell am force-stop "$fakewallet"
  adb shell input keyevent KEYCODE_HOME
  sleep 1
  if ! old_open; then
    old_fail=$((old_fail + 1))
    echo "round $round: OLD check failed"
  fi
  adb shell am force-stop "$fakewallet"
  adb shell input keyevent KEYCODE_HOME
  sleep 1
  if ! open_fake_wallet "$fakewallet" 3 20 >/dev/null 2>&1; then
    new_fail=$((new_fail + 1))
    echo "round $round: NEW check failed"
  fi
done
echo "PROBE fake-wallet rounds=$rounds old_failures=$old_fail new_failures=$new_fail"

# The first flow on a driver that was just installed: once as it was, once after wait_for_maestro. The busy loops stop: a
# Maestro command under that load did not finish in the first try of this probe.
kill $(jobs -p) 2>/dev/null || true
export PATH="$HOME/.maestro/bin:$PATH"
# shellcheck source=wait-for-maestro.sh
. "$root/apps/mobile/.maestro/wait-for-maestro.sh"
m_rounds="${M_ROUNDS:-12}"
m_old_fail=0
m_new_fail=0
for round in $(seq 1 "$m_rounds"); do
  adb uninstall dev.mobile.maestro >/dev/null 2>&1 || true
  adb uninstall dev.mobile.maestro.test >/dev/null 2>&1 || true
  start=$SECONDS
  if ! timeout 150 maestro test "$root/apps/mobile/.maestro/probe-flow.yaml" >"$round-old.log" 2>&1; then
    m_old_fail=$((m_old_fail + 1))
    echo "round $round: OLD first flow failed after $((SECONDS - start)) s: $(grep -a -m1 -iE 'error|unknown|fail' "$round-old.log" | cut -c1-160)"
  fi
  adb uninstall dev.mobile.maestro >/dev/null 2>&1 || true
  adb uninstall dev.mobile.maestro.test >/dev/null 2>&1 || true
  start=$SECONDS
  if ! { wait_for_maestro && timeout 150 maestro test "$root/apps/mobile/.maestro/probe-flow.yaml" >"$round-new.log" 2>&1; }; then
    m_new_fail=$((m_new_fail + 1))
    echo "round $round: NEW first flow failed after $((SECONDS - start)) s: $(grep -a -m1 -iE 'error|unknown|fail' "$round-new.log" | cut -c1-160)"
  fi
done
echo "PROBE maestro-first-flow rounds=$m_rounds old_failures=$m_old_fail new_failures=$m_new_fail"
kill $(jobs -p) 2>/dev/null || true
