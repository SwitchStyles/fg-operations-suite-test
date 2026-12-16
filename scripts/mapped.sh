#!/usr/bin/env bash
set -euo pipefail
node scripts/map-inherited.mjs
node tests/server.mjs > /tmp/suite-mapped-server.log 2>&1 &
server=$!
trap 'kill "$server" 2>/dev/null || true' EXIT
for i in {1..20}; do if curl -fsS http://127.0.0.1:4173/fg-operations-suite-test/ >/dev/null; then break; fi; sleep 1; done
cd ".integrated/$1"
node --test tests/unit.test.mjs
npx playwright test
