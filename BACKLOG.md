# RSVP V1.1 — Master Backlog
WP-00 scope freeze | 2026-12-17 | Owner authorized foundation and documentation only.

Exactly six items in release scope. Table records WP-00 intake; 2026-12-20 owner authorized local implementation and verification through WP-03. Current status in PROJECT.md (engineering authority); this file owns backlog IDs. Detailed contract and checks: [V1.1_DESIGN.md](docs/V1.1_DESIGN.md).

| ID | Title | Priority | WP | Status |
|---|---|---|---|---|
| BL-001 | Compact Guest List & Sorting | P2 | WP-01 | FROZEN DESIGN INPUT |
| BL-002 | Thailand Time Display | P2 | WP-01 | FROZEN DESIGN INPUT |
| BL-003 | Enhanced Animation | P2 | WP-01 | FROZEN DESIGN INPUT |
| BL-004 | Input Placeholder Refinement | P3 | WP-01 | FROZEN DESIGN INPUT |
| BL-005 | Lean Custom Activities | P1 | WP-02 | FROZEN DESIGN INPUT |
| BL-006 | Production Data Protection | P1 | WP-00/03/04 | DESIGN RECORDED; runtime pending |

## BL-001 — Compact Guest List & Sorting
Two-column compact guest cards on normal mobile widths; one-column fallback when narrow or long text requires it. Preserve all three attendance groups, search, full names and counts. Default Response order (earliest known first); alternative Nickname A–Z with first-name and stable tie-break. First-response time for new replies is immutable; historical first-response timestamps do not exist in V1.0. Legacy records appear first, labeled historical order unavailable, deterministically sorted by name; do not invent chronology from updated or rowid. Search and sorting combine; no DB request per interaction. AC01–03.

## BL-002 — Thailand Time Display
Human-visible event and deadline times consistently Asia/Bangkok, 24-hour minutes, no ICT/GMT/UTC suffix. Preserve stored local datetime, deadline comparisons and UTC calendar export. AC04.

## BL-003 — Enhanced Animation
Keep six themes, ambient motion, pause persistence and reduced-motion; add short list entrance/stagger, sort transition, press and actual-result toast. Skeleton only for genuine loading (no artificial delay; server-rendered initial page has no client data fetch), visible progress for image save when applicable. Do not animate essential text continuously or block interaction. No animation library, new polling or service. AC05–06.

## BL-004 — Input Placeholder Refinement
Exact example strings ex.Phil and ex.Apichart; subdued italic placeholder, distinct from entered value, labels unchanged. No prefilled personal data. AC07.

## BL-005 — Lean Custom Activities
**Owner UAT refinement (V1.1, accepted interaction and local integration):** allow a custom question and single-select options alongside the original template. See design §§9–10. Previous candidate scope follows.

Optional activities per event (zero by default; max five active; archival lifecycle, not delete). Organizer creates a short title and Independent or On-site Only rule; attendance retains Going/Maybe/Not going. Eligible activity response Joining/Maybe/Not joining, explicit selection optional; absent response = Unanswered, never inferred. Independent allows any attendance; On-site Only requires Going, otherwise Not eligible (derived, not a response). Separate activity counts/list in Organizer Recap only; public guest list remains attendance-only. Meals = attendance Going, not a new count field. Participants may overlap across activities; never sum as unique people. Changes to attendance and activities atomic. Preserve legacy forms and existing event links; stale forms with changed configuration rejected without write and refreshed. Do not silently remove activity choices. AC08–16. See design for proposed interaction rules and technical gates.

## BL-006 — Production Data Protection
Reuse rsvp-db and DB binding; preserve events, replies, images, themes, guest cookies, IDs and admin boundary. Additive, repeatable migrations, guarded transactions, no synthetic legacy timestamps or inferred activity answers. Local D1 synthetic fixtures, recovery rehearsal, pre-release backup/binding identity and compatibility check, production approval required. Runtime fallback must retain new answers; no destructive down migration or default whole-DB restore. AC17–22.

## Out of scope / deferred
V1.0 UI review observations (card alignment, manage-page whitespace, duplicate emoji, jump-to-RSVP) are not added as new backlog features; fix tab behavior only if needed to preserve AC regression. No authentication overhaul, email/LINE integrations, roster, R2, paid services, automatic reminders, pilot, public activity roster or new production DB. No scope expansion through implementation.

## Work packages
WP-00 documents only; WP-M01 governance; WP-01 UI plus order metadata; WP-02 accepted activities after D1 proof; WP-03 integrated local verification; WP-04 requires separate approval.

Local disposition: BL-001–005 including custom choices and Thai confirmation accepted in owner integrated UAT at 7062aae. BL-006 local migration/recovery verified; production controls pending WP-04. See PROJECT and design §§8–10 for evidence. Original WP-00 table preserved.
