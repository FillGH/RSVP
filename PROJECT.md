# RSVP — Project Definition

Starter Kit v0.4 · 2026-12-16 · Engineering source of truth.

## Problem and outcome
Multiple workplace gatherings are difficult to coordinate through work LINE groups. Provide reusable event-specific web invitations and organizer recap without guest accounts, surname, phone or email. Owner manages all gatherings; guests access only the event link they receive.

## Scope and constraints
Create/edit events with title, Thailand local date/time, venue, description, optional response deadline, up to three invitation images. Share unique guest links. Guests submit nickname + first name (English preferred, Thai also accepted) and Going / Maybe / Not going. Display Nickname (First name), lists by status and accurate counts. Same browser updates one reply; normalized duplicate name pairs blocked across browsers. Organizer recap, remove incorrect replies, close/reopen and archive/restore. Mobile-first guest and responsive desktop hub.

Cloudflare Workers Free + D1; no additional subscription, R2, guest accounts, notifications, calendar/email integration, invited roster or pilot. Account-level quota and applicable workplace data policy must be checked. No actual event content committed. Free tier is a design constraint, not a verified account billing status.

## Design and decisions
One server-rendered Worker, D1 source of truth (events/replies/images), schema initialized idempotently. Prepared SQL, database uniqueness, random event IDs, same-origin POSTs, output escaping, no indexing. Owner-only write boundary: random ADMIN_KEY stored as Worker secret, activated via private URL fragment, remembered with HttpOnly Secure cookie; no guest password. Guest links are bearer links for viewing (not identity verification); users can forward them. All link holders see names/statuses. A browser cookie identifies the respondent for edits. Organizer removes mistakes if a browser is lost or a name collision occurs. Image attachments limited to 600 KB each after compression, maximum three. Archive stops replies, retains history; does not revoke shared links. Back up D1 before material upgrades, never reset without owner approval. No automated retention policy yet.

Owner requested simple direct build, no pilot and delegated remaining product decisions. UI is an implementation candidate, not a separately owner-accepted prototype. UI interaction baseline and target-device verification remain outstanding; no claim that Ready to Release passed. The template PROJECT.md was blank when discovered; this definition records the request and decisions rather than a previously approved specification. Preserve AGENTS.md.

## Acceptance and release gate
| AC | Observable result | Status |
|---|---|---|
| 1 | Organizer creates event with details and images; obtains guest link | NOT TESTED — cloud not deployed |
| 2 | Phone submits reply and displays formatted name and correct count | NOT TESTED |
| 3 | Same browser changes status without duplicate; another browser with same pair is blocked | NOT TESTED |
| 4 | Close/archive prevents new replies | NOT TESTED |
| 5 | Guest cannot access management without organizer key | NOT TESTED |
| 6 | Desktop recap matches all three guest lists; images visible | NOT TESTED |

Risk controls: keep organizer key private, do not post confidential images, do not use for sensitive events; no authentication means impersonation or forwarding is possible. No roster means no nonresponse count. Quota exhaustion may cause downtime. User must confirm permission for workplace names and attachments before sharing publicly reachable links. Minimal combined smoke check documented in README. No production release claimed.

## Current baseline
V1.0 implementation candidate — Building / Verifying, not deployed or accepted. Main contains Worker source, Wrangler configuration, package scripts, project documentation. Syntax check and integrated checks are distinct. Deployment requires access to Cloudflare account, which is not available from the current chat. The owner intends direct production use after proportionate checks; no separate pilot.

## Change history
2026-12-16 — initial candidate from owner request; direct source commits, no separate prototype approval; record residual risks and required checks above.
