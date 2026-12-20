const labels={yes:'Joining',maybe:'Maybe',no:'Not joining'}
const guestLabels={yes:'ร่วมกิจกรรม',maybe:'ยังไม่แน่ใจ',no:'ไม่ร่วมกิจกรรม'}
const guestRule=a=>a.rule==='onsite'?'เฉพาะคนที่มางาน':'ตอบได้แม้ไม่ได้มางาน'
const savedLabel=a=>a.options?answerLabels(a)[a.answer]:guestLabels[a.answer]
const ruleName=a=>a.rule==='onsite'?'On-site Only':'Independent'
function optionsQuery(db,event,activeOnly){
 return db.prepare(`SELECT o.activity_id,o.id,o.label FROM rsvp_activity_options o
  JOIN rsvp_activities a ON a.event_id=o.event_id AND a.id=o.activity_id
  WHERE o.event_id=? ${activeOnly?'AND a.archived=0':''} ORDER BY o.position`).bind(event)
}
function attachOptions(items,options){
 const byActivity=new Map(items.map(a=>[a.id,a]))
 for(const opt of options)(byActivity.get(opt.activity_id).options??=[]).push(opt)
 return items
}
const answerLabels=a=>a.options?Object.fromEntries(a.options.map(o=>[o.id,o.label])):labels
export function personal(items,mine,esc){
 if(!mine||!items.length)return ''
 return `<div class="activities"><h3>คำตอบกิจกรรมของคุณ</h3>${items.map(a=>{
  const answer=a.rule==='onsite'&&mine.status!=='yes'?guestRule(a):savedLabel(a)||'ยังไม่ได้ตอบ'
  return `<p>${esc(a.title)} · ${esc(answer)}</p>`
 }).join('')}</div>`
}
export const configSQL='COALESCE((SELECT revision FROM rsvp_activity_config WHERE event_id=?),0)'
export async function guestState(db,event,guest,mineSQL){
 const [config,own,active,options]=await db.batch([
  db.prepare(`SELECT ${configSQL} AS revision`).bind(event),
  db.prepare(mineSQL).bind(event,guest),
  db.prepare(`SELECT a.id,a.title,a.rule,COALESCE(x.option_id,r.status) AS answer FROM rsvp_activities a
   LEFT JOIN rsvp_activity_responses r ON a.event_id=r.event_id AND a.id=r.activity_id AND r.guest=?
   LEFT JOIN rsvp_choice_answers x ON a.event_id=x.event_id AND a.id=x.activity_id AND x.guest=?
   WHERE a.event_id=? AND archived=0 ORDER BY a.created_at,a.id`).bind(guest,guest,event),
  optionsQuery(db,event,true)
 ])
 return {config:config.results[0].revision,mine:own.results[0],items:attachOptions(active.results,options.results)}
}
export function answerWrites(db,event,guest,status,f,items,config){
 const allowed=new Set(['nickname','first_name','status','config','rev','clear',...items.map(a=>'a-'+a.id)])
 for(const [k,v] of f)if(!allowed.delete(k)||typeof v!=='string')return null
 if(f.has('config')!==f.has('rev')||(f.get('config')??'0')!==String(config))return null
 if(items.length&&!f.has('config'))return null
 const writes=[],lock=[]
 for(const a of items){
  const value=f.get('a-'+a.id)
  const blocked=a.rule==='onsite'&&status!=='yes'
  if(blocked){
   if(value||a.answer&&f.get('clear')!=='yes')return null
  }else if(value!==''&&!Object.hasOwn(answerLabels(a),value))return null
  const table=a.options?'rsvp_choice_answers':'rsvp_activity_responses'
  const column=a.options?'option_id':'status'
  if(a.options&&value)lock.push(a.id)
  if(value)writes.push(db.prepare(`INSERT INTO ${table} VALUES(?,?,?,?,strftime('%Y-%m-%dT%H:%M:%fZ','now'))
   ON CONFLICT(event_id,activity_id,guest) DO UPDATE SET ${column}=excluded.${column},updated_at=excluded.updated_at`)
   .bind(event,a.id,guest,value))
  else if(a.answer)writes.push(db.prepare(`DELETE FROM ${table} WHERE event_id=? AND activity_id=? AND guest=?`).bind(event,a.id,guest))
 }
 if(lock.length)writes.push(db.prepare(`UPDATE rsvp_custom_questions SET locked=1
  WHERE event_id=? AND locked=0 AND activity_id IN (${lock.map(()=>'?').join(',')})`).bind(event,...lock))
 return writes
}

export async function manage(db,event,f,id,guarded){
 const action=f.get('action'),create=action==='create',rename=action==='rename'
 const edit=action==='edit-options',custom=edit||create&&f.get('format')==='custom'
 if(!['create','rename','archive','restore','edit-options'].includes(action))return false
 const fields=new Set(['config','action',create?'rule':'activity'])
 if(create||rename||edit)fields.add('title')
 if(create)fields.add('format')
 if(rename)fields.add('confirm')
 for(const [k,v] of f)if(typeof v!=='string'||!(custom&&k==='option'||fields.delete(k)))return false
 if(create&&!['standard','custom'].includes(f.get('format')??'standard'))return false
 const options=f.getAll('option').map(v=>v.trim().replace(/\s+/g,' '))
 if(custom&&(options.length<2||options.length>12||
  options.some(v=>!v||[...v].length>160||v.includes('\0'))||
  new Set(options.map(v=>v.normalize('NFKC').toLowerCase())).size!==options.length))return false
 const rev=f.get('config'),activity=create?id():f.get('activity'),rule=f.get('rule')
 const title=f.get('title')?.trim()
 if(!/^(0|[1-9]\d*)$/.test(rev)||!/^[a-f0-9]{32}$/.test(activity))return false
 if((create||rename||edit)&&(!title||[...title].length>80||title.includes('\0')))return false
 if(create&&!['independent','onsite'].includes(rule))return false
 let condition=`EXISTS(SELECT 1 FROM events WHERE id=?) AND ${configSQL}=?`
 const args=[event,event,Number(rev)]
 if(create||action==='restore'){
  condition+=' AND (SELECT count(*) FROM rsvp_activities WHERE event_id=? AND archived=0)<5'
  args.push(event)
 }
 if(!create){
  condition+=` AND EXISTS(SELECT 1 FROM rsvp_activities a WHERE event_id=? AND id=? AND archived=?`
  args.push(event,activity,Number(action==='restore'))
  if(action==='restore'){
   for(const table of ['rsvp_activity_responses','rsvp_choice_answers'])condition+=` AND (a.rule='independent' OR NOT EXISTS(
    SELECT 1 FROM ${table} r JOIN replies p USING(event_id,guest)
    WHERE r.event_id=a.event_id AND r.activity_id=a.id AND p.status!='yes'))`
  }
  if(rename||edit)condition+=` AND ${rename?'NOT':''} EXISTS(SELECT 1 FROM rsvp_custom_questions q
   WHERE q.event_id=a.event_id AND q.activity_id=a.id ${edit?'AND q.locked=0':''})`
  condition+=')'
  if(rename&&f.get('confirm')!=='yes'){
   condition+=' AND NOT EXISTS(SELECT 1 FROM replies WHERE event_id=?)'
   args.push(event)
  }
 }
 const change=create?db.prepare(`INSERT INTO rsvp_activities(event_id,id,title,rule,created_at)
  VALUES(?,?,?,?,strftime('%Y-%m-%dT%H:%M:%fZ','now'))`).bind(event,activity,title,rule)
  :rename||edit?db.prepare('UPDATE rsvp_activities SET title=? WHERE event_id=? AND id=?').bind(title,event,activity)
  :db.prepare('UPDATE rsvp_activities SET archived=? WHERE event_id=? AND id=?').bind(Number(action==='archive'),event,activity)
 const changes=[change]
 if(custom){
  changes.push(db.prepare(create?'INSERT INTO rsvp_custom_questions(event_id,activity_id) VALUES(?,?)'
   :'DELETE FROM rsvp_activity_options WHERE event_id=? AND activity_id=?').bind(event,activity))
  changes.push(db.prepare(`INSERT INTO rsvp_activity_options(event_id,activity_id,id,position,label)
   VALUES ${options.map(()=>'(?,?,?,?,?)').join(',')}`)
   .bind(...options.flatMap((v,i)=>[event,activity,id(),i,v])))
 }
 try{
  await guarded(db,condition,args,[...changes,db.prepare(`INSERT INTO rsvp_activity_config VALUES(?,1)
   ON CONFLICT(event_id) DO UPDATE SET revision=revision+1`).bind(event)])
  return true
 }catch(e){if(String(e).includes('CHECK'))return false;throw e}
}

export async function organizer(db,event,roster,esc,copy){
 const [config,definitions,answers,people,options]=await db.batch([
  db.prepare(`SELECT ${configSQL} AS revision`).bind(event),
  db.prepare(`SELECT a.*,q.locked FROM rsvp_activities a LEFT JOIN rsvp_custom_questions q
   ON q.event_id=a.event_id AND q.activity_id=a.id WHERE a.event_id=? ORDER BY archived,created_at,id`).bind(event),
  db.prepare(`SELECT activity_id,guest,status FROM rsvp_activity_responses WHERE event_id=?
   UNION ALL SELECT activity_id,guest,option_id FROM rsvp_choice_answers WHERE event_id=?`).bind(event,event),
  roster,optionsQuery(db,event,false)
 ])
 attachOptions(definitions.results,options.results)
 const rows=people.results
 const active=definitions.results.filter(a=>!a.archived).length
 const form=(action,label,a,inside='')=>`<form method="post" action="/admin/event/${event}/activity">
  <input type="hidden" name="config" value="${config.results[0].revision}">
  <input type="hidden" name="action" value="${action}">
  ${a?`<input type="hidden" name="activity" value="${a.id}">`:''}
  ${inside}<button class="${action==='create'?'':'secondary'}">${label}</button></form>`
 const title=value=>`<label>Activity title / คำถาม<input name="title" required maxlength="80" placeholder="เช่น อยากร่วมแลกของขวัญแบบไหน?" value="${esc(value)}"></label>`
 const optionFields=opts=>`<fieldset class="option-editor" ${opts?'':'hidden disabled'}>
  <legend>ตัวเลือกคำตอบ</legend><small>เลือกตอบได้ 1 ข้อ · เพิ่มได้ 2–12 ตัวเลือก ไม่ซ้ำกัน</small>
  <div data-options>${(opts||[{label:''},{label:''}]).map((o,i)=>`<div class="option-row">
   <textarea name="option" rows="2" required maxlength="160" placeholder="ตัวเลือกที่ ${i+1}" aria-label="ตัวเลือกที่ ${i+1}">${esc(o.label)}</textarea>
   <button type="button" data-remove aria-label="ลบตัวเลือกที่ ${i+1}">×</button></div>`).join('')}</div>
  <button type="button" data-add class="secondary">＋ เพิ่มตัวเลือก</button>
  <small>เมื่อมีคนเลือกคำตอบครั้งแรก คำถามและตัวเลือกจะถูกล็อก</small></fieldset>`
 const builder=`<div class="split"><label>รูปแบบคำตอบ<select name="format">
  <option value="standard">Joining / Maybe / Not joining</option>
  <option value="custom">กำหนดตัวเลือกเอง</option></select></label>
  <label>Eligibility<select name="rule"><option value="independent">Independent · any RSVP</option><option value="onsite">On-site Only · Going</option></select></label></div>
  ${title('')}${optionFields()}`
 function recap(a){
  const map=new Map(answers.results.filter(r=>r.activity_id===a.id).map(r=>[r.guest,r.status]))
  const groups={...answerLabels(a)}
  if(!a.archived)Object.assign(groups,{blank:'Unanswered',blocked:'Not eligible'})
  const buckets=Object.fromEntries(Object.keys(groups).map(k=>[k,[]]))
  for(const r of rows){
   const k=!a.archived&&a.rule==='onsite'&&r.status!=='yes'?'blocked':map.get(r.guest)||'blank'
   buckets[k]?.push(`${r.nickname} (${r.first_name})`)
  }
  const edit=a.options?(a.locked?'<p class="muted">ล็อกคำถามและตัวเลือกแล้ว · หากต้องการเปลี่ยน ให้เก็บกิจกรรมนี้ในประวัติแล้วสร้างใหม่</p>'
   :`<details><summary>แก้ไขคำถามและตัวเลือก</summary>${form('edit-options','บันทึกการแก้ไข',a,title(a.title)+optionFields(a.options))}</details>`)
   :`<details><summary>Rename</summary>${form('rename','Save title',a,title(a.title)+(rows.length?'<label><input type="checkbox" style="width:auto" name="confirm" value="yes" required> Keep existing answers under this new title</label>':''))}</details>`
  return `<section class="group activity-recap"><span class="pill">${ruleName(a)}</span><h3>${esc(a.title)}</h3>
   ${a.archived?'<strong>Archived · historical answers</strong>':''}
   ${Object.entries(groups).map(([k,label])=>`<details><summary>${esc(label)} · ${buckets[k].length}</summary>
    <p class="details">${esc(buckets[k].join('\n'))}</p>${copy(a.options?'Copy names':'Copy '+label,buckets[k].join('\n'))}</details>`).join('')}
   ${a.archived?form('restore','Restore',a):edit+form('archive','Archive activity',a)}</section>`
 }
 const activities=`<section id="activities" class="panel activities"><h2>Activities · ${active}/5 active</h2>
 ${active?`<p>Expected meals: ${rows.filter(r=>r.status==='yes').length} · Going only. People may join multiple activities.</p>`:''}
 ${active<5?`<div class="activity-builder">${form('create','Add activity',null,builder)}</div>`:''}
 <div class="grid">${definitions.results.map(recap).join('')}</div></section>`
 return {rows,activities}
}
function cards(a,esc){
 return `<div class="question">
  <span class="pill">${guestRule(a)}</span>
  <fieldset ${a.rule==='onsite'?'data-onsite':''}>
   <legend>${esc(a.title)}</legend>
   <small>เลือกได้ 1 ข้อ</small>
   ${a.options.map(o=>`<label class="answer-card"><input type="radio" name="a-${a.id}" value="${o.id}" ${a.answer===o.id?'checked':''}><span>${esc(o.label)}</span></label>`).join('')}
   <label class="skip"><input type="radio" name="a-${a.id}" value="" ${a.answer?'':'checked'}> เว้นคำตอบไว้ก่อน</label>
  </fieldset>${a.rule==='onsite'?'<small hidden>เลือก “เข้าร่วม” ก่อน จึงจะตอบข้อนี้ได้</small>':''}</div>`
}
function clearingNotice(items,esc){
 const removed=items.filter(a=>a.rule==='onsite'&&a.answer)
 if(!removed.length)return ''
 const independent=items.filter(a=>a.rule==='independent')
 return `<aside class="clear-notice" aria-labelledby="clear-title">
  <div aria-live="polite">
   <h3 id="clear-title">เปลี่ยนเป็น “<span data-status>ขอคิดก่อน” หรือ “ไม่เข้าร่วม</span>” ใช่ไหม?</h3>
   <p>ถ้ากดบันทึก เราจะล้างคำตอบเหล่านี้ เพราะเป็นกิจกรรมสำหรับคนที่มางานเท่านั้น</p>
   <ul>${removed.map(a=>`<li><b>${esc(a.title)}</b> — ${esc(savedLabel(a))}</li>`).join('')}</ul>
   <div data-kept hidden><b>คำตอบที่จะเก็บไว้</b>
    <ul>${independent.map(a=>`<li data-field="a-${a.id}">${esc(a.title)} — <span></span></li>`).join('')}</ul>
   </div>
   <p>ถ้ากลับมาเข้าร่วมภายหลัง ต้องตอบข้อที่ล้างไปอีกครั้ง</p>
  </div>
  <label><input type="checkbox" name="clear" value="yes">ฉันเข้าใจและยืนยันการเปลี่ยนแปลงนี้</label>
 </aside>`
}
export function choices(items,esc,theme){
 if(!items.length)return ''
 return `<section class="activities" style="--choice:${theme?.color||'#203d35'};--tint:${theme?.accent||'#d1ddd1'}"><h3>กิจกรรมเพิ่มเติม</h3>
 <small>เลือกตอบเฉพาะข้อที่ต้องการได้เลย</small>
 ${items.map(a=>a.options?cards(a,esc):`<label for="a-${a.id}">${esc(a.title)} · ${guestRule(a)}</label>
  <select id="a-${a.id}" name="a-${a.id}" ${a.rule==='onsite'?'data-onsite':''}>
  <option value="">ยังไม่ได้ตอบ</option>${Object.entries(guestLabels).map(([k,v])=>`<option value="${k}" ${a.answer===k?'selected':''}>${v}</option>`).join('')}</select>
  ${a.rule==='onsite'?'<small hidden>เลือก “เข้าร่วม” ก่อน จึงจะตอบข้อนี้ได้</small>':''}`).join('')}
 ${clearingNotice(items,esc)}</section>`
}
export const eligibility=String.raw`(function eligibility(form){
 const clear=form.elements.clear
 const notice=form.querySelector('.clear-notice')
 function showKept(){
  const kept=notice.querySelector('[data-kept]')
  let any=false
  for(const row of kept.querySelectorAll('[data-field]')){
   const field=form.elements.namedItem(row.dataset.field)
   row.hidden=!field.value
   if(row.hidden)continue
   any=true
   const option=field.selectedOptions?.[0] || Array.from(field).find(el=>el.checked).labels[0]
   row.querySelector('span').textContent=option.textContent.trim()
  }
  kept.hidden=!any
 }
 function update(){
  const status=form.elements.status.value
  const blocked=status!=='yes'
  for(const el of form.querySelectorAll('[data-onsite]')){
   el.disabled=blocked
   el.nextElementSibling.hidden=!blocked
  }
  if(clear){
   notice.hidden=!blocked
   if(blocked){
    notice.querySelector('[data-status]').textContent=status==='maybe'?'ขอคิดก่อน':'ไม่เข้าร่วม'
    showKept()
   }
   clear.required=blocked
   clear.checked=false
  }
 }
 form.querySelectorAll('[name=status]').forEach(input=>input.addEventListener('change',update))
 if(clear)form.addEventListener('change',e=>{
  if(!notice.hidden&&e.target.name.startsWith('a-'))showKept()
 })
 window.addEventListener('pageshow',update)
 update()
})`
