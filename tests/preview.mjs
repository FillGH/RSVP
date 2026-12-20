import {chrome} from './chrome.mjs'
import {choices,eligibility} from '../src/activities.js'
import assert from 'node:assert/strict'
const c=await chrome()
try{
 await c.size(360)
 const fields=choices([{id:'gift',rule:'independent',title:'Gift',answer:'yes'},{id:'meal',rule:'onsite',title:'Workshop',answer:'maybe'}],String)
 await c.go('data:text/html;charset=utf-8,'+encodeURIComponent(`<meta name="viewport" content="width=device-width"><form><input type=radio name=status value=yes checked>Going<input type=radio name=status value=no>No${fields}</form><script>(${eligibility})(document.forms[0])</script>`))
 assert.deepEqual(await c.js(`document.querySelector('[value=no]').click();var f=document.forms[0];[f.checkValidity(),f.elements['a-gift'].value,f.elements['a-meal'].disabled]`),[false,'yes',true])
 assert.equal(await c.js(`f.elements.clear.click();f.checkValidity()`),true)
 assert.equal(await c.js(`document.querySelector('[value=yes]').click();f.elements['a-meal'].value`),'maybe')
 const custom=(id,title,answer,other,rule='onsite')=>({id,title,rule,answer:'a',options:[{id:'a',label:answer},{id:'b',label:other}]})
 const example=choices([
  custom('gift','แลกของขวัญ','ฝากของขวัญ','มาร่วมด้วย','independent'),
  custom('meal','เมนูอาหาร','สเต๊กเนื้อ','ปลา'),
  custom('bus','รถรับส่ง','สำนักงานใหญ่','สาขา'),
  {id:'blank',rule:'onsite',title:'ที่พัก'}
 ],String)
 await c.go('data:text/html;charset=utf-8,'+encodeURIComponent(`<meta name="viewport" content="width=device-width"><form><input type=radio name=status value=yes checked><input type=radio name=status value=maybe><input type=radio name=status value=no>${example}</form><script>(${eligibility})(document.forms[0])</script>`))
 const notice=()=>c.js('box.innerText')
 assert.equal(await c.js(`var f=document.forms[0],box=f.querySelector('.clear-notice');box.hidden`),true)
 await c.js(`f.elements['a-meal'][1].click();f.elements.status[1].click()`)
 assert.match(await notice(),/ขอคิดก่อน[\s\S]*เมนูอาหาร — สเต๊กเนื้อ[\s\S]*รถรับส่ง — สำนักงานใหญ่[\s\S]*คำตอบที่จะเก็บไว้[\s\S]*แลกของขวัญ — ฝากของขวัญ/)
 assert.doesNotMatch(await notice(),/ที่พัก|ปลา|On-site|Independent/)
 await c.js(`f.elements.clear.click();f.elements.status[2].click()`)
 assert.match(await notice(),/ไม่เข้าร่วม/)
 assert.equal(await c.js(`f.checkValidity()`),false)
 await c.js(`f.elements['a-gift'][1].click()`)
 assert.match(await notice(),/แลกของขวัญ — มาร่วมด้วย/)
 await c.js(`f.elements['a-gift'][2].click()`)
 assert.doesNotMatch(await notice(),/คำตอบที่จะเก็บไว้/)
 assert.equal(await c.js(`f.elements.status[0].click();box.hidden&&f.elements['a-meal'].value==='b'`),true)
 assert.deepEqual(c.errors,[])
 console.log('preview: confirm required, independent retained, cancel preserves onsite PASS')
}finally{c.close()}
