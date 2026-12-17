# RSVP — Project Definition

Starter Kit v0.4 · 2026-12-16 · Engineering source of truth.

## Problem and outcome
Multiple workplace gatherings are difficult to coordinate through work LINE groups. Provide reusable event-specific web invitations and organizer recap without guest accounts, surname, phone or email. Owner manages all gatherings; guests access only the event link they receive.

## Scope and constraints
Create/edit events with title, Thailand local date/time, venue, description, optional response deadline, up to three invitation images. Share unique guest links. Guests submit nickname + first name (English preferred, Thai also accepted) and Going / Maybe / Not going. Display Nickname (First name), lists by status and accurate counts. Same browser updates one reply; normalized duplicate name pairs blocked across browsers. Organizer recap, remove incorrect replies, close/reopen and archive/restore. Mobile-first guest and responsive desktop hub.

Cloudflare Workers Free + D1; no additional subscription, R2, guest accounts, notifications, calendar/email integration, invited roster or pilot. Account-level quota and applicable workplace data policy must be checked. No actual event content committed. Free tier is a design constraint, not a verified account billing status.

## Owner-approved Living Invitation scope — 2026-12-16
Approved in chat: mobile invitation, public guest list (any link holder), smart duplicate warning, confirmation card, change response, Event/Guest List tabs, guest name search, Add to Calendar (.ics), native share with clipboard fallback; private organizer hub, create/edit event, attachments, theme selection, copy invitation link, copy recap/guest list, deadline, close/reopen, archive and remove incorrect response. Six built-in themes, continuous ambient motion, micro-interactions, animated confirmation/confetti, recap counter animation, pause and reduced-motion support. No new services, pilot, social preview or notification system. Prior UI concept accepted by owner; implementation fidelity and mobile behavior remain to be verified.
 
## Design and decisions
One server-rendered Worker, D1 source of truth (events/replies/images), schema initialized idempotently. Prepared SQL, database uniqueness, random event IDs, same-origin POSTs, output escaping, no indexing. Owner-only write boundary: random ADMIN_KEY stored as Worker secret, activated via private URL fragment, remembered with HttpOnly Secure cookie; no guest password. Guest links are bearer links for viewing (not identity verification); users can forward them. All link holders see names/statuses. A browser cookie identifies the respondent for edits. Organizer removes mistakes if a browser is lost or a name collision occurs. Image attachments limited to 600 KB each after compression, maximum three. Archive stops replies, retains history; does not revoke shared links. Back up D1 before material upgrades, never reset without owner approval. No automated retention policy yet. Theme stored in an additive event_themes table; existing events default to General. Guest names remain fixed after submission; status changes from the same browser do not change identity. Duplicate precheck uses the rendered roster without network calls, while D1 uniqueness is authoritative. Calendar exports start time only (no invented end time). Ambient effects use CSS/SVG; pause persists in browser and reduced-motion preference is respected. Recap animations do not poll the database.

Owner explicitly approved Living Invitation Final Scope in chat. No separate pilot. Preserve AGENTS.md. See current baseline below for subsequent deployment and owner UAT.

## Acceptance and release gate
| AC | Observable result | Status |
|---|---|---|
| 1 | Organizer creates event with details and images; obtains guest link | PARTIAL EVIDENCE — creation and link shown; image attachment not individually verified |
| 2 | Phone submits reply and displays formatted name and correct count | PARTIAL EVIDENCE — saved responses and counts shown; phone submit not individually witnessed |
| 3 | Same browser changes status without duplicate; another browser with same pair is blocked | NOT TESTED |
| 4 | Close/archive prevents new replies | NOT TESTED |
| 5 | Guest cannot access management without organizer key | NOT TESTED |
| 6 | Desktop recap matches all three guest lists; images visible | PARTIAL EVIDENCE — recap matches displayed attendance; images not individually verified |
| 7 | Duplicate warning before submit, search and guest tabs; same-browser confirmation and status change | NOT TESTED |
| 8 | Six themes, ambient animation, pause/reduced motion, confirmation and counters | NOT TESTED |
| 9 | Calendar file, sharing fallback and copy recap/list | NOT TESTED |

Risk controls: keep organizer key private, do not post confidential images, do not use for sensitive events; no authentication means impersonation or forwarding is possible. No roster means no nonresponse count. Quota exhaustion may cause downtime. User must confirm permission for workplace names and attachments before sharing publicly reachable links. Minimal combined smoke check documented in README. Production deployment and subsequent owner UAT recorded below.

## Current baseline
**V1.0 — IN PRODUCTION; Owner UAT complete (reported by owner 2026-12-17).** Accepted reference source: main ea7e5d17f4a569473837b3ee16cea606ee50f067 (includes Origin fix 978c966). Historical evidence: 2026-12-16 deployment log, organizer access after fix, two events with seven Going responses and matching guest/organizer counts. Current deployed version ID after fix and current database contents not independently verified. General owner UAT is not individual independent test evidence; prior unverified AC remain NOT TESTED or partial evidence. Historical source/helper and SQLite checks are limited to their recorded scope, not D1 runtime. Production stays on V1.0 while next release is developed.

**V1.1 — WP-00 Technical Foundation & Scope Freeze, documentation only.** Owner authorization 2026-12-17: record UAT, create release/v1.1, freeze six backlog items, document technical design, data contract, migration, acceptance and verification; no feature implementation, merge, production migration or deployment. Branch base exact SHA above. Existing data, links, cookies, binding and auth preserved. Cloudflare Workers + D1 Free only. No new cloud resources. BACKLOG.md is backlog source of truth; [Technical Design](docs/V1.1_DESIGN.md) details contracts and AC01–22 (all runtime checks NOT TESTED). PROJECT.md remains engineering source of truth. Proposed low-risk details: historical unknown response order alphabetically before known chronology, max five active activities, optional explicit answers, organizer-only activity recap, archive lifecycle. Owner acceptance of remaining interaction decisions (legacy ordering and On-site answer clearing) and local D1 atomic-batch proof required at relevant implementation gate. No source changes in WP-00.

Work packages: WP-00 foundation; WP-01 guest UX/order metadata; WP-02 activities; WP-03 local integrated verification; WP-04 separately approved production release. WP-01/02 implementation not authorized; WP-02 also requires accepted interaction baseline. Release requires verified local migration/recovery, exact production binding and version, secure backup, data preservation and separate approval. Current production release remains unchanged.

## Change history
2026-12-16 — initial candidate; owner subsequently approved Living Invitation V1.0 scope, including motion and six themes. Implemented refinement without extra infrastructure.
2026-12-17 — Owner reported V1.0 UAT complete; approved V1.1 WP-00 scope freeze and documentation on release/v1.1 only.

## Production deployment and corrective action — 2026-12-16
Owner-provided build log: initial deployment failed at D1 provisioning (account database count quota); retry succeeded at 11:47 ICT, Worker rsvp bound to rsvp-db, URL https://rsvp.phil-tbm.workers.dev, version 27a1dfbf-955f-46a7-bd1a-8586452aa592. Owner screenshots confirm home page rendering, ADMIN_KEY secret present and DB binding configured. Owner then reported /admin/auth rejecting the private-link submission with "Invalid request origin". Root cause strongly supported by source and browser documentation: no-referrer policy can send Origin: null for native form POSTs, conflicting with the strict same-origin check. Corrective action in commit 978c966: change Referrer-Policy to same-origin; retain strict Origin equality, secret verification, CSP and cookie protection. This applies to all native forms, including guest RSVP and organizer edits. Source parse PASS; integrated regression remains NOT TESTED; local browser reproduction was blocked by environment policy. Redeploy and verify authentication, event creation, RSVP submission, duplicate rejection and status update. Do not mark operational acceptance until confirmed. No database migration or secret rotation required for this fix.
