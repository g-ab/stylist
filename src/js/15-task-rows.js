// ---- Task rows: steps an agent works through over time (13 Dec 2026) ----
// Rebuilt from "06 Task Rows" (beautifului.dev) in Stylist's own CSS (09-task-rows.css), Capsules look: one raised row
// per step. taskRows(el, rows) draws the rows in el (an <ol>) and, called again, updates them in place, keeping each row
// by its key so only what changed moves: rows fade in once, a mark pops when its status changes, a pill fades in when it
// appears, details drop down. A row with details opens by itself while it runs (or fails) and closes when it's done,
// until the person opens or closes it themselves; then it stays as they left it.
//   rows: [{key, label, amount, status:'done'|'running'|'turn'|'waiting'|'failed', step,
//           pill:{text, tone:'success'|'warning'|'destructive', retry}, details:[{label, meta, ago}], content}]
// 'turn' (14 Dec 2026): the step waits on the person, not the agent (a person mark, no spinner, a "Your turn" pill);
// it opens by itself like a running step. `content` is an element shown above the details (a line to copy, a
// button): it is moved into the row, never rebuilt, so a focused control keeps its focus across updates; when the
// row closes while focus is inside it, focus goes to the row's head.
// A done row gets a "Done" pill unless it brings its own; a 'turn' row gets "Your turn". A detail's `ago` (a time in ms) shows as "12 s ago":
// trAgo(el) keeps those current without redrawing anything.
const TR_SAY={done:'done',running:'in progress',turn:'your turn',waiting:'not yet',failed:'failed'};
const TR_YOU='<span class="tr-you"><svg class="ph" viewBox="0 0 256 256" aria-hidden="true"><path d="M230.92,212c-15.23-26.33-38.7-45.21-66.09-54.16a72,72,0,1,0-73.66,0C63.78,166.78,40.31,185.66,25.08,212a8,8,0,1,0,13.85,8c18.84-32.56,52.14-52,89.07-52s70.23,19.44,89.07,52a8,8,0,1,0,13.85-8ZM72,96a56,56,0,1,1,56,56A56.06,56.06,0,0,1,72,96Z"/></svg></span>';
const TR_CARET='<svg class="ph tr-caret" viewBox="0 0 256 256" aria-hidden="true"><path d="M213.66,101.66l-80,80a8,8,0,0,1-11.32,0l-80-80A8,8,0,0,1,53.66,90.34L128,164.69l74.34-74.35a8,8,0,0,1,11.32,11.32Z"/></svg>';
const TR_RETRY='<svg class="ph tr-retry" viewBox="0 0 256 256" aria-hidden="true"><path d="M240,56v48a8,8,0,0,1-8,8H184a8,8,0,0,1,0-16H211.4L184.81,71.64l-.25-.24a80,80,0,1,0-1.67,114.78,8,8,0,0,1,11,11.63A95.44,95.44,0,0,1,128,224h-1.32A96,96,0,1,1,195.75,60L224,85.8V56a8,8,0,1,1,16,0Z"/></svg>';
const ago=t=>{const s=Math.max(0,Math.round((Date.now()-t)/1000));return s<10?'just now':s<60?s+' s ago':Math.round(s/60)+' min ago'};

function trMark(st,n){
  if(st==='done')return '<span class="tr-badge ok"></span>';
  if(st==='failed')return '<span class="tr-badge bad"></span>';
  if(st==='turn')return TR_YOU;
  const on=st==='running';
  return `<span class="tr-ring${on?' on':''}"><svg viewBox="0 0 24 24"><circle class="tr-track" cx="12" cy="12" r="11"/>${on?'<circle class="tr-arc" cx="12" cy="12" r="11" pathLength="100" stroke-dasharray="28 72"/>':''}</svg><b>${n==null?'':n}</b></span>`}
function trOpen(li,o){if(!o&&li.hasAttribute('data-open')&&li.querySelector('.tr-more').contains(document.activeElement))li.querySelector('.tr-head').focus();
  li.toggleAttribute('data-open',o);const h=li.querySelector('.tr-head');if(li._has)h.setAttribute('aria-expanded',o);else h.removeAttribute('aria-expanded')}
function trAgo(el){el.querySelectorAll('[data-ago]').forEach(x=>{x.textContent=ago(+x.dataset.ago)})}

function taskRows(el,rows,{done='Done'}={}){
  const S=el._tr||(el._tr={manual:{}});el.classList.add('tr');
  const keys=new Set(rows.map(r=>r.key));
  [...el.children].forEach(li=>{if(!keys.has(li.dataset.key))li.remove()});
  rows.forEach((r,i)=>{
    let li=[...el.children].find(x=>x.dataset.key===r.key);
    if(!li){li=document.createElement('li');li.className='tr-row tr-new';li.dataset.key=r.key;li.style.setProperty('--i',i);
      li.innerHTML=`<button class="tr-head" type="button"><span class="tr-mark" aria-hidden="true"></span><span class="tr-label"></span><span class="tr-amt"></span><span class="tr-pill" hidden></span>${TR_CARET}<span class="sr-only"></span></button><div class="tr-more"><div><div class="tr-body"><span class="tr-rail" aria-hidden="true"></span><div class="tr-main"><div class="tr-content"></div><ul class="tr-details"></ul></div></div></div></div>`;
      li.querySelector('.tr-head').onclick=()=>{if(!li._has)return;const o=!li.hasAttribute('data-open');S.manual[li.dataset.key]=o;trOpen(li,o)}}
    if(el.children[i]!==li)el.insertBefore(li,el.children[i]||null);
    const q=s=>li.querySelector(s),st=r.status||'waiting';
    if(li.dataset.st!==st||li._step!==r.step){li.dataset.st=st;li._step=r.step;q('.tr-mark').innerHTML=trMark(st,r.step)}
    q('.tr-label').textContent=r.label;q('.tr-amt').textContent=r.amount||'';q('.sr-only').textContent=TR_SAY[st]||st;
    const p=r.pill||(st==='done'?{text:done,tone:'success'}:st==='turn'?{text:'Your turn',tone:'warning'}:null),pk=p?JSON.stringify(p):'',pe=q('.tr-pill');
    if(pe._k!==pk){pe._k=pk;pe.hidden=!p;if(p){pe.dataset.tone=p.tone||'';pe.innerHTML=escH(p.text)+(p.retry?TR_RETRY:'')}}
    const c=q('.tr-content');if(r.content){if(r.content.parentNode!==c){c.replaceChildren(r.content)}r.content.hidden=false}else if(c.firstChild)c.replaceChildren();
    const d=r.details||[],ul=q('.tr-details');li._has=d.length>0||!!r.content;q('.tr-head').disabled=!li._has;
    const html=d.map((x,j)=>`<li style="--j:${j}"><span>${escH(x.label||'')}</span>${x.ago?`<span class="tr-meta" data-ago="${+x.ago}" aria-live="off"></span>`:x.meta!=null&&x.meta!==''?`<span class="tr-meta">${escH(String(x.meta))}</span>`:''}</li>`).join('');
    if(ul._h!==html){ul._h=html;ul.innerHTML=html}
    const auto=st==='running'||st==='turn'||st==='failed',m=S.manual[r.key];
    trOpen(li,li._has&&(m==null?auto:m))});
  trAgo(el)}
