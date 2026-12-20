import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {folder} from './local.mjs'
export async function chrome(){
 const proc=spawn('C:/Program Files/Google/Chrome/Application/chrome.exe',[
  '--headless','--disable-background-networking','--no-first-run','--disable-sync',
  '--remote-debugging-port=0','--user-data-dir='+folder(),'about:blank'])
 const endpoint=await new Promise((resolve,reject)=>{
  proc.on('error',reject)
  proc.stderr.on('data',s=>{const m=String(s).match(/ws:\/\/127.0.0.1:\d+/);if(m)resolve(m[0].replace('ws','http'))})
 })
 const pages=await (await fetch(endpoint+'/json/list')).json()
 const ws=new WebSocket(pages.find(p=>p.type==='page').webSocketDebuggerUrl)
 await once(ws,'open')
 let id=0,load,requests=0
 const pending=new Map(),errors=[]
 ws.onmessage=e=>{
  const msg=JSON.parse(e.data)
  if(msg.method==='Page.loadEventFired')load?.()
  if(msg.method==='Runtime.exceptionThrown')errors.push(msg.params.exceptionDetails.exception.description)
  if(msg.method==='Network.requestWillBeSent')requests++
  pending.get(msg.id)?.(msg);pending.delete(msg.id)
 }
 const send=(method,params={})=>new Promise((resolve,reject)=>{
  pending.set(++id,m=>m.error?reject(Error(m.error.message)):resolve(m.result))
  ws.send(JSON.stringify({id,method,params}))
 })
 await Promise.all(['Page','Runtime','Network'].map(k=>send(k+'.enable')))
 async function js(expression){
  const r=await send('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true,userGesture:true})
  if(r.exceptionDetails)throw Error(r.exceptionDetails.exception.description)
  return r.result.value
 }
 async function navigation(action){
  const done=new Promise((resolve,reject)=>{
   const timer=setTimeout(async()=>reject(Error('navigation timeout '+JSON.stringify(await js(`[location.pathname,document.body.innerText.slice(0,180),Array.from(document.querySelectorAll(':invalid'),e=>e.name)]`))+' '+errors)),10000)
   load=()=>{clearTimeout(timer);resolve()}
  })
  await action();await done
 }
 return {js,errors,send,requests:()=>requests,go:url=>navigation(()=>send('Page.navigate',{url})),
  submit:code=>navigation(()=>js(code)),
  size:width=>send('Emulation.setDeviceMetricsOverride',{width,height:850,deviceScaleFactor:1,mobile:width<700}),
  close:()=>{ws.close();proc.kill()}}
}
