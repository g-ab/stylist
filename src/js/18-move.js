// ---- Moving an app onto Stylist: the Move onto Stylist screen (here), then review mode (19-review.js) ----
// Connecting a repo with no Stylist files lands here (13-github.js, 'none'). Stylist only reads: the user's coding
// assistant does the work on the app's `stylist-review` branch and leaves its progress and the review in
// .stylist/review/ there (the format is in MIGRATE.md). While it waits, the tab reads progress.json every 15 s,
// with the token when there is one. MV is kept in sessionStorage, so a reload carries on where it was.
// The same screen shows both waits: before the review (phase 'wait') and after Done (phase 'apply', then 'opening'
// once the Stylist files are on the default branch, until the editor is up).
const MV_BRANCH='stylist-review',MV_DIR='.stylist/review/',MV_EVERY=15000,MV_KEY='stylist.move.v1';
const MIGRATE_URL='https://github.com/g-ab/stylist/blob/main/MIGRATE.md';
const MV_STEPS=['started','captured','mapped','ready','applying','applied','merging']; // progress.json "step", in order ('merging': older assistants)
const MV_STALE=10*60*1000; // no news from the assistant for this long: say it may be waiting for the user
var MV=null;try{MV=JSON.parse(sessionStorage.getItem(MV_KEY)||'null')}catch(e){} // {g, phase:'wait'|'review'|'apply'|'opening', prog, changedAt, checkedAt, line, sum}
if(MV&&MV.phase==='opening')MV.phase='apply'; // a reload while opening: look again
let mvTimer=null;
function mvSave(){try{MV?sessionStorage.setItem(MV_KEY,JSON.stringify(MV)):sessionStorage.removeItem(MV_KEY)}catch(e){}}
const mvLabel=()=>MV?`${MV.g.owner}/${MV.g.repo}`:'';

// one file of the repo, at a branch: JSON, text or a blob (screenshots). null when it isn't there (yet).
// No token: raw.githubusercontent.com (the time in the query gets past its 5-minute cache). Token: api.github.com.
async function ghRead(g,path,{ref=MV_BRANCH,as='json',t=ghTk&&ghTk.t}={}){
  const p=((g.path?g.path+'/':'')+path).split('/').map(encodeURIComponent).join('/');
  const url=t?`${GH_API}/repos/${g.owner}/${g.repo}/contents/${p}?ref=${encodeURIComponent(ref)}`
    :`https://raw.githubusercontent.com/${g.owner}/${g.repo}/${encodeURIComponent(ref)}/${p}?t=${Date.now()}`;
  const r=await fetch(url,{headers:t?{Accept:'application/vnd.github.raw',Authorization:'Bearer '+t}:{},cache:'no-store'});
  if(r.status===404)return null;if(r.status===401)throw new Error('badtoken');if(!r.ok)throw new Error('http '+r.status);
  return as==='blob'?r.blob():as==='text'?r.text():r.json()}

// A move that's done (the assistant has applied the review: step 'applied' or later, or no progress left) but not
// merged yet: Stylist files on stylist-review. Connecting the repo opens them from there; a move still running
// (earlier step) goes back to the Move onto Stylist screen instead.
async function mvUnmerged(g,t){try{if(!await ghRead(g,'stylist.json',{as:'text',t}))return false;
  const p=await ghRead(g,MV_DIR+'progress.json',{t});return !p||MV_STEPS.indexOf(p.step)>=MV_STEPS.indexOf('applied')}catch(e){return false}}

// ---- The screen ----
function mvStart(g){MV={g:{owner:g.owner,repo:g.repo,ref:g.ref,path:g.path},phase:'wait',prog:null,since:Date.now()};mvSave();renderStart();mvPoll()}
function mvStop(){clearTimeout(mvTimer);mvTimer=null}
function mvLeave(){mvStop();MV=null;mvSave();rvClose();renderStart()}
const ago=t=>{const s=Math.max(0,Math.round((Date.now()-t)/1000));return s<10?'just now':s<60?s+' s ago':Math.round(s/60)+' min ago'};
function renderMove(){const ph=MV&&MV.phase,on=!!MV&&(ph==='wait'||ph==='apply'||ph==='opening')&&!appLoaded();$('stMove').hidden=!on;if(!on)return;
  $('stHome').hidden=true;$('stNewForm').hidden=true;
  const r=mvLabel(),p=MV.prog||{},at=p.step==null?0:MV_STEPS.indexOf(p.step)+1,wait=ph==='wait';
  $('mvBack').textContent=wait?'← Back':'← Back to the review';
  $('mvTitle').textContent=wait?`${r} isn’t on Stylist yet`:ph==='opening'?`Opening ${MV.g.repo} in the editor…`:`Applying your review to ${r}`;
  $('mvLead').textContent=wait?'Your coding assistant moves it over: it runs the app, captures its screens and matches all tokens. Nothing changes on your branch until you’ve reviewed it here.'
    :`Your assistant applies what you decided on ${MV_BRANCH}. Then the editor opens with your app from that branch: restyle it as much as you like, and merge into your default branch when you’re ready.`;
  $('mvAskT').textContent=wait?'Paste this in Claude Code':'Paste this back in Claude Code';
  $('mvAskP').innerHTML=wait?`Open a Claude Code session on <b>${escH(r)}</b> (web or desktop) and paste:`:'In the same Claude Code session:';
  $('mvPickF').hidden=!wait;if(wait)renderMvPick();
  $('mvLine').textContent=wait?mvAskLine(r):(MV.line||'');
  $('mvNotes').hidden=!wait;$('mvSum').hidden=wait;if(!wait)$('mvSum').textContent=MV.sum||'';
  let rows,cur,done;
  if(wait){const ready=at>=4&&!p.missing,n=(k,s)=>p[k]!=null?s:'';
    rows=[['Repo connected',ghTk?'Private · read with your token':'Read from GitHub'],
      ['Assistant started',at>=1?'Working on '+MV_BRANCH:'It pushes '+MV_BRANCH+' when it begins'],
      ['App running, screens captured',n('screens',`${p.screens} screen${p.screens===1?'':'s'}`)],
      ['Values matched to tokens',n('changes',`${p.places!=null?p.places+' places → ':''}${p.changes} change${p.changes===1?'':'s'} to review`)],
      ['Review ready',ready?'Saved on '+MV_BRANCH:'']];
    cur=Math.min(at+1,5);done=ready;$('mvOpen').hidden=!ready;$('mvLater').hidden=ready}
  else{const k=MV.kept||0;
    rows=[['Review done',MV.sum0||''],
      ['Line received',at>=5?'Applying on '+MV_BRANCH:'Waiting for you to paste the line'],
      ['Kept values applied',at>=6?(k?`${k} value${k===1?'':'s'} kept as the app’s own`:'Nothing kept as is'):''],
      [`Opening ${MV.g.repo} in the editor`,ph==='opening'?`Reading the Stylist files from ${MV_BRANCH}…`:'From '+MV_BRANCH+', before merging']];
    cur=ph==='opening'?3:at>=6?3:at>=5?2:1;done=false;$('mvOpen').hidden=true;$('mvLater').hidden=false}
  $('mvSteps').innerHTML=rows.map((x,i)=>{const st=i<cur||done?'done':i===cur?'now':'todo';
    return `<li class="${st}"><span class="mv-dot" aria-hidden="true"></span><span><b>${escH(x[0])}</b><small>${escH(i<=cur||done?(x[1]||(st==='now'?'In progress':'')):'Waiting')}</small></span><span class="sr-only">${st==='done'?'done':st==='now'?'in progress':'not yet'}</span></li>`}).join('');
  $('mvNote').hidden=!p.note;$('mvNote').textContent=p.note?`From your assistant: ${p.note}`:'';
  $('mvErr').hidden=!MV.err;$('mvErr').textContent=MV.err||'';
  mvTick()}
// "checked 10 s ago", and a hint when the assistant has been quiet for a while (it may be waiting for the user)
function mvTick(){if(!MV||$('stMove').hidden)return;const p=MV.prog||{};
  $('mvChecked').textContent=MV.checkedAt?`checked ${ago(MV.checkedAt)}`:'checks the repo every 15 s';
  const last=Date.parse(p.at||'')||MV.changedAt||MV.since,quiet=last&&Date.now()-last>MV_STALE;
  const waiting=MV.phase==='wait'?!(MV_STEPS.indexOf(p.step)>=3&&!p.missing):MV.phase==='apply';
  $('mvStale').hidden=!(quiet&&waiting);
  if(quiet&&waiting)$('mvStale').textContent=`No news from your assistant for ${Math.round((Date.now()-last)/60000)} minutes. It may be waiting for you in Claude Code, or its session may have stopped: open it to check.`}
setInterval(mvTick,5000);
// read progress.json now, then every 15 s while a screen waits; after Done, also look for the Stylist files on the
// default branch: when they're there, open them like any connected app
async function mvPoll(){mvStop();if(!MV||MV.phase==='review'||MV.phase==='opening')return;
  try{const p=await ghRead(MV.g,MV_DIR+'progress.json');MV.err='';MV.checkedAt=Date.now();
    if(p&&typeof p==='object'){if(JSON.stringify(p)!==JSON.stringify({...MV.prog,missing:undefined}))MV.changedAt=Date.now();MV.prog=p;
      if(MV.phase==='wait'&&MV_STEPS.indexOf(p.step)>=3)MV.prog.missing=!(await ghRead(MV.g,MV_DIR+'review.json',{as:'text'}));}
    // the review applied: open the app from stylist-review (or from the default branch, if the assistant merged already)
    if(MV.phase==='apply'){const applied=MV.prog&&MV_STEPS.indexOf(MV.prog.step)>=MV_STEPS.indexOf('applied');
      const ref=applied&&await ghRead(MV.g,'stylist.json',{as:'text'})?MV_BRANCH:await ghRead(MV.g,'stylist.json',{ref:'HEAD',as:'text'})?'HEAD':null;
      if(ref){await mvFinish(ref);return}}}
  catch(e){MV.err=e.message==='badtoken'?'Your GitHub token stopped working (it may have expired). Add a new one to keep going.':'GitHub can’t be reached right now. Trying again…';
    if(e.message==='badtoken'){mvSave();renderMove();ghAsk(MV.g,'badtoken');return}}
  mvSave();renderMove();
  mvTimer=setTimeout(mvPoll,MV_EVERY)}
// the last step stays on screen until the editor is up; if opening fails, say so and look again
async function mvFinish(ref){const g=MV.g;MV.phase='opening';MV.err='';mvSave();renderMove();
  let out;try{out=await ghOpen({...g,ref})}catch(e){out='offline'}
  if(out==='opened'){MV=null;mvSave();renderStart();renderAppBar();toast(`${g.repo} is on Stylist`);return}
  MV.phase='apply';MV.err='The Stylist files are there, but they couldn’t be opened yet. Trying again…';mvSave();renderMove();mvTimer=setTimeout(mvPoll,MV_EVERY)}
$('mvBack').onclick=()=>{if(MV&&MV.phase!=='wait'){mvStop();MV.phase='review';MV.err='';mvSave();renderStart();rvOpen()}else mvLeave()};
$('mvCheck').onclick=()=>{if(MV&&MV.phase!=='opening')mvPoll()};
// How the moved app starts (6 Dec 2026): matched (its own Style, every value translated onto Stylist's steps) or on one
// of Stylist's Styles (the Style gives corners, type, spacing and the rest; matching covers colour). The choice rides in the
// line the user pastes; MIGRATE.md step 6 reads it.
let mvPick='match';
function mvAskLine(r){const at=`github.com/${r}${MV.g.path?'/'+MV.g.path:''}`;
  return mvPick==='match'?`Move ${at} onto Stylist, matching its look: follow ${MIGRATE_URL}`
    :`Move ${at} onto Stylist with the ${DENS[mvPick].name} Style ("dens": "${mvPick}"): follow ${MIGRATE_URL}`}
function renderMvPick(){const it=(k,b,s)=>`<button type="button" role="radio" aria-checked="${k===mvPick}" data-p="${k}"><b>${escH(b)}</b><small>${escH(s)}</small></button>`;
  $('mvPick').innerHTML=it('match','Match my app','Keeps its look, as its own Style')+Object.keys(DENS).filter(k=>!DENS[k].legacy).map(k=>it(k,DENS[k].name,DENS[k].desc||'')).join('')}
$('mvPick').onclick=e=>{const b=e.target.closest('button[data-p]');if(!b)return;mvPick=b.dataset.p;renderMvPick();$('mvLine').textContent=mvAskLine(mvLabel());$('mvPick').querySelector(`[data-p="${mvPick}"]`).focus()};
$('mvPick').onkeydown=e=>{if(!['ArrowRight','ArrowLeft','ArrowDown','ArrowUp'].includes(e.key))return;e.preventDefault();
  const ks=[...$('mvPick').querySelectorAll('button')].map(b=>b.dataset.p),i=ks.indexOf(mvPick);mvPick=ks[(i+(e.key==='ArrowRight'||e.key==='ArrowDown'?1:-1)+ks.length)%ks.length];
  renderMvPick();$('mvLine').textContent=mvAskLine(mvLabel());$('mvPick').querySelector(`[data-p="${mvPick}"]`).focus()};
$('mvCopy').onclick=async()=>{try{await navigator.clipboard.writeText($('mvLine').textContent);$('mvCopy').textContent='Copied';setTimeout(()=>{$('mvCopy').textContent='Copy'},1600)}catch(e){toast('Select the line and copy it')}};
$('mvOpen').onclick=()=>{MV.phase='review';mvStop();mvSave();renderStart();rvOpen()};
