#!/usr/bin/env bash
set -euo pipefail
if [[ "$1" = prep ]]; then
  node scripts/map-prep.mjs
  node scripts/fixtures.mjs
  cd .integrated/prep
  if [[ -z "${2:-}" || "$2" = chromium ]]; then
    node --test --test-reporter=tap tests/unit.test.mjs tests/afternoon.test.mjs tests/holiday.test.mjs tests/calendar.test.mjs tests/backup-identity.test.mjs | tee node.log
    grep -Fx '# tests 580' node.log
    grep -Fx '# pass 580' node.log
    grep -Fx '# fail 0' node.log
    grep -Fx '# skipped 0' node.log
  fi
  for browser in ${2:-chromium firefox webkit}; do
    npx playwright test --project="$browser"
    node ../../scripts/check-count.mjs test-results/browser.json 173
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
node --test --test-reporter=tap tests/unit.test.mjs | tee node.log
expected=123; [[ "$1" != order ]] || expected=48
grep -Fx "# tests $expected" node.log
grep -Fx "# pass $expected" node.log
grep -Fx "# fail 0" node.log
grep -Fx "# skipped 0" node.log
npx playwright test
expected_browser=104; [[ "$1" != order ]] || expected_browser=178
node ../../scripts/check-count.mjs browser-results.json "$expected_browser"
