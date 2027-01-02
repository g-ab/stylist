// ---- Start screen: shown while no app is loaded. Open from GitHub, open the app's files, or start a new app ----
// A ?app=owner/repo link loads the app straight away (13-github.js), so the screen only flashes while it reads.
// While an app is moving onto Stylist (MV, 18-move.js), the start screen shows the Move onto Stylist screen instead,
// and review mode (19-review.js) covers the page.
function renderStart(){const on=appLoaded();document.body.classList.toggle('noapp',!on);$('start').hidden=on;if(on&&!CV.ready)showView('comp');  // an app already open when the page loads: the canvas starts beside the panel too
 
  if(on){$('stHome').hidden=false;$('stNewForm').hidden=true}
  const mv=!on&&!!MV&&MV.phase!=='review';$('stMove').hidden=!mv;
  if(mv)renderMove();else if(!on&&$('stNewForm').hidden)$('stHome').hidden=false}
// the Styles a new app can start on, from their own data (names and descriptions live in DENS)
$('stStyle').innerHTML=Object.keys(DENS).map(k=>`<button type="button" role="radio" aria-checked="${k==='default'}" data-s="${k}"><b>${escH(DENS[k].name)}</b><small>${escH(DENS[k].desc||'')}</small></button>`).join('');
$('stStyle').onclick=e=>{const b=e.target.closest('button[data-s]');if(!b)return;$('stStyle').querySelectorAll('button').forEach(x=>x.setAttribute('aria-checked',String(x===b)))};
$('stDest').onclick=e=>{const b=e.target.closest('button[data-t]');if(!b)return;$('stDest').querySelectorAll('button').forEach(x=>x.setAttribute('aria-checked',String(x===b)))};
for(const g of ['stDest','stStyle'])$(g).onkeydown=e=>{if(!['ArrowRight','ArrowLeft','ArrowDown','ArrowUp'].includes(e.key))return;e.preventDefault();
  const bs=[...$(g).querySelectorAll('button')],i=bs.indexOf(document.activeElement),n=bs[(i+(e.key==='ArrowRight'||e.key==='ArrowDown'?1:-1)+bs.length)%bs.length];n.focus();n.click()};
if(!$('stRepo').value)$('stRepo').value=ghLast?ghLast.repo+(ghLast.path?'/'+ghLast.path:''):'';
// connecting: the three outcomes are handled in 13-github.js; a repo GitHub doesn't show also gets a line here
$('stGh').onsubmit=async e=>{e.preventDefault();const g=ghParse($('stRepo').value),m=$('stGhMsg');
  if(!g){m.textContent='Type the repo, like g-ab/cast, or paste its GitHub link.';return}
  $('stGhGo').disabled=true;m.textContent=`Reading ${ghLabel(g)}…`;
  const out=await ghConnect(g,t=>{m.textContent=t},false);
  m.dataset.out=out;if(out==='opened'||out==='none')m.textContent='';
  else if(out!=='offline')m.innerHTML=`${out==='badtoken'?'Your token didn’t work for':'Repo not found:'} <code>${escH(ghLabel(g))}</code>. If it’s private, <button type="button" class="st-lnk" id="stTok">add a token</button>.`;
  $('stGhGo').disabled=false};
$('stGhMsg').onclick=e=>{if(e.target.id!=='stTok')return;const g=ghParse($('stRepo').value);if(g)ghAsk(g,$('stGhMsg').dataset.out||'notfound')};
$('stFiles').onclick=()=>$('appFiles').click();
$('stNew').onclick=()=>{$('stHome').hidden=true;$('stNewForm').hidden=false;$('stName').value='';$('stName').focus()};
const stHomeBack=()=>{$('stNewForm').hidden=true;$('stHome').hidden=false;$('stNew').focus()};
$('stBack').onclick=stHomeBack;$('stCancel').onclick=stHomeBack;
// a new app starts on Stylist's defaults: grey neutrals, black accent, support from the neutrals, the default Style
function startNew(name,target,style){undoReset();S=JSON.parse(JSON.stringify(DEFAULTS));if(DENS[style])styleInto(style);else loadFont(S.ui);
  APP=appDefault();APP.name=name;APP.target=TGT[target]?target:'css';APP.source='New app, not exported yet';
  APP.origin={new:true,style:[],sent:[],loaded:today(),base:{settings:{...S}}};saveApp();apply();showView('comp');toast(`${name}: ready to style`)}
$('stNewForm').onsubmit=e=>{e.preventDefault();const n=$('stName').value.trim();if(!n){$('stName').focus();return}
  startNew(n,($('stDest').querySelector('[aria-checked="true"]')||{}).dataset?.t||'css',($('stStyle').querySelector('[aria-checked="true"]')||{}).dataset?.s||'default')};
// drop the app's files anywhere on the start screen
$('start').addEventListener('dragover',e=>{e.preventDefault();$('start').classList.add('drag')});
$('start').addEventListener('dragleave',e=>{if(!$('start').contains(e.relatedTarget))$('start').classList.remove('drag')});
$('start').addEventListener('drop',e=>{e.preventDefault();$('start').classList.remove('drag');if(e.dataTransfer.files.length)openFiles(e.dataTransfer.files)});
renderStart();
