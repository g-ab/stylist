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
// the line to paste (with Copy, the notes or the summary): the content of the step that waits on the person (14 Dec 2026)
const MV_PASTE=$('mvPaste');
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
function renderMove(){const ph=MV&&MV.phase,on=!!MV&&(ph==='wait'||ph==='apply'||ph==='opening')&&!appLoaded();$('stMove').hidden=!on;if(!on)return;
  $('stHome').hidden=true;$('stNewForm').hidden=true;
  const r=mvLabel(),p=MV.prog||{},at=p.step==null?0:MV_STEPS.indexOf(p.step)+1,wait=ph==='wait';
  $('mvBack').textContent=wait?'← Back':'← Back to the review';
  $('mvTitle').textContent=wait?`${r} isn’t on Stylist yet`:ph==='opening'?`Opening ${MV.g.repo} in the editor…`:`Applying your review to ${r}`;
  $('mvLead').textContent=wait?'Your coding assistant moves it over: it runs the app, captures its screens and matches all tokens with changes available for review.'
    :`Your assistant applies the review on ${MV_BRANCH}. Then the editor opens with your app from that branch: restyle it as much as you like, and merge into your default branch when you’re ready.`;
  $('mvLine').textContent=wait?mvAskLine(r):(MV.line||'');
  $('mvExp').hidden=!wait;$('mvSum').hidden=wait;if(!wait)$('mvSum').textContent=MV.sum||'';
  // the steps as Task rows (15-task-rows.js): a short count on the right, the rest in the row's details
  const N=(n,one)=>n==null?'':`${n} ${one}${n===1?'':'s'}`;let rows,cur,done;
  if(wait){const ready=at>=4&&!p.missing;
    rows=[{label:'Repo connected',details:[{label:ghTk?'Private, read with your token':'Read from GitHub',meta:r}]},
      {label:'Paste this to your agent',turn:true,content:MV_PASTE,details:[{label:at>=1?'Working on':'Done when it pushes this branch',meta:MV_BRANCH}]},
      {label:'App running, screens captured',amount:N(p.screens,'screen')},
      {label:'Values matched to tokens',amount:N(p.changes,'change'),details:p.changes==null?[]:[...(p.places!=null?[{label:'Places in the app’s styles',meta:p.places}]:[]),{label:'Changes to review',meta:p.changes}]},
      {label:'Review ready',details:ready?[{label:'Saved on',meta:MV_BRANCH}]:[]}];
    cur=Math.min(at+1,5);done=ready;$('mvOpen').hidden=!ready;$('mvLater').hidden=ready}
  else{rows=[{label:'Review done',details:MV.sum0?[{label:MV.sum0}]:[]},
      {label:'Paste this back to your agent',turn:true,content:MV_PASTE,details:[{label:at>=5?'Applying on':'Done when it starts applying on',meta:MV_BRANCH}]},
      {label:'Pull request opened',details:at>=6?[p.pr?{label:'A draft, not merged'}:{label:'Applied on',meta:MV_BRANCH}]:[]},
      {label:`Opening ${MV.g.repo} in the editor`,details:[{label:ph==='opening'?'Reading the Stylist files from':'Opens before merging, from',meta:MV_BRANCH}]}];
    cur=ph==='opening'?3:at>=6?3:at>=5?2:1;done=false;$('mvOpen').hidden=true;$('mvLater').hidden=false}
  // the running step: when the assistant last gave news; it fails while GitHub can't be read, and says "No news" when quiet
  const err=MV.err||'',quiet=mvQuiet();MV.quiet=quiet;
  // the step waiting on the person ('turn': the line to paste) shows no "last news": the assistant hasn't started it
  taskRows($('mvSteps'),rows.map((x,i)=>{const st=i<cur||done?'done':i===cur?(x.turn?'turn':'running'):'waiting',{turn,...y}=x,o={key:(wait?'w':'a')+i,step:i+1,...y,status:st,details:st==='waiting'?[]:[...(x.details||[])]};
    if(st==='waiting')delete o.content;
    if(st==='running'||st==='turn'){if(st==='running')o.details.push(mvNews());
      if(err){o.status='failed';o.pill={text:/token/.test(err)?'Token stopped working':/opened/.test(err)?'Not opened yet':'Can’t reach GitHub',tone:'destructive',retry:!/token/.test(err)}}
      else if(quiet)o.pill={text:st==='turn'?'Still waiting':'No news',tone:'warning'}}
    return o}));
  $('mvNote').hidden=!p.note;$('mvNote').textContent=p.note?`From your assistant: ${p.note}`:'';
  $('mvErr').hidden=!MV.err;$('mvErr').textContent=MV.err||'';
  mvTick()}
// "checked 10 s ago", and a hint when the assistant has been quiet for a while (it may be waiting for the user)
function mvLast(){const p=MV.prog||{};return Date.parse(p.at||'')||MV.changedAt||MV.since}
function mvNews(){const p=MV.prog||{};return Date.parse(p.at||'')||MV.changedAt?{label:'Last news from your assistant',ago:mvLast()}:{label:'Started waiting',ago:MV.since}}
// minutes without news while Stylist waits on the assistant, or 0
function mvQuiet(){const p=MV.prog||{},last=mvLast(),quiet=last&&Date.now()-last>MV_STALE;
  const waiting=MV.phase==='wait'?!(MV_STEPS.indexOf(p.step)>=3&&!p.missing):MV.phase==='apply';
  return quiet&&waiting?Math.round((Date.now()-last)/60000):0}
// the step in progress waits on the person (the line not pasted yet, as far as Stylist can tell)
function mvTurn(){const p=MV.prog||{},at=p.step==null?0:MV_STEPS.indexOf(p.step)+1;return MV.phase==='wait'?at<1:MV.phase==='apply'&&at<5}
function mvTick(){if(!MV||$('stMove').hidden)return;
  const q=mvQuiet();if(!q!==!MV.quiet){renderMove();return}
  $('mvChecked').textContent=MV.checkedAt?`checked ${ago(MV.checkedAt)}`:'checks the repo every 15 s';trAgo($('mvSteps'));
  $('mvStale').hidden=!q;
  if(q)$('mvStale').textContent=mvTurn()?`Nothing from your assistant for ${q} minutes. If you haven’t pasted the line yet, paste it in Claude Code; if you have, open that session to check.`
    :`No news from your assistant for ${q} minutes. It may be waiting for you in Claude Code, or its session may have stopped: open it to check.`}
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
// A move always matches the app (6 Dec 2026): its values are translated onto Stylist's steps and become the app's own Style
// (dens "app"); Stylist's Styles stay one click away in the editor. MIGRATE.md step 6 reads "matching its look".
const mvAskLine=r=>`Move github.com/${r}${MV.g.path?'/'+MV.g.path:''} onto Stylist, matching its look: follow ${MIGRATE_URL}`;
$('mvCopy').onclick=async()=>{try{await navigator.clipboard.writeText($('mvLine').textContent);$('mvCopy').textContent='Copied';setTimeout(()=>{$('mvCopy').textContent='Copy'},1600)}catch(e){toast('Select the line and copy it')}};
$('mvExpBtn').onclick=()=>{const o=$('mvExpBtn').getAttribute('aria-expanded')!=='true';$('mvExpBtn').setAttribute('aria-expanded',o);$('mvNotes').hidden=!o};
$('mvOpen').onclick=()=>{MV.phase='review';mvStop();mvSave();renderStart();rvOpen()};
