# Prep Calculator v1.2.2 Production — Holiday Import Hotfix Revision 1

Physical iPhone gate (pending). Verify the standalone production site after stamped deployment. Export a private backup before testing; do not publish original store CSV.

1. Install/update production and confirm v1.2.2 and build SHA in Settings.
2. Confirm existing reports, carryover, completed dates, settings and backup remain available.
3. Import original CrunchTime CSV: review 6 operating dates, 66 ingredient records; 12/25 CLOSED; apply.
4. Inspect Dec 21–24 and 26–27 against source; all dates/quantities stay aligned.
5. Inspect Dec 25: CLOSED, no editable prep, no completion action, no fixed prep/buffers.
6. Select Dec 24 then Dec 26; Today/automatic selection on a closed day skips to next available operating day. Explicit closed date remains inspectable.
7. Weekly Build to and Prep required: Christmas zero, labeled CLOSED; other values unchanged. Export CSV.
8. Daily/weekly Print / PDF: CLOSED label, zero prep, no blank extra pages; save/share works.
9. Repeat import; duplicates and changed/completed date protections remain intact. Cancel does not change data.
10. Import a synthetic report with consecutive missing dates; both CLOSED. Partial ingredient day rejected; unknown edge dates not treated as closures.
11. Afternoon manager field trial: summary import accepted but no invented split; unsummarized synthetic closure respects same-date bacon, zero next opening, no closed-shift prep/snapshot or cross-closure bridging.
12. Reload, offline launch, backup/restore in production and light/dark/mobile layout; both prep modes remain separate. Confirm Inventory and Order standalone unchanged.

Stop after reporting results.
