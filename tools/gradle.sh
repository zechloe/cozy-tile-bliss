#!/bin/bash
# Builds, and puts any compile errors where they can be read from the pull request.
set -o pipefail
gradle "$@" --console=plain 2>&1 | tee "${RUNNER_TEMP:-/tmp}/gradle.log"
r=$?
if [ $r -ne 0 ]; then
  m=$(grep -E "^e:|error:|error |What went wrong|^> |\.java:[0-9]+|\.c:[0-9]+|symbol:|location:" "${RUNNER_TEMP:-/tmp}/gradle.log" | head -50)
  m=${m//'%'/%25}; m=${m//$'\n'/%0A}
  echo "::error title=Build failed::$m"
fi
exit $r
