import assert from 'node:assert/strict'
import {chrome} from './chrome.mjs'
import {client,key,legacy} from './local.mjs'
const url='http://127.0.0.1:8787',request=client(url)
assert.equal((await request('/health')).body,'RSVP 1.1')
const c=await chrome()
try{
 const {js,size,go,send}=c
 for(const scheme of ['light','dark']){
  await send('Emulation.setEmulatedMedia',{features:[{name:'prefers-color-scheme',value:scheme}]})
  for(const [id,n] of [[legacy,0],['2'.repeat(32),1],['3'.repeat(32),2],['7'.repeat(32),0],['9'.repeat(32),0]]){
   await size(390);await go(url+'/e/'+id)
   assert.deepEqual(await js(`[document.querySelectorAll('.activities select').length, document.documentElement.scrollWidth,document.querySelector('[data-count]').dataset.count]`),[n,390,'1'])
   if(n===2){
    assert.equal(await js(`document.querySelector('[data-onsite]').disabled`),true)
    assert.equal(await js(`document.querySelector('[name=status][value=yes]').click(); document.querySelector('[data-onsite]').disabled`),false)
   }
   if(id.startsWith('7')){
    assert.equal(await js(`document.querySelectorAll('.answer-card').length`),4)
    assert.equal(await js(`document.querySelector('[name=status][value=no]').click();document.querySelectorAll('.answer-card')[1].click();document.querySelector('.answer-card:has(:checked)').innerText`),'ส่งของขวัญไปร่วมอย่างเดียว')
   }
   if(id.startsWith('9')){
    assert.equal(await js(`document.querySelectorAll('.question').length`),3)
    assert.equal(await js(`document.querySelector('.clear-notice')`),null)
    assert.equal(await js(`document.querySelector('[name=status][value=maybe]').click();document.querySelectorAll('.question fieldset:disabled').length`),2)
   }
   await js(`document.querySelector('[data-tab=guests]').click()`)
   assert.match(await js('document.body.innerText'),/Alpha \(Fixture\)/)
   assert.equal(await js(`document.querySelector('.guest-list').innerText.includes('ร่วมกิจกรรม')`),false)
  }
 }
 await size(1366);await go(url+'/admin')
 await c.submit(`location.hash='${key}';location.reload()`)
 await js(`new Promise(resolve=>requestAnimationFrame(()=>resolve(true)))`).catch(()=>{})
 const admin=await request('/admin/auth','',{key})
 assert.equal(admin.status,303)
 await go(url+'/admin/event/'+'3'.repeat(32))
 assert.match(await js('document.body.innerText'),/Expected meals: 1/)
 assert.deepEqual(c.errors,[])
 await go(url+'/admin/event/'+'7'.repeat(32)+'#activities')
 assert.equal(await js(`var fmt=document.querySelector('[name=format]');fmt.value='custom';fmt.dispatchEvent(new Event('change'));document.querySelector('[data-add]').click();document.querySelectorAll('.activity-builder textarea').length`),3)
 assert.deepEqual(c.errors,[])
 console.log('Wrangler local: five fixtures, light/dark preference, choice cards, organizer builder and recap PASS')
}finally{c.close()}
