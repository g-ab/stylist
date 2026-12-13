// ---- Review mode: the user goes through the assistant's proposal screen by screen (agreed in the canvas, 30 Nov) ----
// review.json lists the captured screens (each as it is and with the changes) and the changes, each with its places
// in pixels of the capture. The review is awareness only (6 Dec 2026): it shows where Stylist's steps differ from the app,
// with nothing to choose per change; every change uses the token. Which screens were seen is kept in this browser per
// review. Done gives one line to paste back; then review mode closes and the Move onto Stylist screen follows the
// assistant (18-move.js).
let RV=null; // {g, data, urls:{path:objectURL}, at, view, show, split, sel, reviewed:{screenId:true}}
const rvKey=()=>`stylist.review.v1:${RV.g.owner}/${RV.g.repo}:${RV.data.made||''}`;
function rvStore(){try{localStorage.setItem(rvKey(),JSON.stringify({at:RV.at,reviewed:RV.reviewed}))}catch(e){}}
const RV_CATS={colours:'Colours',corners:'Corners',shadows:'Shadows',type:'Type',sizes:'Sizes'};
const rvShots=()=>RV.data.screens||[];
const rvHere=s=>(RV.data.changes||[]).filter(c=>c.where&&c.where[s.id]&&c.where[s.id].length);

async function rvOpen(){if(!MV)return;document.body.classList.add('reviewing');$('review').hidden=false;
  $('rvApp').textContent=MV.g.repo;$('rvLoading').hidden=false;$('rvLoading').textContent='Reading the review…';$('rvBody').hidden=true;
  let data;try{data=await ghRead(MV.g,MV_DIR+'review.json')}catch(e){data=null}
  if(!data||!Array.isArray(data.screens)||!data.screens.length){$('rvLoading').textContent='The review couldn’t be read from '+MV_BRANCH+'. Ask your assistant to push it again.';return}
  RV={g:MV.g,data,urls:{},at:0,view:'now',show:true,split:50,sel:null,reviewed:{}};
  try{Object.assign(RV,JSON.parse(localStorage.getItem(rvKey())||'{}'))}catch(e){}
  RV.at=Math.min(RV.at||0,rvShots().length-1);
  // the app's fonts, so type samples are shown in the real font (the captures can't have them)
  for(const f of data.fonts||[])if(/^[\w ]+$/.test(f)&&!document.querySelector(`link[data-rvfont="${f}"]`)){const l=document.createElement('link');l.rel='stylesheet';l.dataset.rvfont=f;
    l.href=`https://fonts.googleapis.com/css2?family=${encodeURIComponent(f).replace(/%20/g,'+')}:wght@400;500;600&display=swap`;document.head.appendChild(l)}
  $('rvLoading').textContent='Reading the screens…';
  await Promise.all(rvShots().flatMap(s=>[s.before,s.after]).filter(Boolean).map(async p=>{
    try{const b=await ghRead(RV.g,MV_DIR+p,{as:'blob'});if(b)RV.urls[p]=URL.createObjectURL(b)}catch(e){}}));
  $('rvLoading').hidden=true;$('rvBody').hidden=false;rvGo(RV.at)}
function rvClose(){document.body.classList.remove('reviewing');if($('review'))$('review').hidden=true;
  if(RV)for(const u of Object.values(RV.urls))URL.revokeObjectURL(u);RV=null}
function rvGo(i){const s=rvShots()[i];if(!s)return;RV.at=i;const h=rvHere(s);if(!h.some(c=>c.id===RV.sel))RV.sel=h[0]?h[0].id:null;rvStore();rvRender()}

function rvRender(){const shots=rvShots(),s=shots[RV.at],here=rvHere(s),all=RV.data.changes||[];
  const seen=shots.filter(x=>RV.reviewed[x.id]).length;
  // one segment per screen: it opens that screen, like its card in the strip
  $('rvSegs').innerHTML=shots.map((x,i)=>`<button type="button" data-i="${i}" class="${RV.reviewed[x.id]?'on':''}${i===RV.at?' cur':''}" title="${escH(x.name)}" aria-label="${escH(x.name)}${RV.reviewed[x.id]?', seen':''}" aria-current="${i===RV.at}"></button>`).join('');
  $('rvCount').textContent=`${seen} of ${shots.length} screens seen · ${all.length} change${all.length===1?'':'s'} to Stylist’s tokens`;
  $('rvDone').classList.toggle('pri',seen===shots.length);
  $('rvName').textContent=s.name;
  $('rvPrev').disabled=RV.at===0;$('rvNext').disabled=RV.at===shots.length-1;
  // the capture: Now = as it is; Overlay = with the changes over it, right of the divider
  const ov=RV.view==='overlay'&&!!RV.urls[s.after];
  $('rvView').querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.v===RV.view)));
  $('rvView').querySelector('[data-v="overlay"]').disabled=!s.after;
  $('rvShot').style.aspectRatio=`${s.w} / ${s.h}`;// as tall as the window allows once the bar, tools, caption, slider row, strip and progress are counted (~448px)
  $('rvShot').style.width=`min(100%, calc(max(240px, 100vh - 448px) * ${s.w} / ${s.h}))`;
  $('rvBefore').src=RV.urls[s.before]||'';$('rvBefore').alt=s.name+', as it is';
  $('rvAfter').hidden=!ov;if(ov){$('rvAfter').src=RV.urls[s.after];$('rvAfter').alt=s.name+', with the changes';$('rvAfter').style.clipPath=`inset(0 0 0 ${RV.split}%)`}
  for(const id of ['rvDiv','rvTagL','rvTagR'])$(id).hidden=!ov;
  // the divider's slider keeps its row in Now too (hidden, not removed), so switching views never resizes the capture
  $('rvSplitL').classList.toggle('off',!ov);$('rvSplit').disabled=!ov;
  $('rvDiv').style.left=RV.split+'%';$('rvSplit').value=RV.split;
  const sel=here.find(c=>c.id===RV.sel),boxes=RV.show&&sel?sel.where[s.id]:[];
  $('rvBoxes').innerHTML=boxes.map(b=>`<span style="left:${b[0]/s.w*100}%;top:${b[1]/s.h*100}%;width:${b[2]/s.w*100}%;height:${b[3]/s.h*100}%"></span>`).join('');
  $('rvShow').checked=RV.show;
  $('rvCap').title=$('rvCap').textContent=(ov?'Today on the left, with the changes on the right: drag the divider to compare':'As the app looks today')
    +(RV.show&&sel?` · ${sel.label||sel.from+' → '+sel.to}: ${boxes.length} place${boxes.length===1?'':'s'} outlined`:'')+(RV.data.fontsApprox===false?'':' · Fonts in captures are approximate');
  $('rvStrip').innerHTML=shots.map((x,i)=>{const n=rvHere(x).length,rv=!!RV.reviewed[x.id];
    return `<button type="button" data-i="${i}" class="${i===RV.at?'cur':''}" aria-current="${i===RV.at}"><span class="th"><img src="${RV.urls[x.before]||''}" alt=""></span>`
      +`<span class="nm"><span class="dot${rv?' on':''}" aria-hidden="true">${rv?'✓':''}</span>${escH(x.name)}</span><small>${rv?'Reviewed · ':''}${n} change${n===1?'':'s'}${rv?'':' to review'}</small></button>`}).join('');
  // the panel: this screen's changes
  $('rvPanelT').textContent=here.length?`${here.length} change${here.length===1?'':'s'} on this screen`:'No changes on this screen';
  $('rvCards').innerHTML=here.map(c=>{const sw=c.swatch||{},smp=c.sample;
    return `<div class="rv-card${c.id===RV.sel?' sel':''}" data-id="${escH(c.id)}" tabindex="0">`
      +`<div class="rv-ch"><span class="rv-sw" style="${sw.colour?`background:${escH(sw.colour)};`:''}${sw.radius?`border-radius:${escH(sw.radius)};`:''}${sw.shadow?`box-shadow:${escH(sw.shadow)};`:''}"></span>`
      +`<span><small>${escH(RV_CATS[c.category]||c.category||'')}</small><b>${escH(c.label||c.from+' → '+c.to)}</b><small>${escH([c.note,c.places!=null?c.places+' place'+(c.places===1?'':'s'):''].filter(Boolean).join(' · '))}</small></span></div>`
      +(smp?`<div class="rv-smp" style="font-family:'${escH((smp.font||'').replace(/'/g,''))}',sans-serif"><span style="font-size:${escH(smp.from||c.from)}">${escH(smp.text||'Sample text')}</span><i>→</i><span style="font-size:${escH(smp.to||c.to)}">${escH(smp.text||'Sample text')}</span></div>`:'')
      +`</div>`}).join('');
  const last=RV.at===shots.length-1;$('rvNextCh').textContent=last?'Finish review':'Next screen'}
// "Next screen": this screen is marked seen, and the next one opens (the last one: Done)
function rvConfirm(){const s=rvShots()[RV.at];RV.reviewed[s.id]=true;
  if(RV.at<rvShots().length-1)rvGo(RV.at+1);else{rvStore();rvRender();rvDone()}}

// ---- Done: the line to paste back; the Move onto Stylist screen then follows the assistant to the end ----
function rvLine(){return `Apply the Stylist review on ${MV_BRANCH}${RV.data.made?` (made ${RV.data.made})`:''}.`}
function rvDone(){const n=(RV.data.changes||[]).length;
  MV.sum0=`All ${n} change${n===1?'':'s'} use Stylist’s tokens`;
  MV.sum='Every change uses Stylist’s tokens: you can still adjust anything in the editor once it opens.';
  MV.line=rvLine();MV.phase='apply';MV.changedAt=Date.now();MV.err='';mvSave();rvClose();renderStart();mvPoll();$('mvCopy').focus()}

// ---- Wiring ----
$('rvPrev').onclick=()=>rvGo(RV.at-1);$('rvNext').onclick=()=>rvGo(RV.at+1);
$('rvShow').onchange=e=>{RV.show=e.target.checked;rvRender()};
$('rvView').onclick=e=>{const b=e.target.closest('button[data-v]');if(!b||b.disabled)return;RV.view=b.dataset.v;rvRender()};
$('rvSplit').oninput=e=>{RV.split=+e.target.value;rvRender()};
$('rvStrip').onclick=$('rvSegs').onclick=e=>{const b=e.target.closest('button[data-i]');if(b)rvGo(+b.dataset.i)};
$('rvCards').onclick=e=>{const card=e.target.closest('.rv-card');if(!card)return;RV.sel=card.dataset.id;rvStore();rvRender()};
$('rvCards').onkeydown=e=>{if((e.key==='Enter'||e.key===' ')&&e.target.classList.contains('rv-card')){e.preventDefault();RV.sel=e.target.dataset.id;rvRender()}};
$('rvNextCh').onclick=rvConfirm;$('rvDone').onclick=rvDone;
$('rvBack').onclick=()=>{rvClose();MV.phase='wait';mvSave();renderStart();mvPoll()};
// carry on after a reload: the review reopens; the waits (before and after the review) pick up from what was last read
if(MV&&!appLoaded()){if(MV.phase==='review')rvOpen();else mvPoll()}
renderStart();
