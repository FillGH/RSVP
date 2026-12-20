# RSVP. — Good times, together.

Living Invitation V1.0 — operating baseline; owner reported UAT complete 2026-12-17. V1.1 passed owner UAT and is prepared for a pull request. Mobile-first invitations and a private desktop organizer recap. No guest accounts. Cloudflare Workers + D1 only.

Starter Kit v0.4 → targeted v0.5: README (use), PROJECT (decisions), AGENTS (rules). DEFINE → DESIGN → BUILD → VERIFY → OPERATE → LEARN. Ready to Build and Ready to Release gates in PROJECT. Eight mandatory rule groups in AGENTS; risk-triggered controls required, optional capabilities selected for value.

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
- Branch release/v1.1, base ea7e5d17f4a569473837b3ee16cea606ee50f067. Preview branch builds are disabled. **Merging into main triggers a production deploy.** Do not enable auto-merge. Check release authority and Cloudflare settings again before merging.
- V1.1 pins the existing D1 ID. On the first database-backed request per Worker isolate, the Worker compares the schema to the bundled SQL and adds only missing tables and indexes in one batch. Existing events remain available. No manual import, database reset or new database is required. On an incompatible schema, stop and investigate; never drop conflicting objects to bypass the check. `/health` alone does not test DB readiness.
- Use the isolated launcher below for local tests. No --remote, production credentials or production guest data in development. `node tests/startup.mjs` exercises Wrangler dry-run output on isolated local D1 and compares the baseline DDL with the accepted Git commit (requires local Git history).
- Release: verify existing database UUID/binding, export before consequential migration, verify recovery, additive migration only, reconcile old data, preserve links/cookies and no destructive rollback. Free-tier quotas apply across account. See design for release gates.

## Status
See PROJECT for current evidence and remaining release gates.

## ทดสอบ RSVP V1.1 ในเครื่อง (Owner UAT)

ใช้ Chrome บนเครื่องนี้กับข้อมูลสมมติเท่านั้น เปิดหน้าต่างปกติสำหรับผู้จัด และ Incognito สำหรับแขก แนะนำใช้ Device Toolbar กว้าง 390px สำหรับแขก ลิงก์ 127.0.0.1 ใช้ได้เฉพาะเครื่องที่เปิดเซิร์ฟเวอร์

| ลิงก์ | ค่าเริ่มต้น |
|---|---|
| [Organizer Hub](http://127.0.0.1:8787/admin#synthetic-local-organizer-0123456789) | ลิงก์จำลองสำหรับเข้าใช้งานในเครื่องเท่านั้น |
| [Legacy picnic](http://127.0.0.1:8787/e/11111111111111111111111111111111) | ไม่มี Activity |
| [Gift lab](http://127.0.0.1:8787/e/22222222222222222222222222222222) | Gift exchange แบบ Independent |
| [Workshop dinner](http://127.0.0.1:8787/e/33333333333333333333333333333333) | Gift exchange และ Workshop แบบ On-site Only |
| [งานเลี้ยงส่งท้ายปี](http://127.0.0.1:8787/e/77777777777777777777777777777777) | คำถามแลกของขวัญแบบกำหนดเอง 4 ตัวเลือก |
| [งานเลี้ยงทีม](http://127.0.0.1:8787/e/99999999999999999999999999999999) | ทดลองเปลี่ยนใจหลังเลือกเมนูอาหาร รถรับส่ง และฝากของขวัญ |

ทุกงานเริ่มด้วย Alpha (Fixture) = Going และ Zulu (Fixture) = Maybe โดย Alpha ตอบ Joining ในกิจกรรมแบบเดิม ส่วนคำถามแบบกำหนดเองทั้งคู่ยังไม่ตอบ

**ลองคำเตือนภาษาไทย:** ในงานเลี้ยงทีม ตอบเข้าร่วม เลือกข้อแรกของทั้งสามกิจกรรมแล้วบันทึก กด Change my response แล้วเลือก “ขอคิดก่อน” หรือ “ไม่เข้าร่วม” ระบบจะแจ้งว่าเมนูอาหารและรถรับส่งจะถูกล้าง ส่วนการฝากของขวัญจะเก็บไว้ ต้องติ๊กยืนยันและกดบันทึกจึงจะมีผล ถ้ายังไม่ได้บันทึก ให้เลือก “เข้าร่วม” เพื่อกลับไปใช้คำตอบเดิม

**ลองตัวเลือกใหม่ก่อน:** เปิด Organizer Hub แล้วไปที่ [Activities ของงานเลี้ยงส่งท้ายปี](http://127.0.0.1:8787/admin/event/77777777777777777777777777777777#activities) ลองแก้คำถามที่เตรียมไว้ หรือเพิ่มกิจกรรมโดยเลือก **รูปแบบคำตอบ → กำหนดตัวเลือกเอง** ใส่คำถามไม่เกิน 80 ตัวอักษร และ 2–12 ตัวเลือกไม่ซ้ำกัน ข้อละไม่เกิน 160 ตัวอักษร เลือก Independent ถ้าคนไม่มางานก็ฝากของขวัญได้

เปิดหน้าแขกของงานนี้ เลือก Not going + ส่งของขวัญไปร่วมอย่างเดียว บันทึกแล้วรีเฟรชหน้าผู้จัด → ตอบ 3 คน อาหาร 1 คน ฝากของขวัญ 1 คน ยังไม่ตอบกิจกรรม 2 คน ตรวจ Copy names ลองเปลี่ยนเป็น “ยังไม่ตัดสินใจ” แล้วเปลี่ยนเป็น “เว้นคำตอบไว้ก่อน” → ครั้งแรกนับในตัวเลือก ครั้งหลังนับใน Unanswered เมื่อมีผู้เลือกคำตอบครั้งแรก ระบบล็อกคำถามและตัวเลือกไว้ แม้ผู้ตอบล้างคำตอบภายหลัง หากต้องการเปลี่ยนความหมายให้ Archive แล้วสร้างกิจกรรมใหม่

1. เปิด Legacy: เวลา 01:05 ไม่มีส่วนต่อท้าย ช่องชื่อว่าง ตัวอย่างเป็นตัวเอียง ตอบ Going ด้วย `Demo` / `Guest` → เห็นการยืนยัน จำนวนรวม 3 คน และไม่มีคำถามกิจกรรม
2. เปิด Guest list ดูชื่อสองคอลัมน์ในมือถือ 360–430px ตรวจป้ายลำดับเก่าไม่ทราบเวลา สลับ A–Z และค้นหา `Demo` → ยอดรวมคงเดิม เปลี่ยนเป็น Maybe จากหน้า Event → ยังมี 3 คน ลองชื่อเดิมต่างเบราว์เซอร์ → เตือนซ้ำ
3. ลอง Pause แล้วโหลดซ้ำ เปิด reduced motion ทดสอบ Share และ Calendar → ไม่มีเวลาเลิกที่สร้างขึ้นเอง เวลาเริ่ม 1 ม.ค. 2030 01:05 ไทย
4. เปิด Gift lab ตอบ Not going + Joining → Organizer เห็น 3 คำตอบ อาหาร 1 และ Gift Joining 2 รายชื่อกิจกรรมไม่แสดงใน Guest list
5. เปิด Workshop dinner ตอบ Going + Joining ทั้งคู่ เปลี่ยนเป็น Maybe → ต้องยืนยันก่อนล้าง Workshop ลองยกเลิกโดยกลับไป Going ก่อนบันทึก คำตอบยังอยู่ จากนั้นยืนยันและบันทึก Maybe → Gift ยัง Joining และ Workshop เป็น Not eligible กลับ Going อีกครั้ง → Workshop เป็น Unanswered
6. ที่ Organizer ลองเพิ่มกิจกรรมจนถึง 5 รายการ เปลี่ยนชื่อพร้อมยืนยัน Archive และ Restore → ยอดแยกแต่ละกิจกรรม ประวัติยังอยู่ ตรวจ Copy รายชื่อ อย่ารวมยอดกิจกรรมเป็นจำนวนคน ถ้า Archive Workshop ตอนมีคำตอบแล้วแขกเปลี่ยนเป็น Not going ต้อง Restore ไม่ได้
7. เปิดฟอร์มค้างไว้ แก้กิจกรรมในหน้า Organizer แล้วส่งฟอร์มเดิม → ระบบขอให้ทบทวนใหม่ ไม่มีข้อมูลถูกทับ ทดสอบปิด/เปิดรับคำตอบและ Archive งาน

**เริ่มใหม่** ใน PowerShell จากโฟลเดอร์โครงการ: `node tests/uat.mjs` (Node 24, Wrangler 4.176.0 ที่ติดตั้งไว้; หากขาดให้ใช้ `npm.cmd install --ignore-scripts --no-audit --no-fund --no-package-lock --no-save wrangler@4.176.0`) รอ `Ready on http://127.0.0.1:8787` แต่ละครั้งสร้างสำเนาใหม่ใน `%TEMP%\opencode` พร้อม D1 แยก ไม่ใช้ข้อมูลรอบก่อน ปิดด้วย Ctrl+C ในหน้าต่างที่เริ่ม หรือใช้คำสั่งหยุดเฉพาะรอบที่ส่งมอบใน PROJECT ห้ามเปิดให้เครื่องอื่นเข้าถึง
