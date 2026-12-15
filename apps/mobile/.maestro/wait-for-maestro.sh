#!/usr/bin/env bash
# Waits until Maestro can talk to the device. Sourced by run-e2e.sh.
#
# The first Maestro command installs its driver on the device and starts it; the first flow that follows can reach the
# driver before it is listening and then ends after about 3 seconds with "Unknown error", with no step run. The driver is
# asked for the screen until it answers, so that the first flow starts on a driver that is up.

wait_for_maestro() {
  local limit="${1:-90}" second
  for second in $(seq 1 "$limit"); do
    if maestro hierarchy >/dev/null 2>&1; then
      return 0
    fi
    sleep 1
  done
  echo "Maestro did not reach the device after $limit attempts" >&2
  return 1
}
