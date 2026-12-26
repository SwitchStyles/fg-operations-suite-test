# Hub v1.0.6 — Prep v1.3.1 Backup Identity Hotfix Revision 1
Test each environment separately using synthetic disposable data for restore and recovery exercises. Export private backups before updating; never delete the installed app or clear its storage.
- [ ] 1. Controlled update; Hub v1.0.6 and Prep v1.3.1, exact deployment commit and environment.
- [ ] 2. Dashboard, icon, direct module navigation, theme and keyboard intact.
- [ ] 3. Existing Inventory counts/calibration and Order forecasts/history/quantities intact.
- [ ] 4. Existing Morning data, buffers, carryover, completed days and histories intact.
- [ ] 5. Morning filename: TEST prep-test-backup.json; production prep-backup.json.
- [ ] 6. Restore old misnamed and newly named Morning backups using synthetic data.
- [ ] 7. Afternoon store and synthetic independent; TEST prep-afternoon-TEST-draft.json or production prep-afternoon-field-trial.json; synthetic prep-afternoon-SYNTHETIC-draft.json.
- [ ] 8. Wrong workspace/mode and invalid backups rejected with no mutation.
- [ ] 9. Disposable recovery exports: TEST prep-test-before-delete.json and prep-test-before-clear.json; prod prep-before-delete.json and prep-before-clear.json; recovery works.
- [ ] 10. Calendar/Rolling preference and Monday–Sunday boundaries, holiday handling, bacon exception and report overlaps intact.
- [ ] 11. Daily/weekly print, PDF, CSV, quantity mode unchanged.
- [ ] 12. Offline navigation and backup exports work, exact filenames.
- [ ] 13. Controlled update and reopening preserve all modules and preferences.
- [ ] 14. TEST synthetic-only safeguards distinct from production manager field-trial warnings; standalone apps unaffected.
