# RSVP. — Good times, together.

Living Invitation V1.0 — operating baseline; owner reported UAT complete 2026-12-17. This development branch contains V1.1 WP-00 documentation only. Mobile-first invitations and a private desktop organizer recap. No guest accounts. Cloudflare Workers + D1 only.

## Current production
https://rsvp.phil-tbm.workers.dev — existing Worker rsvp, binding DB -> rsvp-db. Do not recreate or rebind the database. Existing event URLs and ADMIN_KEY stay unchanged. V1.1 is not deployed.

## Initial deployment reference (V1.0; do not rerun provisioning for V1.1)
1. Open Workers & Pages → Create application → Import a repository (Workers, not Pages). Connect the existing GitHub repo FillGH/RSVP, branch main; name the Worker rsvp. No custom build command; deploy command: `npx wrangler deploy`. Wrangler can automatically provision the D1 binding DB. If unavailable, create a D1 database rsvp-db, add its database_id to wrangler.jsonc and redeploy. Do not bind an unrelated database.
2. In the Worker settings, Variables and Secrets, set a Secret named ADMIN_KEY, at least 32 random characters. Generate locally with PowerShell: `[guid]::NewGuid().ToString("N") + [guid]::NewGuid().ToString("N")`. Never commit/share it. Keep Workers Free and confirm remaining shared account quota; no R2 or paid add-on needed.
3. Open and privately bookmark `https://YOUR-WORKER.workers.dev/admin#YOUR_ADMIN_KEY` using your actual hostname and secret. Activation removes the fragment and remembers the browser via an HttpOnly cookie for 30 days. Keep the original link securely. Do not distribute it. The database tables initialize automatically on the first database-backed request.

## Use
- Six built-in invitation themes (General, Gift Exchange, Retirement, Celebration, Dinner Party, Birthday). Ambient CSS motion, pause control and device reduced-motion preference; no external animation services. Counters animate on page load/refresh, not live polling.
- Event / Guest List tabs, name search, duplicate warning while typing from the loaded roster, database uniqueness on save, confirmation card and same-browser status updates. Names remain fixed after submission; ask the organizer for corrections.
- Calendar downloads an .ics file using Thailand start time; no end time is assumed. Native share falls back to copying the event link. Organizer can copy recap and names by status.
- Organizer: create/edit events, copy guest links, recap, close/reopen RSVP, archive/restore, remove incorrect replies and images.
- Guest: see details and images, enter nickname and given name, choose Going / Maybe / Not going. Display: Nickname (First name). Same browser can update its own reply; matching normalized name pairs from a different browser are blocked. If necessary, organizer removes the old reply. No identity verification or roster.
- Three JPG/PNG/WebP images maximum per event, each <=600 KB after compression. Compatible browsers compress larger images; otherwise resize manually.
- Anyone holding a guest link sees the invitation and all response names/statuses; it is unlisted, not access-controlled. Do not upload confidential or unrelated personal information. Archive preserves history and does not revoke guest links. Do not use for sensitive events without appropriate controls.
- Total responses = Going + Maybe + Not going. No response rate or nonrespondent count without roster.

## Minimal pre-share check (not a pilot)
Create a temporary event with theme and image. On a phone open the guest link, submit Going, verify confirmation/confetti, change to Maybe, verify total stays 1 and guest list/search. In another browser with no cookie, enter the same name pair, verify warning and blocked duplicate; also verify /admin is blocked. Check Calendar download, Share/Copy recap/list, Pause Motion and reduced-motion device preference. Close RSVP and confirm new replies are blocked. Remove test response and archive test event. Use real events only after these checks and applicable workplace data approval.

## V1.1 development handover
- [PROJECT.md](PROJECT.md): engineering baseline and authority; [BACKLOG.md](BACKLOG.md): six frozen design inputs; [Technical Design](docs/V1.1_DESIGN.md): schema/write/migration and 22 ACs.
- Branch release/v1.1, base ea7e5d17f4a569473837b3ee16cea606ee50f067. WP-00 documents only. Feature implementation, merge, migration and deploy require separate authorization. Do not deploy development branch or use production D1 for tests. Check Cloudflare branch build settings before later runtime changes; no preview deployment authorized.
- When authorized, use npm install, npm run check, and wrangler dev --local with isolated temporary persistence and synthetic data only. No --remote, production credentials or production guest data in development. Put a synthetic ADMIN_KEY in untracked .dev.vars. Current runtime files unchanged in WP-00.
- Release: verify existing database UUID/binding, export before consequential migration, verify recovery, additive migration only, reconcile old data, preserve links/cookies and no destructive rollback. Free-tier quotas apply across account. See design for release gates.

## Status
V1.0 deployment and operational screenshots supplied by owner; UAT completion reported 2026-12-17. Not every historical AC was independently witnessed. V1.1 runtime AC01–22 NOT TESTED, implementation not approved. No new production version claimed.
