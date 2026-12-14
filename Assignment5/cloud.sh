#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
export PROFILE=${1:?Specify aws or azure}
case "$PROFILE" in
  aws) aws sts get-caller-identity --output json >/dev/null ;;
  azure) az account show --output none ;;
  *) exit 2 ;;
esac
export PORT=8080 HOST=127.0.0.1
if [[ $PROFILE == azure ]]; then export HOST=0.0.0.0; fi
npm install --ignore-scripts --no-audit --no-fund --omit=optional
node demo.js | tee "${PROFILE}-round.json"
exec node server.js
