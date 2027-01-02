// ---- Connect the app's repo: read its Stylist files from GitHub, no download needed ----
// Connecting has three outcomes, the same from the start screen, a ?app= link and Reload from GitHub:
//   'opened'   Stylist files found → the editor (openFiles(), exactly as "Open app style…" does)
//   'none'     the repo is there but has no Stylist files → "Your app isn't on Stylist yet"
//   'notfound' GitHub shows no such repo: missing, or private → ask for a token
// ('badtoken': the saved token was refused; 'unsure': no files and GitHub didn't answer the lookup, e.g. rate limit.)
// Without a token, files come from raw.githubusercontent.com; api.github.com is asked about the repo when no files were found
// (that lookup is what tells 'none' from 'notfound'), and after opening one, for its default branch and whether the branch it was read from is merged (ghAbout()). With a token, everything goes through
// api.github.com, and the token is sent nowhere else.
// Also opens from a link: ?app=owner/repo (optionally ?app=owner/repo/folder).
const GH_FILES=['stylist.json','stylist-theme.css','app-tokens.css','components.json','stylist-icons.css',
  'brand/logo.svg','brand/logo-dark.svg','brand/mark.svg','brand/mark-dark.svg','brand/favicon.svg','brand/favicon-dark.svg'];
const GH_API='https://api.github.com';
let ghLast=null;try{ghLast=JSON.parse(localStorage.getItem('stylist.gh.v1')||'null')}catch(e){}
// "owner/repo", "owner/repo/folder", "github.com/owner/repo", ".../tree/branch/folder" → {owner,repo,ref,path}
function ghParse(s,folder){s=String(s||'').trim().replace(/^https?:\/\//,'').replace(/^(www\.)?github\.com\//,'').replace(/\.git$/,'').replace(/\/+$/,'');
  const p=s.split('/').filter(Boolean);if(p.length<2||!/^[\w.-]+$/.test(p[0])||!/^[\w.-]+$/.test(p[1]))return null;
  let ref='HEAD',path=p.slice(2);if(path[0]==='tree'&&path[1]){ref=path[1];path=path.slice(2)}
  const extra=String(folder||'').trim().replace(/^\/+|\/+$/g,'');if(extra)path=extra.split('/');
  if(path.some(x=>x==='..'))return null;
  return {owner:p[0],repo:p[1],ref,path:path.join('/')}}
const ghLabel=g=>`${g.owner}/${g.repo}${g.path?'/'+g.path:''}`;
// where the style was read from, branch included: "owner/repo", or "owner/repo/tree/<branch>[/folder]" (ghParse reads both)
const ghSpec=g=>`${g.owner}/${g.repo}${g.ref&&g.ref!=='HEAD'?'/tree/'+g.ref:''}${g.path?'/'+g.path:''}`;

// ---- The token, for private repos ----
// Kept for this tab only (sessionStorage) unless "Remember on this browser" (localStorage). Forget clears both.
// Stylist doesn't limit which repos it's tried on: GitHub decides what the token reaches.
const GH_TK='stylist.ghtoken.v1';
var ghTk=null; // var: the app bar reads it while the page loads, before this file runs
try{ghTk=JSON.parse(sessionStorage.getItem(GH_TK)||localStorage.getItem(GH_TK)||'null')}catch(e){}
function ghKeep(t,remember){ghTk={t,remember:!!remember};
  try{sessionStorage.removeItem(GH_TK);localStorage.removeItem(GH_TK);(remember?localStorage:sessionStorage).setItem(GH_TK,JSON.stringify(ghTk))}catch(e){}}
function ghForget(){ghTk=null;try{sessionStorage.removeItem(GH_TK);localStorage.removeItem(GH_TK)}catch(e){}}

// does GitHub show this repo? 'ok' | 'notfound' | 'badtoken' | 'unsure' | 'offline'
const GH_DEF={}; // the default branch's name, per repo, from the same lookup
async function ghRepo(g,t){let r;
  try{r=await fetch(`${GH_API}/repos/${g.owner}/${g.repo}`,{headers:{Accept:'application/vnd.github+json',...(t?{Authorization:'Bearer '+t}:{})},cache:'no-store'})}
  catch(e){return 'offline'}
  if(r.ok)try{GH_DEF[`${g.owner}/${g.repo}`]=(await r.json()).default_branch||''}catch(e){}
  return r.ok?'ok':r.status===401?'badtoken':r.status===404?'notfound':'unsure'}
async function ghFetch(g,t){
  const dir=g.path?g.path.split('/').map(encodeURIComponent).join('/')+'/':'',ref=g.ref&&g.ref!=='HEAD'?`?ref=${encodeURIComponent(g.ref)}`:'';
  const url=n=>t?`${GH_API}/repos/${g.owner}/${g.repo}/contents/${dir}${n}${ref}`:`https://raw.githubusercontent.com/${g.owner}/${g.repo}/${encodeURIComponent(g.ref)}/${dir}${n}`;
  const opt=t?{headers:{Accept:'application/vnd.github.raw',Authorization:'Bearer '+t},cache:'no-store'}:{cache:'no-store'};
  const got=await Promise.all(GH_FILES.map(async n=>{try{const r=await fetch(url(n),opt);return r.ok?new File([await r.text()],n):null}catch(e){return {err:e}}}));
  if(got.length&&got.every(x=>x&&x.err))throw new Error('offline');
  return got.filter(x=>x&&!x.err)}
// after opening: the default branch's name, and whether the branch it was read from is merged. The line under the app's name
// says "merged" or "not merged" only once GitHub has answered. A link to the default branch itself counts as no branch.
async function ghAbout(g,t){const o=APP.origin;if(!o)return;delete o.merged;
  const get=async p=>{try{const r=await fetch(`${GH_API}/repos/${g.owner}/${g.repo}${p}`,{headers:{Accept:'application/vnd.github+json',...(t?{Authorization:'Bearer '+t}:{})},cache:'no-store'});return r.ok?await r.json():null}catch(e){return null}};
  const id=`${g.owner}/${g.repo}`,br=g.ref&&g.ref!=='HEAD'?g.ref:'';if(!GH_DEF[id])await ghRepo(g,t);
  const def=GH_DEF[id];if(!def||APP.origin!==o)return;o.def=def;
  if(br===def){const h=ghSpec({...g,ref:'HEAD'});o.from='github:'+h;APP.gh=h;delete o.pr}
  else if(br){const c=await get(`/compare/${encodeURIComponent(def)}...${encodeURIComponent(br)}`);
    if(c){let done=c.ahead_by===0;
      // merged with its commits squashed: GitHub still counts them as ahead, so its pull requests tell
      if(!done){const tip=((c.commits||[]).at(-1)||{}).sha,ps=await get(`/pulls?state=all&head=${encodeURIComponent(g.owner+':'+br)}`);done=!!(ps&&tip&&ps.some(p=>p.merged_at&&p.head.sha===tip));
        const open=ps&&ps.find(p=>p.state==='open');if(open&&!o.pr)o.pr=open.html_url}
      if(APP.origin===o)o.merged=done}}
  if(APP.origin===o){saveApp();apply()}}
// read the repo and open it; returns one of the outcomes above (throws when GitHub can't be reached at all)
async function ghOpen(g,t=ghTk&&ghTk.t){
  if(t){const s=await ghRepo(g,t);if(s==='offline')throw new Error('offline');
    if(s==='badtoken'){const anon=await ghOpen(g,null);return anon==='opened'||anon==='none'?anon:'badtoken'}
    if(s==='notfound')return 'notfound'}
  const files=await ghFetch(g,t);
  if(!files.some(f=>f.name==='stylist.json'||f.name==='stylist-theme.css')){
    const s=t?'ok':await ghRepo(g);if(s==='offline')throw new Error('offline');if(s!=='ok')return s==='notfound'?'notfound':'unsure';
    // a branch with no Stylist files (merged and deleted, or reverted): the default branch has them, or nothing does
    if(g.ref&&g.ref!=='HEAD'){const d=await ghOpen({...g,ref:'HEAD'},t);if(d==='opened')toast(`${g.ref} isn’t there anymore: reading the default branch`);return d}
    // a move onto Stylist that's done but not merged yet: open it from its branch (18-move.js)
    if(await mvUnmerged(g,t))return ghOpen({...g,ref:MV_BRANCH},t);
    return 'none'}
  await openFiles(files);
  const br=g.ref&&g.ref!=='HEAD'?g.ref:'';
  // read from a branch: its pull request, if the assistant has opened one (progress.json "pr", MIGRATE.md step 11)
  if(br&&APP.origin){let pr=null;try{const p=await ghRead(g,MV_DIR+'progress.json',{ref:br,t});pr=p&&/^https:\/\/github\.com\/[\w.-]+\/[\w.-]+\/pull\/\d+$/.test(p.pr||'')?p.pr:null}catch(e){}APP.origin.pr=pr}
  else if(APP.origin)delete APP.origin.pr;
  APP.source=`Opened from GitHub: ${ghLabel(g)}${br?` · branch ${br}`:''} · ${new Date().toLocaleDateString()}`;APP.gh=ghSpec(g);if(APP.origin)APP.origin.from='github:'+ghSpec(g);saveApp();apply();
  ghAbout(g,t);
  ghLast={repo:`${g.owner}/${g.repo}`,path:g.path};try{localStorage.setItem('stylist.gh.v1',JSON.stringify(ghLast))}catch(e){}
  return 'opened'}

// ---- What each outcome shows (the dialog #ghmod: "not on Stylist yet", or the token) ----
let ghPending=null; // the repo the token dialog is for
const ghClose=()=>{$('ghmod').hidden=true;ghPending=null};
const ghTokenUrl=g=>'https://github.com/settings/personal-access-tokens/new?'+new URLSearchParams({name:`Stylist: ${g.owner}/${g.repo}`.slice(0,40),
  description:`Lets Stylist read ${g.owner}/${g.repo}'s style files`,target_name:g.owner,expires_in:'7',contents:'read'});
// no Stylist files: the move onto Stylist starts (18-move.js). With another app open, the dialog says to close it first.
function ghNotYet(g){if(!appLoaded()){$('ghmod').hidden=true;mvStart(g);return}
  const r=escH(ghLabel(g));$('ghTok').hidden=true;$('ghNone').hidden=false;
  $('ghNoneTitle').textContent='Your app isn’t on Stylist yet';
  $('ghNoneText').innerHTML=`<code>${r}</code> has no Stylist files. To move it onto Stylist, close ${escH(APP.name||'the app that’s open')} first (app menu → Close app), then connect <code>${r}</code> again.`;
  $('ghmod').setAttribute('aria-labelledby','ghNoneTitle');$('ghmod').hidden=false;$('ghNoneOk').focus()}
const GH_WHY={notfound:()=>'Your repository wasn’t found, if it’s private, Stylist needs a token to read it.',
  unsure:r=>`No Stylist files found in <code>${r}</code>. If the repo is private, Stylist needs a token to read it.`,
  badtoken:r=>`Your token didn’t work for <code>${r}</code>: it may have expired, or been copied in part. Make a new one.`,
  missed:r=>`Your token can’t see <code>${r}</code>. Check the repo name, or make a token that includes this repo.`};
function ghAsk(g,why){ghPending=g;
  if(why==='notfound'&&ghTk)why='missed';
  $('ghNone').hidden=true;$('ghTok').hidden=false;$('ghWhy').innerHTML=(GH_WHY[why]||GH_WHY.notfound)(escH(ghLabel(g)));
  $('ghLink').href=ghTokenUrl(g);
  $('ghTokIn').value='';$('ghRem').checked=!!(ghTk&&ghTk.remember);$('ghMsg').textContent='';$('ghForget').hidden=!ghTk;
  $('ghmod').setAttribute('aria-labelledby','ghTokTitle');$('ghmod').hidden=false;$('ghTokIn').focus()}
// the same handling wherever the repo is read; msg(text) shows progress or problems where the user is looking
// (the start screen says "Repo not found" in its card and asks for the token from there: ask=false)
async function ghConnect(g,msg=toast,ask=true){
  let out;try{out=await ghOpen(g)}catch(e){msg('GitHub can’t be reached from here. This works on the Stylist website (g-ab.github.io/stylist), with an internet connection.');return 'offline'}
  if(out==='none')ghNotYet(g);else if(out!=='opened'&&ask)ghAsk(g,out);
  return out}
$('ghTok').onsubmit=async e=>{e.preventDefault();const g=ghPending,t=$('ghTokIn').value.trim(),m=$('ghMsg');if(!g)return;
  if(!t){m.textContent='Paste the token GitHub showed you.';$('ghTokIn').focus();return}
  $('ghGo').disabled=true;m.textContent=`Reading ${ghLabel(g)}…`;let out;
  try{out=await ghOpen(g,t)}catch(err){out='offline'}
  $('ghGo').disabled=false;
  if(out==='opened'||out==='none'){ghKeep(t,$('ghRem').checked);ghClose();renderAppBar();if(out==='none')ghNotYet(g);else toast(`${APP.name||ghLabel(g)}: opened from GitHub`);return}
  m.textContent=out==='offline'?'GitHub can’t be reached from here.':out==='badtoken'?'GitHub didn’t accept this token. Check you copied all of it, or make a new one.'
    :`This token can’t see ${g.owner}/${g.repo}. Under Repository access, pick this repo, and check Contents is Read-only.`};
$('ghCancel').onclick=ghClose;$('ghX').onclick=ghClose;$('ghNoneOk').onclick=ghClose;
$('ghForget').onclick=()=>{ghForget();$('ghForget').hidden=true;$('ghRem').checked=false;$('ghMsg').textContent='Token forgotten.';renderAppBar()};
$('ghmod').onclick=e=>{if(e.target===$('ghmod'))ghClose()};
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!$('ghmod').hidden)ghClose()});
// a link with ?app=owner/repo opens that app straight away (and asks for a token if the repo can't be seen)
{const q=new URLSearchParams(location.search).get('app'),g=q&&ghParse(q);
  if(g){if(!appLoaded())$('stRepo').value=ghLabel(g);ghConnect(g)}}
