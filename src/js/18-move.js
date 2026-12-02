// ---- Moving an app onto Stylist: the Move onto Stylist screen (here), then review mode (19-review.js) ----
// Connecting a repo with no Stylist files lands here (13-github.js, 'none'). Stylist only reads: the user's coding
// assistant does the work on the app's `stylist-review` branch and leaves its progress and the review in
// .stylist/review/ there (the format is in MIGRATE.md). While it waits, the tab reads progress.json every 15 s,
// with the token when there is one. MV is kept in sessionStorage, so a reload carries on where it was.
const MV_BRANCH='stylist-review',MV_DIR='.stylist/review/',MV_EVERY=15000,MV_KEY='stylist.move.v1';
const MIGRATE_URL='https://github.com/g-ab/stylist/blob/main/MIGRATE.md';
const MV_STEPS=['started','captured','mapped','ready','applying','applied']; // progress.json "step", in order
var MV=null;try{MV=JSON.parse(sessionStorage.getItem(MV_KEY)||'null')}catch(e){} // {g, phase:'wait'|'review'|'apply', prog}
let mvTimer=null;
function mvSave(){try{MV?sessionStorage.setItem(MV_KEY,JSON.stringify(MV)):sessionStorage.removeItem(MV_KEY)}catch(e){}}
const mvLabel=()=>MV?`${MV.g.owner}/${MV.g.repo}`:'';

// one file of the repo, at a branch: JSON, text or a blob (screenshots). null when it isn't there (yet).
// No token: raw.githubusercontent.com (the time in the query gets past its 5-minute cache). Token: api.github.com.
async function ghRead(g,path,{ref=MV_BRANCH,as='json'}={}){
  const t=ghTk&&ghTk.t,p=((g.path?g.path+'/':'')+path).split('/').map(encodeURIComponent).join('/');
  const url=t?`${GH_API}/repos/${g.owner}/${g.repo}/contents/${p}?ref=${encodeURIComponent(ref)}`
    :`https://raw.githubusercontent.com/${g.owner}/${g.repo}/${encodeURIComponent(ref)}/${p}?t=${Date.now()}`;
  const r=await fetch(url,{headers:t?{Accept:'application/vnd.github.raw',Authorization:'Bearer '+t}:{},cache:'no-store'});
  if(r.status===404)return null;if(r.status===401)throw new Error('badtoken');if(!r.ok)throw new Error('http '+r.status);
  return as==='blob'?r.blob():as==='text'?r.text():r.json()}

// ---- The screen ----
function mvStart(g){MV={g:{owner:g.owner,repo:g.repo,ref:g.ref,path:g.path},phase:'wait',prog:null};mvSave();renderStart();mvPoll()}
function mvStop(){clearTimeout(mvTimer);mvTimer=null}
function mvLeave(){mvStop();MV=null;mvSave();rvClose();renderStart()}
function renderMove(){const on=!!MV&&MV.phase==='wait'&&!appLoaded();$('stMove').hidden=!on;if(!on)return;
  $('stHome').hidden=true;$('stNewForm').hidden=true;
  const r=mvLabel();$('mvTitle').textContent=`${r} isn’t on Stylist yet`;$('mvRepo').textContent=r;
  $('mvLine').textContent=`Move github.com/${r}${MV.g.path?'/'+MV.g.path:''} onto Stylist: follow ${MIGRATE_URL}`;
  const p=MV.prog||{},at=p.step==null?0:MV_STEPS.indexOf(p.step)+1,ready=at>=4&&!p.missing;
  const n=(k,s)=>p[k]!=null?s:'';
  const rows=[['Repo connected',ghTk?'Private · read with your token':'Read from GitHub'],
    ['Assistant started',at>=1?'Working on '+MV_BRANCH:'It pushes '+MV_BRANCH+' when it begins'],
    ['App running, screens captured',n('screens',`${p.screens} screen${p.screens===1?'':'s'}`)],
    ['Values matched to tokens',n('changes',`${p.places!=null?p.places+' places → ':''}${p.changes} change${p.changes===1?'':'s'} to review`)],
    ['Review ready',ready?'Saved on '+MV_BRANCH:'']];
  const cur=Math.min(at+1,5);
  $('mvSteps').innerHTML=rows.map((x,i)=>{const st=i<cur||ready?'done':i===cur?'now':'todo';
    return `<li class="${st}"><span class="mv-dot" aria-hidden="true"></span><span><b>${escH(x[0])}</b><small>${escH(i<=cur||ready?(x[1]||(st==='now'?'In progress':'')):'Waiting')}</small></span><span class="sr-only">${st==='done'?'done':st==='now'?'in progress':'not yet'}</span></li>`}).join('');
  $('mvNote').hidden=!p.note;$('mvNote').textContent=p.note?`From your assistant: ${p.note}`:'';
  $('mvOpen').hidden=!ready;$('mvLater').hidden=ready;
  $('mvErr').hidden=!MV.err;$('mvErr').textContent=MV.err||''}
// read progress.json now, then every 15 s while the screen waits
async function mvPoll(){mvStop();if(!MV||MV.phase==='review')return;
  try{const p=await ghRead(MV.g,MV_DIR+'progress.json');MV.err='';
    if(p&&typeof p==='object'){MV.prog=p;
      if(MV.phase==='wait'&&MV_STEPS.indexOf(p.step)>=3)MV.prog.missing=!(await ghRead(MV.g,MV_DIR+'review.json',{as:'text'}));}
    if(MV.phase==='apply'&&await rvApplied())return}
  catch(e){MV.err=e.message==='badtoken'?'Your GitHub token stopped working (it may have expired). Add a new one to keep going.':'GitHub can’t be reached right now. Trying again…';
    if(e.message==='badtoken'){mvSave();renderMove();ghAsk(MV.g,'badtoken');return}}
  mvSave();if(MV.phase==='wait')renderMove();else rvRenderApply();
  mvTimer=setTimeout(mvPoll,MV_EVERY)}
$('mvBack').onclick=mvLeave;
$('mvCopy').onclick=async()=>{try{await navigator.clipboard.writeText($('mvLine').textContent);$('mvCopy').textContent='Copied';setTimeout(()=>{$('mvCopy').textContent='Copy'},1600)}catch(e){toast('Select the line and copy it')}};
$('mvOpen').onclick=()=>{MV.phase='review';mvStop();mvSave();renderStart();rvOpen()};
