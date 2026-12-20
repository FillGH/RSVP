// Fresh local-only snapshot per launch. Never read the deployment configuration or credentials.
import {copyFileSync,mkdirSync,readFileSync,writeFileSync} from 'node:fs'
import {join,resolve} from 'node:path'
import {execFileSync,spawn} from 'node:child_process'
import {folder,key,legacy} from './local.mjs'
import assert from 'node:assert/strict'
const cwd=folder(),state=join(cwd,'state'),wrangler=resolve('node_modules/wrangler/bin/wrangler.js')
const env={...process.env,WRANGLER_SEND_METRICS:'false',CLOUDFLARE_LOAD_DEV_VARS_FROM_DOT_ENV:'false'}
for(const k of Object.keys(env))if(/^(CF_|CLOUDFLARE_|ADMIN_KEY|OPENCODE_|WRANGLER_(?!SEND_METRICS))/.test(k))delete env[k]
const options={cwd,env,stdio:'inherit'}
const config={name:'rsvp-synthetic',main:'src/worker.js',compatibility_date:'2026-12-16',
 d1_databases:[{binding:'DB',database_name:'synthetic-only',database_id:'00000000-0000-4000-8000-000000000001',remote:false}]}
writeFileSync(join(cwd,'wrangler.json'),JSON.stringify(config))
writeFileSync(join(cwd,'.dev.vars'),'ADMIN_KEY='+key+'\n')
mkdirSync(join(cwd,'src'))
for(const file of ['worker','living','activities'])copyFileSync(`src/${file}.js`,join(cwd,`src/${file}.js`))
const source=readFileSync('src/worker.js','utf8')
const ddl=[...source.matchAll(/db.prepare\("(CREATE [^"]+)"\)/g)].map(m=>m[1]+';')
assert.equal(ddl.length,5)
const gift='2'.repeat(32),site='3'.repeat(32),custom='7'.repeat(32),dinner='9'.repeat(32)
const setup=[...ddl]
for(const [event,title,theme] of [[legacy,'Legacy picnic','general'],[gift,'Gift lab','gift'],[site,'Workshop dinner','dinner'],[custom,'งานเลี้ยงส่งท้ายปี','gift'],[dinner,'งานเลี้ยงทีม','dinner']]){
 setup.push(`INSERT INTO events(id,title,starts,venue,details) VALUES('${event}','${title}','2030-01-01T01:05','Studio','Synthetic UAT only');
 INSERT INTO event_themes VALUES('${event}','${theme}');`)
 for(const [n,status] of [['Alpha','yes'],['Zulu','maybe']]){
  setup.push(`INSERT INTO replies(event_id,guest,nickname,first_name,name_key,status)
   VALUES('${event}','${n[0]==='A'?'a'.repeat(32):'b'.repeat(32)}','${n}','Fixture','${n.toLowerCase()}'||char(0)||'fixture','${status}');`)
 }
}
for(const file of ['0001_order','0002_activities','0003_choices'])setup.push(readFileSync(`migrations/${file}.sql`,'utf8'))
for(const [event,id,title,rule] of [[gift,'4','Gift exchange','independent'],[site,'5','Gift exchange','independent'],[site,'6','Workshop','onsite']]){
 setup.push(`INSERT INTO rsvp_activities VALUES('${event}','${id.repeat(32)}','${title}','${rule}',0,'2026-12-20T00:00:00Z');
 INSERT INTO rsvp_activity_config VALUES('${event}',1) ON CONFLICT(event_id) DO UPDATE SET revision=revision+1;
 INSERT INTO rsvp_activity_responses VALUES('${event}','${id.repeat(32)}','${'a'.repeat(32)}','yes','2026-12-20T00:00:00Z');`)
}
const question='8'.repeat(32)
setup.push(`INSERT INTO rsvp_activities VALUES('${custom}','${question}','ต้องการร่วมแลกของขวัญและทานอาหารร่วมกันไหม?','independent',0,'2026-12-20T00:00:00Z');
 INSERT INTO rsvp_activity_config VALUES('${custom}',1);
 INSERT INTO rsvp_custom_questions VALUES('${custom}','${question}',0);`)
;['มาร่วมแลกของขวัญและทานอาหารด้วยกัน','ส่งของขวัญไปร่วมอย่างเดียว','ร่วมทานอาหาร แต่ไม่ได้แลกของขวัญ','ยังไม่ตัดสินใจ'].forEach((text,i)=>{
 setup.push(`INSERT INTO rsvp_activity_options VALUES('${custom}','${question}','${String(i+1).repeat(32)}',${i},'${text}');`)
})
setup.push(`INSERT INTO rsvp_activity_config VALUES('${dinner}',3);`)
for(const [n,title,rule,first,second] of [
 ['a','เมนูอาหาร','onsite','สเต๊กเนื้อ','ปลาย่าง'],
 ['b','รถรับส่ง','onsite','สำนักงานใหญ่','เดินทางเอง'],
 ['c','แลกของขวัญ','independent','ฝากของขวัญ','ไม่ร่วมแลกของขวัญ']
]){
 const activity=n.repeat(32)
 setup.push(`INSERT INTO rsvp_activities VALUES('${dinner}','${activity}','${title}','${rule}',0,'2026-12-20T00:00:00Z');
 INSERT INTO rsvp_custom_questions VALUES('${dinner}','${activity}',0);
 INSERT INTO rsvp_activity_options VALUES('${dinner}','${activity}','${'1'.repeat(32)}',0,'${first}');
 INSERT INTO rsvp_activity_options VALUES('${dinner}','${activity}','${'2'.repeat(32)}',1,'${second}');`)
}
writeFileSync(join(cwd,'fixtures.sql'),setup.join('\n'))
execFileSync(process.execPath,[wrangler,'d1','execute','synthetic-only','--local','--persist-to',state,'--file','fixtures.sql'],{...options,stdio:['ignore','ignore','inherit']})
console.log('Synthetic snapshot:',cwd)
const child=spawn(process.execPath,[wrangler,'dev','--local','--ip','127.0.0.1','--port','8787','--persist-to',state,'--no-live-reload'],options)
child.on('exit',code=>{process.exitCode=code??1})
