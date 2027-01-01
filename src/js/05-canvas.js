// ---- the canvas: Theme and Brand are laid out on a ground you move through, like a design file. Nothing is edited on it. ----
// Space and drag (or the middle button, or the empty ground) moves it; two fingers or the wheel scroll it; pinch, or ⌘ with
// the wheel, zooms at the pointer. Each of the two keeps its own place.
const CV={x:0,y:0,k:1,at:'theme',kept:{},kb:false,key:false,drag:null,t:0,a:0},CV_MIN=.1,CV_MAX=4;
const cvMain=()=>document.querySelector('main'),cvPanes=()=>[...$('world').children].filter(p=>p.classList.contains('view-pane')&&!p.hidden);
function cvPaint(){const w=$('world');w.style.transform=`translate(${CV.x}px,${CV.y}px) scale(${CV.k})`;w.style.setProperty('--z',Math.min(1,CV.k));$('zoomPct').textContent=Math.round(CV.k*100)+'%';
  w.classList.add('moving');clearTimeout(CV.t);CV.t=setTimeout(()=>{w.classList.remove('moving');cvSeen()},140)}
// parts that came into view draw what they missed (waits() in 05-views-and-tokens.js)
function cvSeen(){for(const id of [...vStale])if(!waits(id))V_DRAW[id]()}
// never lose the page: a strip of it always stays on screen
function cvMove(x,y){const m=cvMain().getBoundingClientRect(),w=$('world'),W=w.offsetWidth*CV.k,H=w.offsetHeight*CV.k,s=120;
  CV.x=Math.min(m.width-s,Math.max(s-W,x));CV.y=Math.min(m.height-s,Math.max(s-H,y));cvPaint()}
function cvZoom(k,px,py){const m=cvMain().getBoundingClientRect();if(px==null){const r=cvRoom();px=r.x+r.w/2;py=r.y+r.h/2}else{px-=m.left;py-=m.top}
  k=Math.max(CV_MIN,Math.min(CV_MAX,k));const f=k/CV.k;CV.k=k;cvMove(px-(px-CV.x)*f,py-(py-CV.y)*f)}
// the part of the canvas no floating panel covers
function cvRoom(){const m=cvMain().getBoundingClientRect(),a=document.querySelector('aside').getBoundingClientRect(),l=document.body.classList.contains('nopanel')?0:a.right-m.left,t=document.querySelector('.topbar .tb-r').getBoundingClientRect().bottom-m.top,g=24;
  return {x:l+g,y:t+g,w:Math.max(200,m.width-l-2*g),h:Math.max(200,m.height-t-2*g)}}
function cvGlide(x,y,k){cancelAnimationFrame(CV.a);const s={x:CV.x,y:CV.y,k:CV.k},t0=performance.now(),d=matchMedia('(prefers-reduced-motion:reduce)').matches?0:260;
  const step=t=>{const p=d?Math.min(1,(t-t0)/d):1,e=1-(1-p)**3;CV.x=s.x+(x-s.x)*e;CV.y=s.y+(y-s.y)*e;CV.k=s.k+(k-s.k)*e;cvPaint();if(p<1)CV.a=requestAnimationFrame(step)};d?CV.a=requestAnimationFrame(step):step(t0)}
// a part at the top of the free room, at 100% (smaller only when it doesn't fit across)
function cvGo(id,glide){const p=$(id),r=cvRoom(),k=Math.max(.5,Math.min(1,r.w/p.offsetWidth)),x=r.x-p.offsetLeft*k,y=r.y-p.offsetTop*k;
  if(glide)cvGlide(x,y,k);else{cancelAnimationFrame(CV.a);CV.k=k;CV.x=x;CV.y=y;cvPaint()}}
function cvFit(){const r=cvRoom(),w=$('world'),k=Math.max(CV_MIN,Math.min(1,r.w/w.offsetWidth,r.h/w.offsetHeight));cvGlide(r.x+(r.w-w.offsetWidth*k)/2,r.y,k)}
// Theme and Brand each come back where you left them; pressing the one you're in goes to its start
function cvSwitch(at,glide){const same=CV.at===at,k=CV.kept[at];if(!same)CV.kept[CV.at]={x:CV.x,y:CV.y,k:CV.k};CV.at=at;
  if(!same&&k){cancelAnimationFrame(CV.a);Object.assign(CV,k);cvPaint()}else cvGo(at==='brand'?'vBrand':'vComp',same&&CV.ready&&glide);CV.ready=true}
{const m=cvMain(),body=document.body,typing=e=>{const t=e.composedPath()[0];return t&&t.closest&&t.closest('textarea,[contenteditable],input:not([type=number],[type=range],[type=checkbox],[type=radio],[type=color],[type=file])')};
  const off=()=>body.classList.contains('noapp')||body.classList.contains('reviewing')||!!document.querySelector('.xmod:not([hidden])');
  const grab=()=>{body.classList.toggle('cv-pan',CV.key);body.classList.toggle('cv-drag',!!CV.drag)};
  m.addEventListener('wheel',e=>{if(off())return;e.preventDefault();cancelAnimationFrame(CV.a);const u=e.deltaMode===1?16:e.deltaMode===2?400:1;let dx=e.deltaX*u,dy=e.deltaY*u;
    if(e.ctrlKey||e.metaKey){cvZoom(CV.k*Math.exp(-Math.max(-60,Math.min(60,dy))*(e.ctrlKey?.01:.005)),e.clientX,e.clientY);return}
    if(e.shiftKey&&!dx){dx=dy;dy=0}cvMove(CV.x-dx,CV.y-dy)},{passive:false});
  // Safari's pinch
  let g0=1;m.addEventListener('gesturestart',e=>{e.preventDefault();g0=CV.k});m.addEventListener('gesturechange',e=>{e.preventDefault();cvZoom(g0*e.scale,e.clientX,e.clientY)});
  const live='button,a,input,select,textarea,label,summary,[role=button],[data-copy],[data-name],[data-ci],.m-list,.k-menu';
  m.addEventListener('pointerdown',e=>{if(off())return;const mid=e.button===1,ground=e.button===0&&!e.target.closest(live);if(!(mid||ground||(CV.key&&e.button===0)))return;if(mid||CV.key)e.preventDefault();
    cancelAnimationFrame(CV.a);CV.drag={id:e.pointerId,x:e.clientX-CV.x,y:e.clientY-CV.y};m.setPointerCapture(e.pointerId);grab()});
  m.addEventListener('pointermove',e=>{if(CV.drag&&CV.drag.id===e.pointerId)cvMove(e.clientX-CV.drag.x,e.clientY-CV.drag.y)});
  for(const t of ['pointerup','pointercancel'])m.addEventListener(t,()=>{CV.drag=null;grab()});
  // tabbing to something out of sight makes the browser scroll: turned into a move, so it comes into view
  m.addEventListener('scroll',()=>{if(m.scrollLeft||m.scrollTop){const x=m.scrollLeft,y=m.scrollTop;m.scrollLeft=m.scrollTop=0;cvMove(CV.x-x,CV.y-y)}});
  addEventListener('pointerdown',()=>CV.kb=false,true);
  addEventListener('keydown',e=>{if(e.key==='Tab')CV.kb=true;if(off())return;const cmd=e.metaKey||e.ctrlKey;
    if(e.code==='Space'&&!cmd&&!typing(e)&&!(CV.kb&&document.activeElement!==document.body)){e.preventDefault();if(!CV.key){CV.key=true;grab()}return}  // reached with Tab: Space presses it
    if(cmd&&(e.key==='='||e.key==='+')){e.preventDefault();cvZoom(CV.k*1.25)}else if(cmd&&e.key==='-'){e.preventDefault();cvZoom(CV.k/1.25)}
    else if(cmd&&e.key==='0'){e.preventDefault();cvZoom(1)}else if(cmd&&e.key==='\\'){e.preventDefault();$('panelBtn').click()}
    else if(e.shiftKey&&e.code==='Digit1'&&!cmd&&!typing(e)){e.preventDefault();cvFit()}},true);
  addEventListener('keyup',e=>{if(e.code==='Space'&&CV.key){e.preventDefault();CV.key=false;grab()}},true);
  addEventListener('blur',()=>{CV.key=false;CV.drag=null;grab()});
  $('panelBtn').onclick=()=>{const h=body.classList.toggle('nopanel');$('panelBtn').setAttribute('aria-pressed',String(!h));$('panelBtn').title=$('panelBtn').ariaLabel=(h?'Show':'Hide')+' the panel (⌘\\)'};
  const zl=$('zoomList'),zb=$('zoomBtn'),close=()=>{zl.hidden=true;zb.setAttribute('aria-expanded','false')};
  zb.onclick=()=>{const o=zl.hidden;amClose();appClose();zl.hidden=!o;zb.setAttribute('aria-expanded',String(o));zl.querySelectorAll('[data-go],hr').forEach(x=>x.hidden=CV.at==='brand')};
  zl.onclick=e=>{const b=e.target.closest('button');if(!b)return;close();const z=b.dataset.z;if(b.dataset.go)cvGo(b.dataset.go,true);else if(z==='in')cvZoom(CV.k*1.25);else if(z==='out')cvZoom(CV.k/1.25);else if(z==='100')cvZoom(1);else cvFit()};
  document.addEventListener('mousedown',e=>{if(!e.target.closest('.zoomdd'))close()});document.addEventListener('keydown',e=>{if(e.key==='Escape')close()})}
