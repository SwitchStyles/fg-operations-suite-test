#!/usr/bin/env bash
set -euo pipefail
module="$1"
cd "upstream/$module"
if [[ "$module" = prep ]]; then
  npm ci --no-audit --no-fund
  npm test | tee node.log
  grep -Fx '# tests 182' node.log
  grep -Fx '# pass 182' node.log
  grep -Fx '# fail 0' node.log
  grep -Fx '# skipped 0' node.log
  for browser in chromium firefox webkit; do
    npx playwright test --project="$browser"
    node scripts/check-browser-count.mjs
    cp test-results/browser.json "browser-$browser.json"
  done
  exit 0
fi
python3 -m unittest discover -s tests -p test_http_server.py -v
npm test
node tests/verify-dependency-integrity.mjs
npm ci --no-audit --no-fund
npm run test:browser
