# Regression testing
Synthetic data only. Run npm install, npm test, npx playwright install chromium firefox, npm run test:browser. CI runs on push and PR. Verified defaults fixture is a frozen snapshot of the manually verified v1.5.0 baseline; do not regenerate automatically. Production main requires the regression check.

Production candidate tests use isolated local servers and synthetic data. Use npm ci. Known unreleased defects must fail rather than be skipped.

Version 2.0.0 retains prior production upgrade checks and frozen production snapshots for the actual v1.8.4 → v2.0.0 migration.
