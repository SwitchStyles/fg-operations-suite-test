# Operations Hub v1.0.7 TEST — Inventory v2.1.0 Multi-Container Counting R1

Inventory is the only upgraded module. Existing pinned Order 2.0.1, Prep 1.3.1, compatibility module, Hub TEST installation identity, IndexedDB namespaces, and schema 1 remain unchanged. Inventory accepts legacy v1 backups and guarded v2 backups with active accumulated containers. Both normal full export and the Hub pre-import recovery download use the v2 marker when necessary. Review is specific to this certified release; future schema changes still fail closed. No Hub production approval is implied. A post-merge Firefox regression exposed an existing Hub-only asynchronous Order save/navigation race: the Hub adapter refreshes an already-open History view after the durable write completes. Standalone Order source and pin remain unchanged.

## Physical iPhone gate (synthetic data only; back up before clears)
- [ ] Update the existing Hub TEST PWA; confirm v1.0.7 TEST Revision 1 and stamp, Hub icon, and module diagnostics (Inventory 2.1.0, Order 2.0.1, Prep 1.3.1).
- [ ] Verify dashboard navigation and existing working data in Inventory, Order, and Prep.
- [ ] Inventory Standard: 21 oz Lids 23.9 oz → 252 EA, press +; input clears and one added container is visible.
- [ ] 20.8 oz → 452 EA, save it; add 10 separate EA → 462 EA, never double count.
- [ ] Breakdown, undo, invalid input protection and duplicate-tap protection.
- [ ] Cups, weight-only product, alternate lid/box tares, mixed units, zero-tare item.
- [ ] Item isolation and navigation; switch to Order and Prep and return with 462 EA intact.
- [ ] Quick Count: active item remains visible with keyboard; + and Copy & Next, Previous, Next Item work.
- [ ] Reopen Hub, verify autosave; offline add, copy, navigate and reconnect.
- [ ] Export v2 Inventory backup; validate same result on restoring into Hub TEST. Verify legacy v1 accepted.
- [ ] Import distinct synthetic v1 backup; download pre-import recovery snapshot and restore; original accumulated count returns.
- [ ] Invalid backup rejected without changes; cancel Clear item, then confirm only if working with synthetic data; history and calibrations preserved.
- [ ] Save History session and view recorded container data.
- [ ] Verify independent Order calculation/history (save a synthetic order and immediately open Order History), and Prep mode switching, reports, print/PDF, saved data.
- [ ] Controlled TEST update preserves all module counts including accumulated containers.
- [ ] Standalone Inventory, Order, Prep and production Hub remain isolated; no new Hub production deployment.
