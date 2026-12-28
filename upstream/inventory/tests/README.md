# Regression testing
Synthetic data only. Run npm install, npm test, npx playwright install chromium firefox, npm run test:browser. CI runs on push and PR. Verified defaults fixture is a frozen snapshot of the manually verified v1.5.0 baseline; do not regenerate automatically. Production main requires the regression check.

Production candidate tests use isolated local servers and synthetic data. Use npm ci. Known unreleased defects must fail rather than be skipped.

Version 2.0.0 retains prior production upgrade checks and frozen production snapshots for the actual v1.8.4 → v2.0.0 migration.

## Inventory v2.1.0 production — Multi-Container Counting R1
Promotes certified TEST commit 0e580b8. All previous production checks retained; adds the certified multi-container suite and actual v2.0.1 → v2.1.0 update test in both browser engines. Existing legacy production migration fixture and production cache/identity remain in place.
