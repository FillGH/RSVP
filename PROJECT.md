# RSVP — Project Definition

Starter Kit v0.4 origin · targeted v0.5 (53a845ef8cc820cf5086f2238ec87184c201390e) · Engineering source of truth.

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

**V1.1 — 2026-12-20 owner batch authorization supersedes WP-00 implementation holds.** FillGH/RSVP release/v1.1 starts at d04bc1a025c47ed216048d642cebc1dc4e3baadd (WP-00, documentation only). BACKLOG.md owns six frozen IDs. Ready to Build: accepted [design](docs/V1.1_DESIGN.md) §§1–6 and risks, legacy unknown first by name before immutable new order, explicit confirmation to clear active On-site on leaving Going, Independent and archived answers retained, return unanswered. WP-02 integration requires local D1 proof. Lean single build lead openai/gpt-6.3-astra#medium explicitly authorized for project source, records and synthetic evidence only. Local tools scoped by instruction, no hard sandbox claim. No substitution or delegation. Stop on drift, unavailable controls, unresolved material behavior, integrity or authority issues.

### V1.1 — Owner Integrated UAT PASS; PR preparation authorized

**Pre-PR checkpoint: `0e746719d6805719543bfb350b7ab4f35f90e8d5`** from `f50cf75` on `release/v1.1`. Local packaging, D1 initialization and regression PASS; [evidence and release boundary](docs/V1.1_DESIGN.md#11-owner-approved-pre-pr-amendment). UI remains as accepted at 7062aae. No open pre-PR blockers. Next action only on owner instruction: push `release/v1.1` and open PR against `main`, title “RSVP V1.1: guest experience, custom activities and safe D1 initialization”. Local PR draft `RSVP-v1.1-0e74671-PR.md` in the session temp folder; reconstruct from §11 if unavailable. No auto-merge.

**Accepted local candidate: `7062aae9a43a2067a1819cf8a66ca2092e7dc012`.** After the quota pause the owner explicitly confirmed “ผ่านทั้งระบบ” for integrated guest and organizer UAT. UI/UX accepted with no further changes requested. Resume check at `a528ff18fe2763ff7717b0324b53db3410ddcb92`: authorized lead and branch verified, clean tree, remote refs unchanged, only PROJECT.md changed since candidate, local health returned RSVP 1.1 and all three runtime source hashes matched. Prior local verification retained; no full rerun or claim of individual physical-device, native share or production checks.

WP-M01 through WP-03 complete. Owner requested completion up to a separate Push + PR instruction. Explicit preparation authority: disable only Cloudflare preview branch builds for rsvp, pin the verified existing D1 UUID in this public repo and prepare automatic checked, additive initialization in the Worker. Past events need no manual carry-over; no purge, new DB or remote data operation. This supersedes the separate manual schema-before-code sequence in design §5. Preserve accepted UI and requalify changed initialization and packaging per §11. **Release BLOCKED:** push/PR await owner instruction. Merge, deployment, production D1 operations and AC22 require separate authority; main builds deploy automatically.

Owner accepted Thai-first contextual confirmation after testing 357cd3f. BL-005 / AC11: on leaving Going, show the selected attendance in everyday Thai, the names and saved answers that will be cleared, and the independent choices that will remain. Require explicit confirmation, reset it if the attendance changes, and hide it on returning to Going. Preserve all eligibility, privacy, history and save rules. Guest activity wording only; no bilingual framework or storage change.

After trying e6c1391 the owner accepted the [preview interaction](docs/activity-preview.html) at 96e786c and authorized continued V1.1 integration under existing WP-02/03 local-only authority. BL-005 adds organizer-defined single-choice options, optional response, explicit undecided separate from blank, per-option private recap. Keep Living Invitation styling, themes and motion; wrap long answers in selectable cards. Keep attendance and meals independent. See design §§9–10 for additive contract and acceptance.

**Prior candidate 357cd3f582623bf3d099cd54e3c04ae83185af4a**, from 96e786c on release/v1.1. Local integration, regression, migration and restore PASS; [evidence §10](docs/V1.1_DESIGN.md). Thai confirmation follow-up from dbedcca: preview, flows, choices, activities, recovery, guest and five-fixture smoke PASS. In-app demo saved Going for Demo (Sample), then displayed the unsubmitted Not going warning. Earlier server stopped, old temp data left separate. Pre-PR synthetic server at http://127.0.0.1:8787 from `%TEMP%\opencode\rsvp-NwOysC` (all four JS and four SQL source hashes matched). Availability after session not guaranteed. To stop this instance only:

```powershell
$p = Get-CimInstance Win32_Process -Filter "ProcessId=41828 AND ParentProcessId=36164"
if ($p.Name -eq 'node.exe' -and $p.CommandLine -match 'tests/uat\.mjs' -and $p.CreationDate.ToString('yyyyMMddHHmmss') -eq '20261220145936') { taskkill /PID 41828 /T /F }
```

### Historical candidate checkpoint — 2026-12-20 12:54 ICT

Accepted sources above → WP-M01 2411b89 → WP-01 d26267c → WP-02 06a20c3 → **WP-03 integrated UAT candidate e6c13911bb11b6902c389e8e35b40aa91fc4730d**. Subsequent handover-only commit changes this record. All four internal gates PASS. AC01–21 local synthetic evidence, failure/retest history and limitations: [design §8](docs/V1.1_DESIGN.md#8-integrated-engineering-evidence--2026-12-20). No open local blocking findings. Final recovery run SHA-256 over original tables before/after: `bafc936fd538a14d5bba52744ef68048a48185e2ccc480c07a4a43846d430ce1`; full snapshot before/after restore: `f55d46fdc32cabcdef0eb2ab4ca603d1943b20036edc583066fa8ae82d77d0b1`. Synthetic timestamps and random IDs vary across runs.

Next authorized action: owner integrated UAT only, [Thai checklist and start instructions](README.md#ทดสอบ-rsvp-v11-ในเครื่อง-owner-uat). Wrangler local 127.0.0.1:8787, synthetic-only, initial handover snapshot `%TEMP%\opencode\rsvp-94v77N` (all three source SHA-256 values matched workspace). Session persistence not guaranteed. To stop only the initial background server in PowerShell:

```powershell
$p = Get-CimInstance Win32_Process -Filter "ProcessId=30780 AND ParentProcessId=10640"
if ($p.Name -eq 'node.exe' -and $p.CommandLine -match 'tests/uat\.mjs' -and $p.CreationDate.ToString('yyyyMMddHHmmss') -eq '20261220125139') { taskkill /PID 30780 /T /F }
```

Ready to Release BLOCKED: owner UAT NOT TESTED, WP-04/AC22 OUT OF SCOPE. Verify production authority, data handling, quotas, binding, version, triggers, backup fidelity, recovery and reconciliation per §5 before release. No real data, push, merge, remote runtime or deployment authorized. One owner clarification (lead processing). No delegated/independent review. Session counters at WP-03 postflight (~20 min): 99,619 input / 32,011 output tokens reported by local session metadata; no billing inference.

## Change history
2026-12-20 — WP-02 on d26267c9a8ce9d16c58fda44c05931cd6ac2643d. Before integration `tests/proof.mjs` actual local D1 ordered parent/child writes and CHECK, UNIQUE, FK rollback PASS; `tests/preview.mjs` 360px confirm/cancel PASS. AC08–16 `tests/activities.mjs` PASS including injected mid-save CHECK and competing revision/cap writes. `tests/flows.mjs` twice timed out on valid /admin/new with a small PNG (no invalid fields/JS exceptions): synchronous nested requestSubmit suppressed. FIX schedule submission after current submit returns; Chrome rerun PASS including image and activity flow. `tests/guest.mjs` regression PASS. Self-review: batch organizer roster with answers for consistent counts. Next WP-03 integrated rerun, migration/recovery and limits. Product SHA identified by WP-02 commit.
2026-12-20 — WP-M01 2411b89 static PASS: clean local and remote refs matched both expected SHAs, ancestor and both runtime blobs matched; v0.5 tag checked, five records only, no AC/table row changes. WP-01 `node tests/guest.mjs` AC01–07 local PASS (Miniflare 5.20261216.0 from Wrangler 4.176.0, workerd 1.20261216.1, Node 24.14.1, headless Chrome). Harness failures: v5 rejected old option format, implicit import missed living.js, desktop 1265 client vs 1280 viewport with scrollbar. Converted options, explicit modules, compare scroll to client width; rerun passed. No change to expected behavior. Next: prove D1 transaction gate and preview WP-02. Product identity: WP-01 commit containing this entry.
2026-12-16 — initial candidate; owner subsequently approved Living Invitation V1.0 scope, including motion and six themes. Implemented refinement without extra infrastructure.
2026-12-17 — Owner reported V1.0 UAT complete; approved V1.1 WP-00 scope freeze and documentation on release/v1.1 only.

## Production deployment and corrective action — 2026-12-16
Owner-provided build log: initial deployment failed at D1 provisioning (account database count quota); retry succeeded at 11:47 ICT, Worker rsvp bound to rsvp-db, URL https://rsvp.phil-tbm.workers.dev, version 27a1dfbf-955f-46a7-bd1a-8586452aa592. Owner screenshots confirm home page rendering, ADMIN_KEY secret present and DB binding configured. Owner then reported /admin/auth rejecting the private-link submission with "Invalid request origin". Root cause strongly supported by source and browser documentation: no-referrer policy can send Origin: null for native form POSTs, conflicting with the strict same-origin check. Corrective action in commit 978c966: change Referrer-Policy to same-origin; retain strict Origin equality, secret verification, CSP and cookie protection. This applies to all native forms, including guest RSVP and organizer edits. Source parse PASS; integrated regression remains NOT TESTED; local browser reproduction was blocked by environment policy. Redeploy and verify authentication, event creation, RSVP submission, duplicate rejection and status update. Do not mark operational acceptance until confirmed. No database migration or secret rotation required for this fix.
