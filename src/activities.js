const labels={yes:'Joining',maybe:'Maybe',no:'Not joining'}
const ruleName=a=>a.rule==='onsite'?'On-site Only':'Independent'
export function personal(items,mine,esc){
 if(!mine||!items.length)return ''
 return `<div class="activities"><h3>Your activities</h3>${items.map(a=>{
  const answer=a.rule==='onsite'&&mine.status!=='yes'?'Not eligible':labels[a.answer]||'Unanswered'
  return `<p>${esc(a.title)} · ${answer}</p>`
 }).join('')}</div>`
}
export const configSQL='COALESCE((SELECT revision FROM rsvp_activity_config WHERE event_id=?),0)'
export async function guestState(db,event,guest,mineSQL){
 const [config,own,active]=await db.batch([
  db.prepare(`SELECT ${configSQL} AS revision`).bind(event),
  db.prepare(mineSQL).bind(event,guest),
  db.prepare(`SELECT a.id,a.title,a.rule,r.status AS answer FROM rsvp_activities a
   LEFT JOIN rsvp_activity_responses r ON a.event_id=r.event_id AND a.id=r.activity_id AND r.guest=?
   WHERE a.event_id=? AND archived=0 ORDER BY a.created_at,a.id`).bind(guest,event)
 ])
 return {config:config.results[0].revision,mine:own.results[0],items:active.results}
}
export function answerWrites(db,event,guest,status,f,items,config){
 const allowed=new Set(['nickname','first_name','status','config','rev','clear',...items.map(a=>'a-'+a.id)])
 for(const [k,v] of f)if(!allowed.delete(k)||typeof v!=='string')return null
 if(f.has('config')!==f.has('rev')||(f.get('config')??'0')!==String(config))return null
 if(items.length&&!f.has('config'))return null
 const writes=[]
 for(const a of items){
  const value=f.get('a-'+a.id)
  const blocked=a.rule==='onsite'&&status!=='yes'
  if(blocked){
   if(value||a.answer&&f.get('clear')!=='yes')return null
  }else if(value!==''&&!Object.hasOwn(labels,value))return null
  if(value)writes.push(db.prepare(`INSERT INTO rsvp_activity_responses VALUES(?,?,?,?,strftime('%Y-%m-%dT%H:%M:%fZ','now'))
   ON CONFLICT(event_id,activity_id,guest) DO UPDATE SET status=excluded.status,updated_at=excluded.updated_at`)
   .bind(event,a.id,guest,value))
  else if(a.answer)writes.push(db.prepare('DELETE FROM rsvp_activity_responses WHERE event_id=? AND activity_id=? AND guest=?').bind(event,a.id,guest))
 }
 return writes
}

export async function manage(db,event,f,id,guarded){
 const action=f.get('action'),create=action==='create',rename=action==='rename'
 if(!['create','rename','archive','restore'].includes(action))return false
 const fields=new Set(['config','action',create?'rule':'activity'])
 if(create||rename)fields.add('title')
 if(rename)fields.add('confirm')
 for(const [k,v] of f)if(!fields.delete(k)||typeof v!=='string')return false
 const rev=f.get('config'),activity=create?id():f.get('activity'),rule=f.get('rule')
 const title=f.get('title')?.trim()
 if(!/^(0|[1-9]\d*)$/.test(rev)||!/^[a-f0-9]{32}$/.test(activity))return false
 if((create||rename)&&(!title||[...title].length>80||title.includes('\0')))return false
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
  if(action==='restore')condition+=` AND (a.rule='independent' OR NOT EXISTS(
   SELECT 1 FROM rsvp_activity_responses r JOIN replies p USING(event_id,guest)
   WHERE r.event_id=a.event_id AND r.activity_id=a.id AND p.status!='yes'))`
  condition+=')'
  if(rename&&f.get('confirm')!=='yes'){
   condition+=' AND NOT EXISTS(SELECT 1 FROM replies WHERE event_id=?)'
   args.push(event)
  }
 }
 const change=create?db.prepare(`INSERT INTO rsvp_activities(event_id,id,title,rule,created_at)
  VALUES(?,?,?,?,strftime('%Y-%m-%dT%H:%M:%fZ','now'))`).bind(event,activity,title,rule)
  :rename?db.prepare('UPDATE rsvp_activities SET title=? WHERE event_id=? AND id=?').bind(title,event,activity)
  :db.prepare('UPDATE rsvp_activities SET archived=? WHERE event_id=? AND id=?').bind(Number(action==='archive'),event,activity)
 try{
  await guarded(db,condition,args,[change,db.prepare(`INSERT INTO rsvp_activity_config VALUES(?,1)
   ON CONFLICT(event_id) DO UPDATE SET revision=revision+1`).bind(event)])
  return true
 }catch(e){if(String(e).includes('CHECK'))return false;throw e}
}

export async function organizer(db,event,roster,esc,copy){
 const [config,definitions,answers,people]=await db.batch([
  db.prepare(`SELECT ${configSQL} AS revision`).bind(event),
  db.prepare('SELECT * FROM rsvp_activities WHERE event_id=? ORDER BY archived,created_at,id').bind(event),
  db.prepare('SELECT activity_id,guest,status FROM rsvp_activity_responses WHERE event_id=?').bind(event),
  roster
 ])
 const rows=people.results
 const active=definitions.results.filter(a=>!a.archived).length
 const form=(action,label,a,inside='')=>`<form method="post" action="/admin/event/${event}/activity">
  <input type="hidden" name="config" value="${config.results[0].revision}">
  <input type="hidden" name="action" value="${action}">
  ${a?`<input type="hidden" name="activity" value="${a.id}">`:''}
  ${inside}<button class="secondary">${label}</button></form>`
 const title=value=>`<label>Activity title<input name="title" required maxlength="80" value="${esc(value)}"></label>`
 function recap(a){
  const map=new Map(answers.results.filter(r=>r.activity_id===a.id).map(r=>[r.guest,r.status]))
  const groups={...labels}
  if(!a.archived)Object.assign(groups,{blank:'Unanswered',blocked:'Not eligible'})
  const buckets=Object.fromEntries(Object.keys(groups).map(k=>[k,[]]))
  for(const r of rows){
   const k=!a.archived&&a.rule==='onsite'&&r.status!=='yes'?'blocked':map.get(r.guest)||'blank'
   buckets[k]?.push(`${r.nickname} (${r.first_name})`)
  }
  return `<section class="group"><h3>${esc(a.title)} · ${ruleName(a)}</h3>
   ${a.archived?'<strong>Archived · historical answers</strong>':''}
   ${Object.entries(groups).map(([k,label])=>`<details><summary>${label} · ${buckets[k].length}</summary>
    <p class="details">${esc(buckets[k].join('\n'))}</p>${copy('Copy '+label,buckets[k].join('\n'))}</details>`).join('')}
   ${a.archived?form('restore','Restore',a):`<details><summary>Rename</summary>${form('rename','Save title',a,title(a.title)+(rows.length?'<label><input type="checkbox" style="width:auto" name="confirm" value="yes" required> Keep existing answers under this new title</label>':''))}</details>
   ${form('archive','Archive activity',a)}`}</section>`
 }
 const activities=`<section class="panel activities"><h2>Activities · ${active}/5 active</h2>
 ${active?`<p>Expected meals: ${rows.filter(r=>r.status==='yes').length} · Going only. People may join multiple activities.</p>`:''}
 ${active<5?form('create','Add activity',null,title('')+'<label>Eligibility<select name="rule"><option value="independent">Independent · any RSVP</option><option value="onsite">On-site Only · Going</option></select></label>'):''}
 ${definitions.results.map(recap).join('')}</section>`
 return {rows,activities}
}
export function choices(items,esc){
 if(!items.length)return ''
 const clear=items.some(a=>a.rule==='onsite'&&a.answer)
 return `<section class="activities"><h3>Activities · optional</h3>
 <small>Independent: any RSVP · On-site Only: Going required. Only you and the organizer see your choices.</small>
 ${items.map(a=>`<label for="a-${a.id}">${esc(a.title)} · ${ruleName(a)}</label>
  <select id="a-${a.id}" name="a-${a.id}" ${a.rule==='onsite'?'data-onsite':''}>
  <option value="">Unanswered</option>${Object.entries(labels).map(([k,v])=>`<option value="${k}" ${a.answer===k?'selected':''}>${v}</option>`).join('')}</select>
  ${a.rule==='onsite'?'<small hidden>Not eligible · Going required</small>':''}`).join('')}
 ${clear?`<label class="notice"><input style="width:auto" type="checkbox" name="clear" value="yes">
 Confirm clearing active On-site answers if I change to Maybe or Not going. Independent answers stay saved.</label>`:''}</section>`
}
export const eligibility=String.raw`(function eligibility(form){
 const clear=form.elements.clear
 function update(){
  const status=form.elements.status.value
  const blocked=status!=='yes'
  for(const el of form.querySelectorAll('[data-onsite]')){
   el.disabled=blocked
   el.nextElementSibling.hidden=!blocked
  }
  if(clear){
   clear.parentElement.hidden=!blocked
   clear.required=blocked
   clear.checked=false
  }
 }
 form.querySelectorAll('[name=status]').forEach(input=>input.addEventListener('change',update))
 update()
})`
