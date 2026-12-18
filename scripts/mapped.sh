#!/usr/bin/env bash
set -euo pipefail
if [[ "$1" = prep ]]; then
  node scripts/map-prep.mjs
  node scripts/fixtures.mjs
  cd .integrated/prep
  if [[ -z "${2:-}" || "$2" = chromium ]]; then
    node --test --test-reporter=tap tests/unit.test.mjs tests/afternoon.test.mjs | tee node.log
    grep -Fx '# tests 479' node.log
    grep -Fx '# pass 479' node.log
    grep -Fx '# fail 0' node.log
    grep -Fx '# skipped 0' node.log
  fi
  for browser in ${2:-chromium firefox webkit}; do
    npx playwright test --project="$browser"
    node ../../scripts/check-count.mjs test-results/browser.json 127
    cp test-results/browser.json "browser-$browser.json"
  done
  exit 0
fi
node scripts/map-inherited.mjs
node tests/server.mjs > /tmp/suite-mapped-server.log 2>&1 &
server=$!
trap 'kill "$server" 2>/dev/null || true' EXIT
for i in {1..20}; do if curl -fsS http://127.0.0.1:4173/fg-operations-suite-test/ >/dev/null; then break; fi; sleep 1; done
cd ".integrated/$1"
node --test tests/unit.test.mjs
npx playwright test
