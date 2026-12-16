#!/usr/bin/env bash
set -euo pipefail
module="$1"
cd "upstream/$module"
python3 -m unittest discover -s tests -p test_http_server.py -v
npm test
node tests/verify-dependency-integrity.mjs
npm ci --no-audit --no-fund
npm run test:browser
