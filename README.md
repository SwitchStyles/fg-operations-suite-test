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

## Expandable architecture — TEST Revision 1

This is the same installed Suite PWA and the same TEST scope. Inventory and Order
remain pinned to their previously certified production source snapshots. No
standalone calculator or Operations Hub repository is changed. The synthetic
compatibility module is developer-visible only (not an authorization boundary).
Production is prohibited.

- `registry/applications.json`: stable IDs, routes, labels, capabilities, adapter,
  visibility, storage/backup versions, icon, local assets and source identity.
- `registry/module-contract.json`: contract version 1; legacy adapters kept
  intact, new modules use the native template. Registry validation is mandatory.
- `module-lock.json`: exact upstream commits and per-file SHA-256; native
  fixture has independently pinned per-file hashes and combined content digest.
- `templates/calculator/`, `scripts/build-template.mjs`: native UI and local
  standalone TEST export (`node scripts/build-template.mjs compatibility`).
  This is not a deployed standalone calculator. A new real calculator needs a
  reviewed descriptor, calculator implementation and UI fields for its use case.
- Native module storage uses its own IndexedDB name `fg-suite-test-module-ID`;
  standalone fixture uses `fg-standalone-test-module-ID`. Existing legacy IDB
  `fg-suite-test-v1` version 1 is unchanged. Native backups explicitly identify
  the module and schema. Restore takes a transactional recovery snapshot.
- Generated registry navigation, diagnostics and offline cache membership are
  built locally; unregistered routes/assets fail the build. Stamped installs
  verify every cached asset against the release manifest.
- Scheduled release detection is report-only and reads registry-approved external
  sources, requiring successful upstream regression, stamped Pages and matching
  live commit. Controlled candidate workflow takes a registry ID and exact SHA,
  checks compatibility, runs all lanes, exports an artifact only. Native changes
  require compatible contract/storage/backup and reviewed source digest.
- PR certification requires both reference and integrated lanes. Main-only TEST
  deployment runs both lanes again before publishing and verifies the live
  stamped assets. No production permissions or production deploy workflows.
  Main protection must require the Suite TEST certification status and PRs,
  require latest base, prohibit force pushes/deletions and administrator bypass.

### Regression and gate

Retain 426 upstream reference executions, 394 inherited mapped executions and
96 Suite feasibility checks. Add 72 Node architecture checks and 16 browser
checks per Chromium, Firefox and WebKit (48), for a target 1,036 executions.
Report completed counts separately and do not claim target as result. Physical
iPhone verification (20 checks) and explicit approval are required before Prep
or any subsequent development. Synthetic data only in TEST.

### Baseline

Suite e31b5cf0ffb77293032688ef808dcfeb1fa9cdbd: 916 executions previously certified,
12/12 physical results reported passed. Inventory source
7821dedb14a90fc9258f31dbf484a5f5bcc5b34e, Order source
e5556cc4155c6db37a10cadfe4650e92189e468a. Existing Suite install, storage, and
original calculator Home Screen icons must be retained.

## Prep integration TEST Revision 1

Baseline Suite: `f043cc523aa6516a72ab2eef920d7309eb0ec172`
(1,036 prior executions; 20/20 physical checks). Prep production:
`6a92630f1320135d9543025dddea26b0e7c9676b` (428 prior executions;
8/8 physical checks). The 47 tracked files are exact upstream bytes, verified by
the lock. The externally sourced native Prep adapter changes only integration
boundaries in generated HTML, application shell, and database namespace.
Calculator, import, backup, labeling, CSS and artwork remain byte-identical.
Prep uses its original transactional journal, conflict detection, readback and
recovery snapshot logic in `fg-suite-test-module-prep`. A single Suite worker
owns all integrated modules. Do not upload operational backups to TEST.

### Regression accountability

| Lane | Planned executions |
| --- | ---: |
| Inventory standalone reference | 188 |
| Order standalone reference | 238 |
| Prep standalone reference (182 Node + 82 × 3 browser) | 428 |
| Total reference | 854 |
| Inventory integrated inherited | 168 |
| Order integrated inherited | 226 |
| Existing feasibility/architecture (114 Node + 34 × 3 browser) | 216 |
| Prep integrated inherited (180 Node + 78 × 3 browser) | 414 |
| New Prep integration (60 Node + 20 × 3 browser) | 120 |
| Total integrated | 1,144 |
| Total combined | 1,998 |

Standalone-only Prep installation and production-deploy policy (2 Node) and
standalone manifest, icon install identity, production identity, historical
standalone R5 worker rollback (4 browser scenarios per engine) remain in
unchanged reference lanes. All other Prep tests are mapped; Suite-specific
manifest, worker, storage, stamp and deployment assertions are explicitly
adapted, and earlier Suite caches are retained for rollback. Standalone
certified TEST migration and cache isolation still execute against the actual
frozen reference. Browser counts must be exact with no skips/flakes.
Candidate detection remains report-only; incompatible descriptor, storage,
backup, validation or adapter anchors fail closed. Approval and physical
verification are still required before further development or production.

## Prep integration TEST Revision 2 — dashboard visual consistency

Baseline `1c69467c536f180124a16ba3705bfd60cdc83af2`: 1,998 automated
executions passed; 31/32 physical checks passed. Only missing Inventory and
Order dashboard artwork failed. Source pins and calculation/storage contracts
are unchanged. All public modules must register their own route-local
`icon-192.png` and use the same card renderer. Legacy adapters copy the
original locked source PNG without editing it; Prep retains its original
PNG. The hidden developer compatibility card retains the Hub artwork.
The cache and stamped manifest enumerate both added assets automatically.

Revision 2 adds 9 Node checks and 5 browser scenarios across 3 engines
(24 new executions); all inherited tests remain required. Exact targets:
854 standalone reference + (168 Inventory + 226 Order + 414 Prep + 183
Suite Node + 177 Suite browser) = 2,022 combined executions. No skips or
failures. See [physical iPhone gate](docs/dashboard-icons-physical-gate.md).

## Prep v1.2.0 integration — TEST Revision 3

Existing Inventory v2.0.0 (7821ded) and Order v2.0.0 (e5556cc) source trees
already exactly match current production and are unchanged. Prep is now pinned
to production v1.2.0 (7b1a54d), all 58 source files verified against Git blobs
and SHA-256 lock. Its standalone release passed 877 automated checks and 20/20
physical iPhone checks. Afternoon mapping is still a provisional field trial,
not consumption-certified. This Hub remains TEST only: use synthetic data.

The previous Suite Prep database, schema and backup remain intact. The new
afternoon DB prefix and selected mode/workspace preferences are Suite TEST
specific, isolated from both standalone TEST and production. All afternoon
calculation, report, storage validation and import logic are unchanged except
the intentional namespace substitution. Hub navigation and updates wait for
confirmed saves. Print hides Suite navigation, and the single-file PDF
generator remains the original source. No standalone repositories changed.

Regression gates: 1,303 standalone reference executions (188 Inventory,
238 Order, 877 Prep); 168 mapped Inventory, 226 mapped Order, 860 mapped Prep
(479 Node + 127 per browser); 383 Suite checks (188 Node + 65 per browser).
Total target: 2,940 executions. All five standalone-only Prep browser
scenarios and two standalone-only Node cases still run in the exact reference
lane; a real frozen Hub v1.0.0-to-v1.2.0 upgrade is separately tested in the
Suite. Each engine runs concurrently in CI; exact counts, no skips/flakes.
No production Hub deployment is authorized until physical verification and a
separate production release decision.

## v1.0.1 TEST Revision 1 — header standardization
Presentation-only overlay of the certified pinned Inventory v2.0.0, Order v2.0.0 and Prep v1.2.0 sources. Existing standalone TEST patch releases are not production-certified pins. Adds 17 browser scenarios per engine; 68 across the four TEST repositories. No production promotion without owner approval. See docs/header-standardization-r1-physical.md.

## v1.0.2 TEST Revision 1 — Navigation and Layout Refinement

Baseline protected TEST main: cbdaa5f2cd77a00e8e5043a6224460733ff0d290.
Production Hub remains untouched. All three certified production snapshots are reconciled
to Inventory 2.0.1 (9eda087), Order 2.0.1 (c6dd9b0), and Prep 1.2.1
(6ec28b2). All 126 upstream file digests remain pinned by SHA-256; 125 source files are present and verified. One approved historical Order release-note metadata exception is described below. The three
source trees contain the previously certified headers and artwork, so the Hub
does not overlay a second network listener or graphic.

Registry-derived navigation is placed above each calculator header and on
dashboard, migration, and diagnostics; active links use aria-current and red,
developer links retain visibility gating, and all module icon images are local
and pinned. Layout changes are Suite-only, with compact status messages,
visible failures/recovery/update controls, safe areas, and existing keyboard
and print protections. Storage namespaces, schemas, backups, transaction
boundaries and worker scope are unchanged.

Regression lanes (execution counts, not claimed results):

| Lane | Target |
|---|---:|
| Inventory standalone | 222 |
| Order standalone | 272 |
| Prep standalone | 928 |
| Inventory mapped | 168 |
| Order mapped | 226 |
| Prep mapped | 860 |
| Hub Node | 196 |
| Hub browser (108 x 3) | 324 |
| **Total** | **3,196** |

The standalone 17 header cases per supported engine are executed unchanged in
reference lanes. They use standalone deployment/identity/offline fixture routes;
the retained 17 Hub header scenarios and 24 added Hub navigation scenarios test
the integrated equivalents, with 8 further Node checks. All pre-existing mapped
cases remain; release-specific version expectations follow the new pinned sources.
The new baseline comprises 32 additional logical checks (80 executions).
CI must report exact counts, zero failures, skips and flakes.
Physical iPhone verification, then separate explicit production approval, remain
mandatory. See docs/navigation-layout-r1-physical.md. Use synthetic data only.


### Approved historical metadata exception (v1.0.2 TEST Revision 1)

The Order Calculator v2.0.1 historical documentation file
`docs/header-standardization-r1-release.md` at certified source commit
`c6dd9b06c374113debd1084ca8738f0c81c10548` is not copied into this Hub TEST
checkout. Its original SHA-256 digest remains in the upstream manifest and
the single explicit exception record. The verifier requires that exact path,
commit, digest and absence; it rejects any altered exception and continues
to verify every other pinned source file. A later Order source update cannot
inherit the exception. No runtime, calculator, test, deployment or artwork
file is excluded. The historical note is not evidence of this Hub revision's
physical verification. This Hub's physical gate remains pending.


### Deployment-gate startup recovery

The protected deployment rerun exposed an intermittent missing service-worker
controller after rapid first-load navigation. The Hub now requests a claim
from an already activated scoped worker until control is established; if
registration did not finish, it retries registration only when online. No
page reload, waiting-worker activation, storage changes, or weakened
installation verification are involved. The original tests remain unchanged.
One additional browser scenario per engine simulates a missed activation
claim and requires recovery, saved data, navigation and no waiting-update
activation. Final target after this scenario: 3,193 executions.

### Deployment-gate narrow-screen status stability

The merged deployment's mapped Prep Firefox lane exposed two keyboard-scroll
assertion failures of 18.3 pixels. The exact row-height shift is reproducible
when the Hub worker status wraps during installation and collapses when assets
are ready. Reserve an independent status row on narrow screens; preserve
all status text, update controls, Prep keyboard behavior, and upstream files.
A new deterministic scenario with actual delayed worker registration verifies
stable header height, manual scroll position, focus and stored carryover on
all three browser engines. All previous assertions remain unchanged.
Final target: 3,196 executions.

## v1.0.5 TEST — Prep Calendar Week View Revision 1

Prep v1.3.0 carries the v1.2.2 Holiday Import Hotfix directly in its pinned native production source. Inventory and Order pins, Hub artwork, storage and backup architecture remain unchanged. Calendar Week preference is scoped to the Hub TEST installation; mapped calendar tests exercise the same 30 browser scenarios per engine as standalone Prep. The reference and mapped holiday suites remain required. See [physical iPhone verification](docs/calendar-week-r1-physical.md).

## v1.0.6 TEST — Prep Backup Identity Hotfix Revision 1

Prep v1.3.1 is pinned to the approved standalone production release. The Hub adapter explicitly uses TEST naming and fallback identity, including recovery and Afternoon draft filenames; existing backup contents and storage are unchanged. Inventory and Order source pins and code remain unchanged. Regression gates: Prep reference 1,167; mapped Prep 1,099; Hub 199 Node and 114 per engine, plus unchanged Inventory/Order lanes (3,695 planned executions total). See [physical gate](docs/backup-identity-r1-physical.md).

## Inventory v2.1.0 Multi-Container Counting — Hub v1.0.7 TEST R1
Owner-approved TEST-only integration from the certified standalone production release. Exact pinned Inventory production tree; unchanged Order, Prep and native compatibility module pins. The adapter accepts optional accumulated container data without changing IndexedDB schema 1 and retains its durable import/rollback transaction. Recovery exports mark active accumulated-container data with the new version 2 backup format; legacy backups remain accepted. Full reference, mapped and multi-engine Hub gates required, including new backup/recovery and controlled update/remaining data tests. See [physical iPhone verification](docs/multi-container-r1-physical.md). Hub production remains pending physical verification and separate approval.
