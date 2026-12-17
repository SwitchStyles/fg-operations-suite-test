# Operations Hub v1.0.0 TEST — Prep integration Revision 2

Baseline: 1c69467 (31/32 physical checks passed; missing dashboard artwork).
Deployment: https://switchstyles.github.io/fg-operations-suite-test/

Before testing, retain the existing Home Screen installation and synthetic
data; do not uninstall, clear storage or import real operational backups.
Accept an offered TEST update after saving any in-progress changes. Compare
the build commit under diagnostics to the certified deployment report.

1. Existing installation opens and displays the certified TEST build identity.
2. Inventory dashboard shows the exact approved scale artwork.
3. Order dashboard shows the exact approved Order artwork.
4. Prep dashboard retains the exact approved Prep artwork.
5. Cards use matching icon size, alignment, spacing and action placement;
   no overlap, clipping or horizontal scrolling at iPhone width.
6. All artwork and readable cards persist in light, dark and system themes.
7. Every card opens its integrated native calculator; return and switch
   between them without leaving the installed Hub.
8. Previously saved synthetic Inventory, Order and Prep data is unchanged;
   developer mode remains hidden by default and toggles without data loss.
9. With offline assets ready, enable airplane mode, reopen the Hub and
   verify all three icons and calculator functions remain available.
10. Reconnect, perform a controlled TEST update, confirm icons and synthetic
    data persist, and verify all original standalone Home Screen apps still
    open with their own data.

Record Pass, Fail or Not tested for each, with observations. All ten must
pass before further development or production can be considered. Do not
alter any original standalone installation or its data.
