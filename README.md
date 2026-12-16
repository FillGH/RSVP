# RSVP. — Good times, together.

V1.0 implementation candidate. Mobile-first invitations and a private desktop organizer recap. No guest accounts. Cloudflare Workers + D1 only.

## Deploy on Cloudflare
1. Open Workers & Pages → Create application → Import a repository (Workers, not Pages). Connect the existing GitHub repo FillGH/RSVP, branch main; name the Worker rsvp. No custom build command; deploy command: `npx wrangler deploy`. Wrangler can automatically provision the D1 binding DB. If unavailable, create a D1 database rsvp-db, add its database_id to wrangler.jsonc and redeploy. Do not bind an unrelated database.
2. In the Worker settings, Variables and Secrets, set a Secret named ADMIN_KEY, at least 32 random characters. Generate locally with PowerShell: `[guid]::NewGuid().ToString("N") + [guid]::NewGuid().ToString("N")`. Never commit/share it. Keep Workers Free and confirm remaining shared account quota; no R2 or paid add-on needed.
3. Open and privately bookmark `https://YOUR-WORKER.workers.dev/admin#YOUR_ADMIN_KEY` using your actual hostname and secret. Activation removes the fragment and remembers the browser via an HttpOnly cookie for 30 days. Keep the original link securely. Do not distribute it. The database tables initialize automatically on the first database-backed request.

## Use
- Organizer: create/edit events, copy guest links, recap, close/reopen RSVP, archive/restore, remove incorrect replies and images.
- Guest: see details and images, enter nickname and given name, choose Going / Maybe / Not going. Display: Nickname (First name). Same browser can update its own reply; matching normalized name pairs from a different browser are blocked. If necessary, organizer removes the old reply. No identity verification or roster.
- Three JPG/PNG/WebP images maximum per event, each <=600 KB after compression. Compatible browsers compress larger images; otherwise resize manually.
- Anyone holding a guest link sees the invitation and all response names/statuses; it is unlisted, not access-controlled. Do not upload confidential or unrelated personal information. Archive preserves history and does not revoke guest links. Do not use for sensitive events without appropriate controls.
- Total responses = Going + Maybe + Not going. No response rate or nonrespondent count without roster.

## Minimal pre-share check (not a pilot)
Create a temporary event; on a phone open the guest link and submit Going then change to Maybe. Check total stays 1 in organizer recap; close RSVP and confirm submissions are blocked. Open /admin in another browser without the private link and confirm management is blocked. Remove the test response and archive the temporary event. Check invitation image display. Use real events only after these checks and applicable workplace data approval.

## Status
Source committed; production deployment and integrated device/D1 verification remain NOT TESTED. No live URL is assumed. See PROJECT.md. For local development use npm install, npm run check, npm run dev. Put ADMIN_KEY in untracked .dev.vars for local use. Export D1 before consequential upgrades. Free-tier limits apply across the account; requests may fail when exhausted.
