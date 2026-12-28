#!/usr/bin/env bash
set -euo pipefail
module="$1"
cd "upstream/$module"
if [[ "$module" = prep ]]; then
  npm ci --no-audit --no-fund
  # CI runs each engine separately; candidate workflow with no engine still runs all three.
  if [[ -z "${2:-}" || "$2" = chromium ]]; then
    npm test | tee node.log
    grep -Fx '# tests 582' node.log
    grep -Fx '# pass 582' node.log
    grep -Fx '# fail 0' node.log
    grep -Fx '# skipped 0' node.log
  fi
  for browser in ${2:-chromium firefox webkit}; do
    npx playwright test --project="$browser"
    node scripts/check-browser-count.mjs
    cp test-results/browser.json "browser-$browser.json"
  done
  exit 0
fi
python3 -m unittest discover -s tests -p test_http_server.py -v
if [[ "$module" = inventory ]]; then
  node --test --test-reporter=tap tests/unit.test.mjs tests/icon-isolation.test.mjs | tee node.log
  expected=124
else
  node --test --test-reporter=tap tests/unit.test.mjs | tee node.log
  expected=48
fi
grep -Fx "# tests $expected" node.log
grep -Fx "# pass $expected" node.log
grep -Fx "# fail 0" node.log
grep -Fx "# skipped 0" node.log
node tests/verify-dependency-integrity.mjs
npm ci --no-audit --no-fund
npm run test:browser
expected_browser=156; [[ "$module" != order ]] || expected_browser=220
node ../../scripts/check-count.mjs browser-results.json "$expected_browser"
