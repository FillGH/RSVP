import assert from 'node:assert/strict'
import {runtime,seed,migrate,client,legacy} from './local.mjs'
import {chrome} from './chrome.mjs'
const {db,url,stop}=await runtime()
const path='/e/'+legacy,request=client(url)
let c
try{
 await seed(db);await migrate(db)
 const post=(g,n,status='yes',rev='0')=>request(path,'rsvp_guest='+g.repeat(32),{nickname:n,first_name:'Fixture',status,rev,config:'0'})
 const meta=()=>db.prepare('SELECT first_response_at AS t,revision FROM rsvp_reply_meta WHERE guest=?').bind('4'.repeat(32)).first()
 assert.match((await post('4','D')).location||'',/saved/)
 const first=(await meta()).t
 assert.match(first,/Z$/)
 assert.match((await post('5','B')).location,/saved/)
 await post('4','D','maybe','1');await post('4','D','yes','2')
 assert.deepEqual(await meta(),{t:first,revision:3})
 assert.match((await post('6',' d ')).location,/duplicate/)
 assert.match((await request(path+'/calendar.ics')).body,/DTSTART:20291231T180500Z/)
 console.log('D1 order metadata, normalized duplicate, calendar PASS')
 c=await chrome()
 const {js,go,size}=c
 await size(390);await go(url+path)
 assert.deepEqual(c.errors,[])
 assert.deepEqual(await js(`[nickname,first_name].map(i=>[i.placeholder,i.value,getComputedStyle(i,'::placeholder').fontStyle])`),[['ex.Phil','','italic'],['ex.Apichart','','italic']])
 assert.match(await js('document.body.innerText'),/01:05(?!.*ICT)/)
 await js(`document.querySelector('[data-tab=guests]').click()`)
 const order=()=>js(`Array.from(document.querySelectorAll('[data-guest-name]:not([hidden])'),e=>e.dataset.nick).join('')`)
 assert.equal(await order(),'azdb')
 assert.equal(await js(`document.querySelectorAll('.names small').length`),2)
 await js(`document.querySelector('[data-guest-name] span').textContent='ทดสอบ'.repeat(8)+'W'.repeat(60);void 0`)
 for(const w of [320,360,390,430,1280]){
  await size(w)
  assert.deepEqual(await js(`[document.documentElement.scrollWidth-document.documentElement.clientWidth, getComputedStyle(document.querySelector('.names')).gridTemplateColumns.split(' ').length,document.querySelectorAll('.group').length]`),[0,w===320?1:2,3])
 }
 const before=c.requests()
 await js(`var s=document.querySelector('#guest-sort'),q=document.querySelector('#guest-search');s.value='alpha';s.dispatchEvent(new Event('change'))`)
 assert.equal(await order(),'abdz')
 for(const [value,result] of [['xyz',''],['fixture','bdz'],['','abdz']]){
  await js(`q.value='${value}';q.dispatchEvent(new Event('input'))`)
  assert.equal(await order(),result)
  assert.equal(await js(`document.querySelector('#search-empty').hidden`),!!result)
 }
 assert.match(await js(`document.querySelector('.group h3').textContent`),/4/)
 await js(`document.querySelector('[data-tab=event]').click()`)
 assert.equal(await js(`document.querySelector('.guest-list').hidden`),true)
 assert.equal(c.requests(),before)
 console.log('browser order, search, tabs, responsive, placeholders PASS')
 for(const theme of ['general','gift','retirement','celebration','dinner','birthday']){
  await db.prepare('UPDATE event_themes SET theme=?').bind(theme).run()
  await go(url+path)
  assert.equal(await js(`getComputedStyle(document.querySelector('.theme-art')).animationName`),'float')
 }
 await js(`document.querySelector('#motion-toggle').click()`)
 await go(url+path)
 assert.equal(await js(`document.getAnimations().length`),0)
 await js(`document.querySelector('#motion-toggle').click()`)
 await c.send('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:'reduce'}]})
 await go(url+path)
 assert.deepEqual(await js(`[document.getAnimations().length,document.querySelector('[data-count]').textContent]`),[0,'4'])
 await size(360)
 await c.submit(`nickname.value='Sample';first_name.value='Test';document.querySelector('[value=yes]').click();document.querySelector('#rsvp-form').requestSubmit()`)
 assert.equal(await js(`!!document.querySelector('.confirmation')&&!!document.querySelector('.toast')`),true)
 await c.submit(`document.querySelector('#change-response').click();document.querySelector('[name=rev]').value='0';document.querySelector('#rsvp-form').requestSubmit()`)
 assert.equal(await js(`!!document.querySelector('.toast')`),false)
 assert.match(await js('document.body.innerText'),/changed/)
 assert.deepEqual(c.errors,[])
 console.log('six themes, pause, reduced motion, success and stale rejection PASS')
}finally{c?.close();await stop()}
