# Unified Operations Suite v1.0.0 TEST — Revision 2 feasibility
**TEST only. No real store backups. No production repository or deployment.** The standalone applications and independent hub remain untouched.

## Architecture
One scoped PWA at /fg-operations-suite-test/ with two multi-page calculator modules. The immutable upstream snapshots are recorded in module-lock.json; `node integration/build.mjs` validates SHA-256 and generates the module HTML/script with fail-closed source anchors. Never edit generated calculator code manually. All original calculation and validation logic is retained except the explicit storage, navigation, backup commit, and service-worker adapters. Same-origin storage namespacing is an accidental-collision safeguard, not a security boundary.

IndexedDB fg-suite-test-v1 uses separate module records and stores, revision checks, queued transactions and readback verification. A namespaced, per-tab sessionStorage write-ahead journal exists only until an autosave transaction verifies; reload recovery rechecks the authoritative revision and rejects conflicts. It cannot be relied on after closing the tab. The module bar waits for outstanding saves before navigating. Full backup restores use the original validators and transactionally write the pre-import snapshot. Original localStorage and cache namespaces are not read or modified by the Suite. Use only the generated fixtures in migration. Inventory quick-count and appearance preferences are separate from legacy full backups.

An installed TEST PWA must still be physically verified on an iPhone. Browser engines do not establish native standalone behavior. Storage eviction is possible; use backups. Schema-changing updates remain blocked pending review; no production approval exists.

## Test lanes
Reference: exact unchanged pinned calculator tests, 188 Inventory + 238 Order, separately executed.
Mapped: generated calculator logic is tested with original unit assertions (76 Inventory, 48 Order) and original browser tests adapted for internal routes, readiness, suite storage API, scope. Standalone-only release and old production-upgrade files stay in reference lane; the standalone calendar stamp route test is also reference-only. The Suite has its own stamp/update/migration checks. Python standalone transport tests stay in reference lane. See scripts/map-inherited.mjs. The mapping retains 124 Node and 270 browser executions (394 inherited + 96 new = 490 integrated target); 32 standalone-specific checks remain reference-only. Actual CI counts, not planning targets, are authoritative.
New: 42 Node and 18 scenarios in Chromium, Firefox, WebKit (96 total). Never count reference executions as integrated. No skipping to conceal failures.

## Integration workflow
Detection scheduled at minutes 7 and 37, manual run also available. Verify exact main SHA, successful regression and Pages, matching live HTML and service worker. Reporting mode only during feasibility. Controlled candidate workflow accepts exact module/commit, verifies HEAD/stamp/checks and Git blob identity, checks source transformations and schema compatibility, generates candidate in workflow checkout and executes tests. It uploads an artifact and **does not push or merge any branch**. Unattended integration remains disabled pending physical gate and approval. No workflow can deploy production. Test Pages deployment requires both reference and integrated regression workflows and compares every stamped asset/route to its built bytes.

## Synthetic physical gate
1. Install Operations Hub TEST (correct icon and build).
2. Open Inventory and Order within installed app.
3. Switch repeatedly without Safari; inspect keyboard and Quick Count.
4. Download and restore synthetic Inventory from migration page.
5. Download and restore synthetic Order from migration page.
6. Verify Inventory: first item 102 EA, custom tare 9, factor .07, lid tare 4.5, one history record.
7. Verify Order: Dec 15–19 forecast 10,000/day, ground beef yield 700, fixed safety 2, one completed history record.
8. Close and reopen, confirm both saved.
9. Airplane mode: Inventory calculation, save.
10. Offline: Order calculation, switch and save.
11. Reconnect; in Suite build diagnostics choose Prepare controlled TEST update, wait for Update TEST, apply it, and prove retained data. This changes the worker/cache generation, not module versions. Automated tests separately simulate a version-changing update.
12. Verify both original Home Screen apps and existing data are unchanged.

Stop before production/full development. Gate requires all 12 physical checks.
