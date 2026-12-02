// ---- Review mode: the user goes through the assistant's proposal screen by screen (agreed in the canvas, 30 Nov) ----
// review.json lists the captured screens (each as it is and with the changes) and the changes, each with its places
// in pixels of the capture. Every change starts on "Use token"; the user can switch it to "Keep as is" (the value
// stays the app's own). Decisions are kept in this browser per review. Done gives one line to paste back, listing
// only the changes kept as is; then the tab waits for the Stylist files on the app's default branch and opens them.
let RV=null; // {g, data, urls:{path:objectURL}, at, view, show, split, sel, decided:{id:screenId}, keep:{id:true}, reviewed:{screenId:true}}
const rvKey=()=>`stylist.review.v1:${RV.g.owner}/${RV.g.repo}:${RV.data.made||''}`;
function rvStore(){try{localStorage.setItem(rvKey(),JSON.stringify({at:RV.at,decided:RV.decided,keep:RV.keep,reviewed:RV.reviewed}))}catch(e){}}
const RV_CATS={colours:'Colours',corners:'Corners',shadows:'Shadows',type:'Type',sizes:'Sizes'};
const rvShots=()=>RV.data.screens||[];
const rvHere=s=>(RV.data.changes||[]).filter(c=>c.where&&c.where[s.id]&&c.where[s.id].length);

async function rvOpen(){if(!MV)return;document.body.classList.add('reviewing');$('review').hidden=false;
  $('rvApp').textContent=MV.g.repo;$('rvLoading').hidden=false;$('rvLoading').textContent='Reading the review…';$('rvBody').hidden=true;
  let data;try{data=await ghRead(MV.g,MV_DIR+'review.json')}catch(e){data=null}
  if(!data||!Array.isArray(data.screens)||!data.screens.length){$('rvLoading').textContent='The review couldn’t be read from '+MV_BRANCH+'. Ask your assistant to push it again.';return}
  RV={g:MV.g,data,urls:{},at:0,view:'now',show:true,split:50,sel:null,decided:{},keep:{},reviewed:{}};
  try{Object.assign(RV,JSON.parse(localStorage.getItem(rvKey())||'{}'))}catch(e){}
  RV.at=Math.min(RV.at||0,rvShots().length-1);
  // the app's fonts, so type samples are shown in the real font (the captures can't have them)
  for(const f of data.fonts||[])if(/^[\w ]+$/.test(f)&&!document.querySelector(`link[data-rvfont="${f}"]`)){const l=document.createElement('link');l.rel='stylesheet';l.dataset.rvfont=f;
    l.href=`https://fonts.googleapis.com/css2?family=${encodeURIComponent(f).replace(/%20/g,'+')}:wght@400;500;600&display=swap`;document.head.appendChild(l)}
  $('rvLoading').textContent='Reading the screens…';
  await Promise.all(rvShots().flatMap(s=>[s.before,s.after]).filter(Boolean).map(async p=>{
    try{const b=await ghRead(RV.g,MV_DIR+p,{as:'blob'});if(b)RV.urls[p]=URL.createObjectURL(b)}catch(e){}}));
  $('rvLoading').hidden=true;$('rvBody').hidden=false;rvGo(RV.at)}
function rvClose(){document.body.classList.remove('reviewing');if($('review'))$('review').hidden=true;$('rvDoneMod').hidden=true;
  if(RV)for(const u of Object.values(RV.urls))URL.revokeObjectURL(u);RV=null}
function rvGo(i){const s=rvShots()[i];if(!s)return;RV.at=i;const h=rvHere(s);if(!h.some(c=>c.id===RV.sel))RV.sel=h[0]?h[0].id:null;rvStore();rvRender()}

function rvRender(){const shots=rvShots(),s=shots[RV.at],here=rvHere(s),all=RV.data.changes||[];
  const decided=all.filter(c=>RV.decided[c.id]).length,seen=shots.filter(x=>RV.reviewed[x.id]).length;
  $('rvSegs').innerHTML=shots.map((x,i)=>`<span class="${RV.reviewed[x.id]?'on':''}${i===RV.at?' cur':''}" title="${escH(x.name)}"></span>`).join('');
  $('rvCount').textContent=`${seen} of ${shots.length} screens · ${decided} of ${all.length} changes decided`;
  $('rvDone').classList.toggle('pri',decided===all.length);
  $('rvName').textContent=s.name;$('rvPos').textContent=`${RV.at+1} of ${shots.length}`;
  $('rvPrev').disabled=RV.at===0;$('rvNext').disabled=RV.at===shots.length-1;
  // the capture: Now = as it is; Overlay = with the changes over it, right of the divider
  const ov=RV.view==='overlay'&&!!RV.urls[s.after];
  $('rvView').querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.v===RV.view)));
  $('rvView').querySelector('[data-v="overlay"]').disabled=!s.after;
  $('rvShot').style.aspectRatio=`${s.w} / ${s.h}`;$('rvShot').style.width=`min(100%, calc(62vh * ${s.w} / ${s.h}))`;
  $('rvBefore').src=RV.urls[s.before]||'';$('rvBefore').alt=s.name+', as it is';
  $('rvAfter').hidden=!ov;if(ov){$('rvAfter').src=RV.urls[s.after];$('rvAfter').alt=s.name+', with the changes';$('rvAfter').style.clipPath=`inset(0 0 0 ${RV.split}%)`}
  for(const id of ['rvDiv','rvTagL','rvTagR','rvSplitL'])$(id).hidden=!ov;
  $('rvDiv').style.left=RV.split+'%';$('rvSplit').value=RV.split;
  const sel=here.find(c=>c.id===RV.sel),boxes=RV.show&&sel?sel.where[s.id]:[];
  $('rvBoxes').innerHTML=boxes.map(b=>`<span style="left:${b[0]/s.w*100}%;top:${b[1]/s.h*100}%;width:${b[2]/s.w*100}%;height:${b[3]/s.h*100}%"></span>`).join('');
  $('rvShow').checked=RV.show;
  $('rvCap').textContent=(ov?'Today on the left, with the changes on the right: drag the divider to compare':'As the app looks today')
    +(RV.show&&sel?` · ${sel.label||sel.from+' → '+sel.to}: ${boxes.length} place${boxes.length===1?'':'s'} outlined`:'')+(RV.data.fontsApprox===false?'':' · Fonts in captures are approximate');
  $('rvStrip').innerHTML=shots.map((x,i)=>{const n=rvHere(x).length,rv=!!RV.reviewed[x.id];
    return `<button type="button" data-i="${i}" class="${i===RV.at?'cur':''}" aria-current="${i===RV.at}"><span class="th"><img src="${RV.urls[x.before]||''}" alt=""></span>`
      +`<span class="nm"><span class="dot${rv?' on':''}" aria-hidden="true">${rv?'✓':''}</span>${escH(x.name)}</span><small>${rv?'Reviewed · ':''}${n} change${n===1?'':'s'}${rv?'':' to review'}</small></button>`}).join('');
  // the panel: this screen's changes
  const prior=here.filter(c=>RV.decided[c.id]&&RV.decided[c.id]!==s.id).length;
  $('rvPanelT').textContent=here.length?`${here.length} change${here.length===1?'':'s'} on this screen${prior?` · ${prior} already decided`:''}`:'No changes on this screen';
  $('rvCards').innerHTML=here.map(c=>{const k=!!RV.keep[c.id],d=RV.decided[c.id],from=d&&d!==s.id?(shots.find(x=>x.id===d)||{}).name:'';
    const sw=c.swatch||{},smp=c.sample;
    return `<div class="rv-card${c.id===RV.sel?' sel':''}${from?' prior':''}" data-id="${escH(c.id)}" tabindex="0">`
      +`<div class="rv-ch"><span class="rv-sw" style="${sw.colour?`background:${escH(sw.colour)};`:''}${sw.radius?`border-radius:${escH(sw.radius)};`:''}${sw.shadow?`box-shadow:${escH(sw.shadow)};`:''}"></span>`
      +`<span><small>${escH(RV_CATS[c.category]||c.category||'')}</small><b>${escH(c.label||c.from+' → '+c.to)}</b><small>${escH([c.note,c.places!=null?c.places+' place'+(c.places===1?'':'s'):''].filter(Boolean).join(' · '))}</small></span></div>`
      +(smp?`<div class="rv-smp" style="font-family:'${escH((smp.font||'').replace(/'/g,''))}',sans-serif"><span style="font-size:${escH(smp.from||c.from)}">${escH(smp.text||'Sample text')}</span><i>→</i><span style="font-size:${escH(smp.to||c.to)}">${escH(smp.text||'Sample text')}</span></div>`:'')
      +`<div class="rv-dec"><div class="seg" role="group" aria-label="Decision"><button type="button" data-k="use" aria-pressed="${!k}">Use token</button><button type="button" data-k="keep" aria-pressed="${k}">Keep as is</button></div>`
      +`<small>${from?'Decided on '+escH(from):d?'Decided':'Proposed'}</small></div></div>`}).join('');
  const last=RV.at===shots.length-1;$('rvNextCh').textContent=last?'Finish the review':'Next change'}
// "Next change": this screen's changes are accepted as they stand, and the next screen opens (the last one: Done)
function rvConfirm(){const s=rvShots()[RV.at];for(const c of rvHere(s))if(!RV.decided[c.id])RV.decided[c.id]=s.id;RV.reviewed[s.id]=true;
  if(RV.at<rvShots().length-1)rvGo(RV.at+1);else{rvStore();rvRender();rvDone()}}

// ---- Done: the line to paste back, then wait for the Stylist files on the default branch ----
function rvLine(){const kept=(RV.data.changes||[]).filter(c=>RV.keep[c.id]);
  return `Apply the Stylist review on ${MV_BRANCH}${RV.data.made?` (made ${RV.data.made})`:''}. Keep as is: ${kept.length?kept.map(c=>`${c.id} (${c.from} → ${c.to})`).join(', '):'nothing'}.`}
function rvDone(){const all=RV.data.changes||[],kept=all.filter(c=>RV.keep[c.id]).length,open=all.filter(c=>!RV.decided[c.id]).length;
  const use=all.length-kept;$('rvDoneTxt').textContent=(kept?`${use} change${use===1?' uses':'s use'} Stylist’s tokens, ${kept} stay${kept===1?'s':''} as the app’s own value${kept===1?'':'s'}.`:`All ${use} change${use===1?'':'s'} use Stylist’s tokens.`)
    +(open?` ${open} you didn’t look at will use the token.`:'')+' Paste this back in the same Claude Code session:';
  $('rvLine').textContent=rvLine();$('rvDoneMod').hidden=false;MV.phase='apply';MV.prog=MV.prog||{};mvSave();rvRenderApply();mvPoll();$('rvCopy').focus()}
function rvRenderApply(){if(!MV||MV.phase!=='apply'||!$('rvDoneMod'))return;const p=MV.prog||{},at=MV_STEPS.indexOf(p.step);
  const rows=[['Waiting for the line','Stylist checks the repo every 15 s'],['Applying on '+MV_BRANCH,'Writes the Stylist files and connects the app’s CSS'],
    ['On your default branch','The Stylist files arrive and the review branch is deleted']];
  const cur=at>=5?2:at>=4?1:0;
  $('rvApply').innerHTML=rows.map((x,i)=>`<li class="${i<cur?'done':i===cur?'now':'todo'}"><span class="mv-dot" aria-hidden="true"></span><span><b>${escH(x[0])}</b><small>${escH(x[1])}</small></span></li>`).join('')
    +(p.note?`<li class="note">From your assistant: ${escH(p.note)}</li>`:'')+(MV.err?`<li class="note">${escH(MV.err)}</li>`:'')}
// the move is finished when the app's default branch has Stylist files: open them like any connected app
async function rvApplied(){const has=await ghRead(MV.g,'stylist.json',{ref:'HEAD',as:'text'});if(!has)return false;
  const g=MV.g;mvStop();MV=null;mvSave();rvClose();const out=await ghConnect(g);if(out==='opened')toast(`${g.repo} is on Stylist`);return true}

// ---- Wiring ----
$('rvPrev').onclick=()=>rvGo(RV.at-1);$('rvNext').onclick=()=>rvGo(RV.at+1);
$('rvShow').onchange=e=>{RV.show=e.target.checked;rvRender()};
$('rvView').onclick=e=>{const b=e.target.closest('button[data-v]');if(!b||b.disabled)return;RV.view=b.dataset.v;rvRender()};
$('rvSplit').oninput=e=>{RV.split=+e.target.value;rvRender()};
$('rvStrip').onclick=e=>{const b=e.target.closest('button[data-i]');if(b)rvGo(+b.dataset.i)};
$('rvCards').onclick=e=>{const card=e.target.closest('.rv-card');if(!card)return;const id=card.dataset.id,b=e.target.closest('button[data-k]');RV.sel=id;
  if(b){RV.keep[id]=b.dataset.k==='keep';if(!RV.decided[id])RV.decided[id]=rvShots()[RV.at].id}rvStore();rvRender()};
$('rvCards').onkeydown=e=>{if((e.key==='Enter'||e.key===' ')&&e.target.classList.contains('rv-card')){e.preventDefault();RV.sel=e.target.dataset.id;rvRender()}};
$('rvNextCh').onclick=rvConfirm;$('rvDone').onclick=rvDone;
$('rvBack').onclick=()=>{rvClose();MV.phase='wait';mvSave();renderStart();mvPoll()};
$('rvDoneBack').onclick=()=>{$('rvDoneMod').hidden=true;MV.phase='review';mvStop();mvSave()};
$('rvCopy').onclick=async()=>{try{await navigator.clipboard.writeText($('rvLine').textContent);$('rvCopy').textContent='Copied';setTimeout(()=>{$('rvCopy').textContent='Copy'},1600)}catch(e){toast('Select the line and copy it')}};
// carry on after a reload: waiting, reviewing or applying
if(MV&&!appLoaded()){if(MV.phase==='review')rvOpen();else if(MV.phase==='apply'){rvOpen().then(()=>{if(RV)rvDone()})}else mvPoll()}
renderStart();
