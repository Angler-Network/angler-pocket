#!/usr/bin/env bash
# Starts the driver of Maestro on the device and waits until it answers. Sourced by run-e2e.sh.
#
# A Maestro command installs its driver on the device and starts it (--reinstall-driver is the default). The first flow
# that comes right after that install can reach the driver before it is listening and then ends after about 3 seconds
# with "Unknown error", with no step run. So the driver is installed and asked for the screen here, until it answers, and
# the first flows are run with --no-reinstall-driver, on the driver that answered.

# wait_for_maestro [attempts] [seconds for one attempt]
wait_for_maestro() {
  local attempts="${1:-5}" seconds="${2:-60}" _
  for _ in $(seq 1 "$attempts"); do
    if timeout "$seconds" maestro hierarchy >/dev/null 2>&1; then
      return 0
    fi
    sleep 2
  done
  echo "Maestro did not reach the device after $attempts attempts" >&2
  return 1
}
