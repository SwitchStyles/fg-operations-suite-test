# Inventory v2.1.0 production — Multi-Container Counting R1
Certified TEST: 0e580b871898cd6b7dc032308db34d4d5ba1490a (18/18 physical, 280/280 each PR, branch, and post-merge).
Production promotion preserves the original production storage keys, icons, legacy calibration upgrade helper, and cache cleanup. Optional accumulated container records retain local storage version 1; full backups with active added containers are marked version 2, to prevent older readers silently omitting those counts. Old version 1 backups remain accepted.

## Physical iPhone verification (back up before changing live counts)
- [ ] Update the existing production installation; confirm v2.1.0 and the stamped release commit; correct app identity.
- [ ] Existing selected item, working inventory, custom calibrations, history, theme and Quick Count preferences preserved.
- [ ] On a synthetic/test count (or isolated restored backup), 21 oz Lids 23.9 oz → 252 EA; + clears weight, retains 252 EA.
- [ ] 20.8 oz second container → 452 EA; + retains total; 10 additional EA → 462 EA; no duplicates.
- [ ] Verify breakdown, tare, undo and invalid-input protection; test ounces and pounds.
- [ ] Verify cup and weight-based product multi-container counting, zero-tare item, and alternate lid/box tares.
- [ ] Verify item isolation, Standard/Quick Count, keyboard, Copy & Next and navigation.
- [ ] Reopen/offline; counts persist and results agree; confirm backup and history retain the totals.
- [ ] Verify legacy backup acceptance and version-2 full backup round-trip on updated calculator.
- [ ] Confirm no changes to Order, Prep, or Hub production.
