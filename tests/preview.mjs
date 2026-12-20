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
 console.log('preview: confirm required, independent retained, cancel preserves onsite PASS')
}finally{c.close()}
