# Order regression tests
Synthetic data only. Frozen verified yield fixture. Run npm install, npm test, npx playwright install chromium firefox, npm run test:browser. Production main requires the regression check.

Production candidate tests use isolated local servers and synthetic data. Use npm ci. Required branch protection must stay enabled.

Version 2.0.0 retains prior production upgrade checks and frozen production snapshots for the actual v1.4.0 → v2.0.0 migration.
