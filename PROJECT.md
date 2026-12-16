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

Owner explicitly approved Living Invitation Final Scope in chat. No separate pilot. Real-device verification and Ready to Release remain outstanding. Preserve AGENTS.md.

## Acceptance and release gate
| AC | Observable result | Status |
|---|---|---|
| 1 | Organizer creates event with details and images; obtains guest link | NOT TESTED — cloud not deployed |
| 2 | Phone submits reply and displays formatted name and correct count | NOT TESTED |
| 3 | Same browser changes status without duplicate; another browser with same pair is blocked | NOT TESTED |
| 4 | Close/archive prevents new replies | NOT TESTED |
| 5 | Guest cannot access management without organizer key | NOT TESTED |
| 6 | Desktop recap matches all three guest lists; images visible | NOT TESTED |
| 7 | Duplicate warning before submit, search and guest tabs; same-browser confirmation and status change | NOT TESTED |
| 8 | Six themes, ambient animation, pause/reduced motion, confirmation and counters | NOT TESTED |
| 9 | Calendar file, sharing fallback and copy recap/list | NOT TESTED |

Risk controls: keep organizer key private, do not post confidential images, do not use for sensitive events; no authentication means impersonation or forwarding is possible. No roster means no nonresponse count. Quota exhaustion may cause downtime. User must confirm permission for workplace names and attachments before sharing publicly reachable links. Minimal combined smoke check documented in README. No production release claimed.

## Current baseline
V1.0 Living Invitation implementation candidate — source committed; owner design scope accepted, operational acceptance outstanding. Not deployed. Main contains Worker source, living.js (themes/motion/client interactions/calendar), Wrangler configuration, package scripts, and project documentation. Evidence 2026-12-16: JavaScript source/client script parsing and 12 source/helper checks PASS (theme count/fallback selection, normalized duplicates, roster markup, motion toggle, counter/copy markup and calendar UTC/escaping/folding/no invented end). SQLite local execution of copied application schema and SQL PASS for nine scenarios (insert, update, duplicate, separate event, closed, archived, deadline, theme fallback, recap totals). These are not D1 or real-browser tests; AC1–AC9 remain NOT TESTED at integrated level. Source blobs: worker.js 8d2221ca8d4790f0d71850e799f77df30682d809; living.js 13a58ea5407f574fd3807142341e8a17a4d1c6f5. Deployment requires access to Cloudflare account, which is not available from the current chat. The owner intends direct production use after proportionate checks; no separate pilot. Remaining steps are Cloudflare deployment/secret setup and compact smoke check in README.

## Change history
2026-12-16 — initial candidate; owner subsequently approved Living Invitation V1.0 scope, including motion and six themes. Implement approved refinement without extra infrastructure.

## Production deployment and corrective action — 2026-12-16
Owner-provided build log: initial deployment failed at D1 provisioning (account database count quota); retry succeeded at 11:47 ICT, Worker rsvp bound to rsvp-db, URL https://rsvp.phil-tbm.workers.dev, version 27a1dfbf-955f-46a7-bd1a-8586452aa592. Owner screenshots confirm home page rendering, ADMIN_KEY secret present and DB binding configured. Owner then reported /admin/auth rejecting the private-link submission with "Invalid request origin". Root cause strongly supported by source and browser documentation: no-referrer policy can send Origin: null for native form POSTs, conflicting with the strict same-origin check. Corrective action in commit 978c966: change Referrer-Policy to same-origin; retain strict Origin equality, secret verification, CSP and cookie protection. This applies to all native forms, including guest RSVP and organizer edits. Source parse PASS; integrated regression remains NOT TESTED; local browser reproduction was blocked by environment policy. Redeploy and verify authentication, event creation, RSVP submission, duplicate rejection and status update. Do not mark operational acceptance until confirmed. No database migration or secret rotation required for this fix.
