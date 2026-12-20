export const THEMES={general:{label:'General Event',icon:'✨',color:'#203d35',accent:'#d1ddd1'},gift:{label:'Gift Exchange',icon:'🎁',color:'#203d35',accent:'#e2b978'},retirement:{label:'Retirement',icon:'🌿',color:'#65523e',accent:'#f2e4c7'},celebration:{label:'Celebration',icon:'🎉',color:'#51476b',accent:'#ded0f2'},dinner:{label:'Dinner Party',icon:'🍽️',color:'#384e59',accent:'#e8cfaa'},birthday:{label:'Birthday',icon:'🎂',color:'#784f57',accent:'#f6e0d4'}};
export const themeKey=k=>Object.hasOwn(THEMES,k)?k:'general';
export const themeOptions=k=>'<label for="theme">Invitation theme</label><select id="theme" name="theme">'+Object.entries(THEMES).map(([key,t])=>'<option value="'+key+'" '+(themeKey(k)===key?'selected':'')+'>'+t.icon+' '+t.label+'</option>').join('')+'</select>';
export function heroArt(k){const t=THEMES[themeKey(k)];return '<div class="ambient" aria-hidden="true"><span class="halo"></span><span class="theme-art">'+t.icon+'</span>'+Array.from({length:8},(_,i)=>'<i style="--x:'+(8+i*12)+'%;--y:'+(15+(i*23)%70)+'%;--delay:-'+(i*.7)+'s">'+(i%2?'✦':'·')+'</i>').join('')+'</div>';}
export const MOTION_CSS=String.raw`
.activities{overflow-wrap:anywhere}
.clear-notice{margin-top:18px;padding:16px;border:1px solid #ead3aa;background:#fff8e9;border-radius:16px;color:#62421d;font-size:15px;animation:arrive .2s ease-out}
.clear-notice p,.clear-notice ul{margin:8px 0}
.clear-notice ul{padding-left:20px}
.clear-notice li+li{margin-top:5px}
.clear-notice [data-kept]{color:var(--ink);padding-top:10px;border-top:1px solid #ead3aa}
.clear-notice label{display:flex;align-items:flex-start;gap:10px;padding:12px;background:white;border-radius:12px;cursor:pointer;margin-bottom:0}
.clear-notice input[type=checkbox]{flex:none;width:19px;height:19px;margin:2px 0;accent-color:var(--ink)}
.activities summary{cursor:pointer;padding:7px 0}
.activities form button{margin-top:10px}
.activities select:disabled{opacity:.5}
.activities .group{border-top:1px solid var(--line);padding-top:12px}
.activities fieldset{border:0;margin:0;padding:0;min-width:0}
.activities legend{font-size:17px;font-weight:700;line-height:1.55;max-width:100%;padding:0;margin:8px 0 3px}
.question{margin:20px 0;border-top:1px solid var(--line);padding-top:18px;color:var(--choice)}
.question .pill{background:color-mix(in srgb,var(--tint) 35%,white)}
.answer-card,.skip{display:flex;gap:12px;align-items:center;font-weight:500;cursor:pointer}
.answer-card{margin:10px 0 0;padding:13px 14px;border:1px solid var(--line);border-radius:15px;font-size:16px;transition:background .2s,border-color .2s,box-shadow .2s}
.answer-card input,.skip input{flex:none;accent-color:var(--choice);width:18px;height:18px;margin:0}
.answer-card span{min-width:0}
.answer-card:has(:checked){border-color:var(--choice);background:color-mix(in srgb,var(--tint) 24%,white);box-shadow:inset 0 0 0 1px var(--choice)}
.answer-card:has(:checked) input{animation:pop .2s ease-out}
.skip{padding:6px 14px;color:var(--muted)}
.question fieldset:disabled .answer-card,.question fieldset:disabled .skip{display:none}
.activity-builder,.activities .activity-recap{background:#f6f8f5;border:1px solid var(--line);border-radius:17px;padding:16px;min-width:0}
.activity-builder{margin-bottom:16px}
.activity-builder label{margin-top:0}
.activity-builder input,.activity-builder select,.activity-builder textarea{margin:6px 0 10px}
.activities .activity-recap{margin:0;background:white}
.activity-recap h3{margin-top:12px}
.activity-recap details{border-top:1px solid var(--line);padding:4px 0}
.option-row{display:flex;align-items:center;gap:8px;margin:8px 0}
.option-row textarea{margin:0;font-size:16px}
.option-row button[data-remove]{margin:0;padding:8px;min-width:40px;background:transparent;color:var(--no);font-size:22px}
.option-editor small{display:block;margin:8px 0}
.guest-list .names{grid-template-columns:repeat(2,minmax(0,1fr))}
.guest-list .names li[data-guest-name]{min-width:0;overflow-wrap:anywhere;padding:7px;font-size:.92rem;animation:arrive .2s backwards;animation-delay:var(--delay)}
.guest-list .names .muted{grid-column:1/-1}
@media(max-width:349px){.guest-list .names{grid-template-columns:minmax(0,1fr)}}
#rsvp-form input::placeholder{font-style:italic;color:#737c77}
button:active,.btn:active{transform:scale(.97)}
.toast{position:fixed;bottom:20px;left:50%;transform:translateX(-50%);background:#203d35;color:white;padding:10px 18px;border-radius:24px;z-index:3;pointer-events:none}
[hidden]{display:none!important}.hero{position:relative;background:var(--theme,#203d35)}.ambient{height:142px;position:relative;pointer-events:none;text-align:center;isolation:isolate}.halo{position:absolute;top:12px;left:calc(50% - 58px);width:116px;height:116px;border-radius:50%;background:var(--accent,#d1ddd1);opacity:.17;animation:halo 6s ease-in-out infinite}.theme-art{position:relative;display:inline-block;font-size:76px;line-height:140px;animation:float 4.5s ease-in-out infinite;filter:drop-shadow(0 10px 12px #0003)}.ambient i{position:absolute;top:var(--y);left:var(--x);color:var(--accent,#d1ddd1);font-style:normal;font-size:20px;animation:twinkle 4s ease-in-out infinite;animation-delay:var(--delay)}.motion-toggle{font-size:12px;padding:6px 10px;min-height:36px;background:#e6ede7;color:#203d35}.brand span{display:inline-block;animation:halo 4s ease-in-out infinite}.panel{animation:arrive .35s ease-out both}.stat b{font-variant-numeric:tabular-nums}.choices label,button,.btn{transition:background .2s,transform .2s,border-color .2s}button:active,.btn:active{transform:scale(.98)}button:disabled{opacity:.55;cursor:not-allowed}.tabs{display:flex;gap:8px;margin:16px 0}.tabs button{flex:1;background:#e6ede7;color:#203d35}.tabs button[aria-selected=true]{background:#203d35;color:white}.confirmation{position:relative;overflow:hidden;border:1px solid #c4d8c7;border-radius:16px;padding:20px;background:#f2f6ef}.confirmation strong{display:block;font-size:24px}.confirmation .mark{display:inline-block;font-size:35px;animation:pop .45s ease-out both}.confetti{position:absolute;inset:0;pointer-events:none;overflow:hidden}.confetti i{position:absolute;left:var(--x);top:-12px;width:8px;height:13px;background:var(--c);animation:confetti 1.3s ease-out both;animation-delay:var(--d)}.duplicate{animation:shake .35s ease-out}.search-empty{padding:12px;color:var(--muted)}.progress{display:flex;height:7px;overflow:hidden;border-radius:10px;background:#e6ede7;margin:10px 0}.progress span{min-width:0}.guest-list .group{margin:18px 0}.guest-list .names li{padding:10px 0}.actions{margin:14px 0}.actions .btn,.actions button{flex:1}.stats .stat{overflow:hidden}.motion-paused *{animation:none!important;transition:none!important}
@keyframes float{0%,100%{transform:translateY(0) rotate(-4deg)}50%{transform:translateY(-9px) rotate(3deg)}}@keyframes halo{0%,100%{transform:scale(.95)}50%{transform:scale(1.1)}}@keyframes twinkle{0%,100%{opacity:.3;transform:scale(.8) translateY(3px)}50%{opacity:1;transform:scale(1.1) translateY(-4px)}}@keyframes arrive{from{opacity:.65;transform:translateY(6px)}to{opacity:1;transform:none}}@keyframes pop{from{transform:scale(.65);opacity:.4}to{transform:scale(1);opacity:1}}@keyframes confetti{0%{transform:translateY(0) rotate(0);opacity:1}100%{transform:translateY(230px) rotate(240deg);opacity:0}}@keyframes shake{0%,100%{transform:translateX(0)}35%{transform:translateX(-3px)}70%{transform:translateX(3px)}}@media(prefers-reduced-motion:reduce){*,*::before,*::after{animation:none!important;transition:none!important;scroll-behavior:auto!important}}
`;
// Keep client code literal: Worker bundlers can inject module-local helpers into function.toString().
export const UI_SCRIPT=String.raw`(function browser(){
 document.querySelectorAll('.option-editor').forEach(editor=>{
  const form=editor.form,format=form.elements.format
  const list=editor.querySelector('[data-options]'),add=editor.querySelector('[data-add]')
  function refresh(){
   editor.hidden=editor.disabled=!!format&&format.value!=='custom'
   const seen=new Set()
   Array.from(list.children).forEach((row,i)=>{
    const field=row.querySelector('textarea'),remove=row.querySelector('button')
    const text=field.value.trim().replace(/\s+/g,' ').normalize('NFKC').toLowerCase()
    field.placeholder=field.ariaLabel='ตัวเลือกที่ '+(i+1)
    field.setCustomValidity(!text?'กรุณาใส่ตัวเลือก':seen.has(text)?'ตัวเลือกนี้ซ้ำกัน':'')
    seen.add(text)
    remove.disabled=list.children.length<=2
    remove.ariaLabel='ลบตัวเลือกที่ '+(i+1)
   })
   add.disabled=list.children.length>=12
  }
  format?.addEventListener('change',refresh)
  list.addEventListener('input',refresh)
  list.addEventListener('click',e=>{
   if(e.target.matches('[data-remove]')){e.target.parentElement.remove();refresh()}
  })
  add.addEventListener('click',()=>{
   const row=list.firstElementChild.cloneNode(true),field=row.querySelector('textarea')
   field.value=''
   list.append(row);refresh();field.focus()
  })
  refresh()
 })
 const $=s=>document.querySelector(s), $$=s=>Array.from(document.querySelectorAll(s));
 const reduced=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
 const toggle=$('#motion-toggle'); let paused=false;
 try{paused=localStorage.getItem('rsvp-motion')==='pause'}catch{}
 let animationFrame=0;
 const finishCounts=()=>{$$('[data-count]').forEach(el=>el.textContent=el.dataset.count);if(animationFrame)cancelAnimationFrame(animationFrame)};
 function motion(){document.documentElement.classList.toggle('motion-paused',paused||reduced());if(toggle){toggle.textContent=reduced()?'Motion off (device)':paused?'▶ Motion':'Ⅱ Motion';toggle.disabled=reduced();toggle.setAttribute('aria-pressed',String(paused||reduced()));}if(paused||reduced())finishCounts()}
 motion();toggle?.addEventListener('click',()=>{paused=!paused;try{localStorage.setItem('rsvp-motion',paused?'pause':'play')}catch{}motion()});
 matchMedia('(prefers-reduced-motion: reduce)').addEventListener?.('change',motion);
 if(!paused&&!reduced()){const elems=$$('[data-count]'),start=performance.now();const tick=now=>{const p=Math.min(1,(now-start)/450);for(const el of elems)el.textContent=String(Math.round(Number(el.dataset.count)*p));if(p<1)animationFrame=requestAnimationFrame(tick)};if(elems.length)animationFrame=requestAnimationFrame(tick)}
 $$('[data-share]').forEach(b=>b.addEventListener('click',async()=>{const url=b.dataset.share;try{if(navigator.share){await navigator.share({title:document.title,url});return}}catch(e){if(e.name==='AbortError')return}try{await navigator.clipboard.writeText(url);b.textContent='Copied ✓'}catch{window.prompt('Copy invitation link',url)}}));
 const tabButtons=$$('[data-tab]'), tabs=$$('[data-tab-panel]');
 const sort=$('#guest-sort');
 sort?.addEventListener('change',()=>{
  const key=sort.value;
  $$('.guest-list .names').forEach(ul=>{
   const items=Array.from(ul.querySelectorAll('[data-guest-name]'));
   items.sort((a,b)=>a.dataset[key]-b.dataset[key]);
   ul.append(...items);
   if(!paused&&!reduced())ul.animate?.([{opacity:.45},{opacity:1}],180);
  });
 });
 if(new URLSearchParams(location.search).get('saved')==='1'&&$('.confirmation')){
  const toast=document.createElement('div');
  toast.className='toast';toast.role='status';toast.textContent='RSVP saved ✓';
  document.body.append(toast);setTimeout(()=>toast.remove(),2400);
 }
 function showTab(name){tabButtons.forEach(b=>b.setAttribute('aria-selected',String(b.dataset.tab===name)));tabs.forEach(p=>p.hidden=p.dataset.tabPanel!==name);}
 if(tabButtons.length){showTab(location.hash==='#guests'?'guests':'event');tabButtons.forEach(b=>b.addEventListener('click',()=>{showTab(b.dataset.tab);history.replaceState(null,'',location.pathname+location.search+(b.dataset.tab==='guests'?'#guests':''));}));}
 const search=$('#guest-search')
 if(search)search.addEventListener('input',()=>{
  const q=search.value.trim().normalize('NFKC').toLowerCase()
  let n=0
  $$('[data-guest-name]').forEach(li=>{
   const match=[li.dataset.nick,li.dataset.first].some(name=>name.normalize('NFKC').includes(q))
   li.hidden=!match
   if(match)n++
  })
  $('#search-empty').hidden=!q||n>0
 })
 const form=$('#rsvp-form'),nick=$('#nickname'),first=$('#first_name'),warning=$('#duplicate-warning');
 const normal=(s,max)=>String(s).trim().normalize('NFKC').replace(/\s+/g,' ').slice(0,max).toLocaleLowerCase('en-US');
 if(form&&nick&&first&&warning){const button=form.querySelector('button[type=submit]');
 const duplicate=()=>!nick.readOnly&&!!nick.value.trim()&&!!first.value.trim()&&$$('[data-guest-name]').some(li=>li.dataset.nick===normal(nick.value,40)&&li.dataset.first===normal(first.value,60));
 function check(){const d=duplicate();warning.hidden=!d;button.disabled=d;return d}
 nick.addEventListener('input',check);first.addEventListener('input',check);check();
 form.addEventListener('submit',e=>{if(check()){e.preventDefault();return;}button.disabled=true;button.textContent='Saving…'});
 window.addEventListener('pageshow',()=>{button.textContent=button.dataset.label;check()});}
 const change=$('#change-response');change?.addEventListener('click',()=>{const f=$('#rsvp-form');if(f){f.hidden=false;change.hidden=true;f.querySelector('input[type=radio]:checked')?.focus()}});
 if(location.search.includes('celebrate=1')||location.search.includes('saved=1')){const u=new URL(location.href);u.searchParams.delete('celebrate');u.searchParams.delete('saved');history.replaceState(null,'',u.pathname+u.search+u.hash);}
})();`;
const calEscape=s=>String(s??'').replace(/\\/g,'\\\\').replace(/\r\n|\r|\n/g,'\\n').replace(/;/g,'\\;').replace(/,/g,'\\,');
function fold(line){const enc=new TextEncoder();let part='',out='';for(const ch of line){if(enc.encode(part+ch).length>75){out+=part+'\r\n';part=' ';}part+=ch;}return out+part;}
export function calendar(e){const dt=new Date(e.starts+'+07:00').toISOString().replace(/[-:]/g,'').replace(/\.\d{3}/,'');const stamp=new Date().toISOString().replace(/[-:]/g,'').replace(/\.\d{3}/,'');return ['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//RSVP//Living Invitation//EN','CALSCALE:GREGORIAN','BEGIN:VEVENT','UID:'+e.id+'@rsvp','DTSTAMP:'+stamp,'DTSTART:'+dt,'SUMMARY:'+calEscape(e.title),'LOCATION:'+calEscape(e.venue),'DESCRIPTION:'+calEscape(e.details),'END:VEVENT','END:VCALENDAR'].map(fold).join('\r\n')+'\r\n';}
