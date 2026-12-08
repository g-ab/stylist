// ---- matching a hand-edited value with Stylist's controls ----
function toOK(s){s=String(s).trim();let m=s.match(/^oklch\(\s*([\d.]+)(%?)\s+([\d.]+)\s+([\d.]+)/i);if(m){let L=+m[1];if(m[2])L/=100;return [L,+m[3],+m[4]]}
  let r,g,b;m=s.match(/^#([0-9a-f]{3,8})$/i);
  if(m){let h=m[1];if(h.length<6)h=[...h.slice(0,3)].map(c=>c+c).join('');r=parseInt(h.slice(0,2),16)/255;g=parseInt(h.slice(2,4),16)/255;b=parseInt(h.slice(4,6),16)/255}
  else{m=s.match(/^rgba?\(\s*([\d.]+)[\s,]+([\d.]+)[\s,]+([\d.]+)/i);if(!m)return null;r=m[1]/255;g=m[2]/255;b=m[3]/255}
  const lin=v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4;[r,g,b]=[r,g,b].map(lin);
  const l=Math.cbrt(.4122214708*r+.5363325363*g+.0514459929*b),mm=Math.cbrt(.2119034982*r+.6806995451*g+.1073969566*b),ss=Math.cbrt(.0883024619*r+.2817188376*g+.6299787005*b);
  const L=.2104542553*l+.793617785*mm-.0040720468*ss,A=1.9779984951*l-2.428592205*mm+.4505937099*ss,B=.0259040371*l+.7827717662*mm-.808675766*ss;
  return [L,Math.hypot(A,B),((Math.atan2(B,A)*180/Math.PI)+360)%360]}
// ---- an app's colours as Stylist's colour settings (the accent matcher above, and a move's step 6: migrate.py colours) ----
// A colour as the accent: nearly colourless (chroma under 0.05) is black, its Muted–Vivid from how light it is against the
// current neutrals (null when too light to carry white text); otherwise the nearest hue family, its Muted–Vivid from how
// colourful it is next to that family's 600.
function colourAsAccent(v){const o=toOK(v);if(!o)return null;
  if(o[1]<.05){const r=blackRange(false,grayScale(false));if(o[0]>r.floor+.005)return null;
    return {accent:'black',sat:Math.round(Math.max(10,Math.min(100,10+90*(r.floor-o[0])/Math.max(.001,r.floor-r.Lv))))}}
  const f=nearestFam(o[2]);return {accent:'hue',fam:f,sat:Math.round(Math.max(10,Math.min(100,o[1]/TW[f][6][1]*100)))}}
// The neutrals' direction from an app's greys: tinted towards blue → Cool (0), none → Grey (50), towards yellow-orange → Warm (100)
// each grey's tint is read against the tint Stylist's own grey of that lightness carries (GCF: darker steps carry more)
function greysAsWarm(gs){let a=0,b=0,n=0;for(const [L,C,h,w] of gs){if(C<.003||L<.15||L>.99)continue;const i=GL.reduce((bi,x,j)=>Math.abs(x-L)<Math.abs(GL[bi]-L)?j:bi,0),c=C/GCF[i];
    a+=w*c*Math.cos(h*Math.PI/180);b+=w*c*Math.sin(h*Math.PI/180);n+=w}
  if(!n)return 50;const C=Math.hypot(a,b)/n,h=((Math.atan2(b,a)*180/Math.PI)+360)%360,toward=Math.cos((h-75)*Math.PI/180); // +1 warm axis, -1 cool axis
  return Math.round(Math.max(0,Math.min(100,50+50*Math.max(-1,Math.min(1,toward*C/.022)))))}
// A move's colour settings from migrate.py's values.json: the accent is the colour filled controls and links use most
// (black when they're dark and colourless); support is a second family used at least a quarter as much (else from the
// neutrals); the neutrals' direction comes from every grey. Containers start white (tint 0).
function suggestColours(values){const o0=S;try{S={...S,warm:greysAsWarmOf(values),accent:'black'};return suggestColoursIn(values)}finally{S=o0}}
const greysAsWarmOf=values=>{const g=[];for(const e of Object.values(values.elements||{}).flat())for(const [k,x] of Object.entries(e.v||{})){if(!['color','background','border'].includes(k))continue;const o=toOK(x);if(o&&o[1]<.05)g.push([o[0],o[1],o[2],1])}return greysAsWarm(g)};
function suggestColoursIn(values){const els=Object.values(values.elements||{}).flat(),greys=[],fams={},why=[];let black=0,blackL=[];
  const add=(f,w,v)=>{(fams[f]=fams[f]||{w:0,vs:{}}).w+=w;fams[f].vs[v]=(fams[f].vs[v]||0)+w};
  for(const e of els){const v=e.v||{},area=e.box?Math.max(1,e.box[2]*e.box[3]/1e4):1;
    for(const [k,x] of Object.entries(v)){if(!['color','background','border'].includes(k))continue;const o=toOK(x);if(!o)continue;
      if(o[1]<.05){greys.push([o[0],o[1],o[2],k==='background'?Math.min(area,50):1]);if(k==='background'&&v.height&&o[0]<.6){black+=3;blackL.push(x)}continue}
      const f=nearestFam(o[2]),w=k==='background'?(v.height?3:1):k==='color'?1:.5;add(f,w,x)}}
  const top=Object.entries(fams).sort((a,b)=>b[1].w-a[1].w),pick=([f,o])=>Object.entries(o.vs).sort((a,b)=>b[1]-a[1])[0][0];
  const set={warm:greysAsWarm(greys),tint:0};why.push(`neutrals: ${set.warm} (0 cool, 50 grey, 100 warm), from ${greys.length} greys`);
  if(top.length&&top[0][1].w>=black){Object.assign(set,colourAsAccent(pick(top[0])));why.push(`accent: ${set.fam} ${set.sat}% (${pick(top[0])}, weight ${top[0][1].w})`)}
  else if(black){const mode=blackL.sort((a,b)=>blackL.filter(x=>x===b).length-blackL.filter(x=>x===a).length)[0];Object.assign(set,{accent:'black',sat:100},colourAsAccent(mode)||{});why.push(`accent: black ${set.sat}% (dark filled controls, ${mode})`)}
  else{set.accent='black';set.sat=100;why.push('accent: black (no clear accent colour found)')}
  const sec=top.find(([f,o])=>f!==set.fam&&o.w>=(set.accent==='hue'?top[0][1].w:black)/4);
  if(sec){set.support='harmony';set.sup='custom';set.supFam=sec[0];why.push(`support: ${sec[0]} (a second brand colour, weight ${sec[1].w})`)}
  else{set.support='neutrals';why.push('support: from neutrals (no second brand colour)')}
  why.push('containers: white (0); set "containers" (0–100) if the app’s cards are tinted');return {settings:settingsToFile(set),why}}
const fname=v=>{const m=String(v).match(/^\s*["']?([^"',]+)["']?/);return m?m[1].trim():null};
const near=(obj,f,x)=>Object.entries(obj).reduce((a,[k,o])=>Math.abs(f(o)-x)<Math.abs(f(obj[a])-x)?k:a,Object.keys(obj)[0]);
const ABSORB={
  accent:v=>{const a=colourAsAccent(v);if(!a)return null;Object.assign(S,a);return a.accent==='black'?`accent set to black, ${a.sat}%`:`accent set to ${a.fam}, ${a.sat}%`},
  support:v=>{const o=toOK(v);if(!o||o[1]<.02)return null;const f=nearestFam(o[2],S.fam);S.support='harmony';S.sup='custom';S.supFam=f;return `support set to ${f}`},
  'font-ui':v=>{const n=fname(v);if(!n)return null;S.ui=n;return `interface font set to ${n}`},
  'font-mono':v=>{const n=fname(v);if(!n)return null;S.mono=n;return `mono font set to ${n}`},
  spacing:v=>setU(v),'space-1':v=>setU(v),
  'icon-stroke':v=>{const x=parseFloat(v);if(!isFinite(x))return null;S.icons={...iconOf(),stroke:Math.max(1,Math.min(3,Math.round(x*4)/4))};return `icon stroke set to ${S.icons.stroke}`},
  ...Object.fromEntries(HK.map(k=>['control-'+k,v=>{const x=parseFloat(v);if(!isFinite(x))return null;S.h={...hOf(),[k]:Math.max(H_MIN,Math.min(H_MAX,Math.round(x/unitOf())))};return `${k} height set to ${S.h[k]*unitOf()}px`}])),
  'text-base':v=>{const k=near(DENS,o=>o.fs,parseFloat(v));S.dens=k;return `density set to ${DENS[k].name}`}};
const setU=v=>{const x=parseFloat(v)*(/rem/.test(v)?16:1);if(!isFinite(x))return null;S.unit=qUnit(x);return `spacing unit set to ${rem(S.unit)} (${pxs(S.unit)})`};
const setR=lg=>{S.radius=Math.max(0,Math.min(32,+lg.toFixed(1)));return `corners set to ${cornerName()}`};
for(const k in RSTEP)ABSORB['radius-'+k]=v=>{const x=parseFloat(v);return isFinite(x)?setR(x/RSTEP[k]):null};
const setT=k=>v=>{const x=parseFloat(v)*(/px/.test(v)?1/16:1);if(!isFinite(x))return null;S.track={base:qT(x-TRACK_DEFAULT[k])};return `tracking set to ${S.track.base}em`};
ABSORB.tracking=setT('base');for(const k of TK)ABSORB['tracking-'+k]=setT(k);
ABSORB['radius-round']=v=>{S.pill=parseFloat(v)>100;return `pill controls ${S.pill?'on':'off'}`};
ABSORB['radius-factor']=v=>{const x=parseFloat(v);return isFinite(x)?setR(x*8):null};
const absorbName=(tg,v)=>{const n=inName(tg,v);return n&&ABSORB[n]?n:null};
function logChange(r,action,note){APP.changelog.unshift({date:new Date().toISOString().slice(0,10),token:'--'+r.v,mode:r.mode,from:r.from??null,to:r.to??null,action,...(note?{note}:{}),...(r.why?{reason:r.why}:{})})}
function resolveReview(id,act){const r=APP.review.find(x=>x.id===id);if(!r)return;const tg=APP.target;let note='';
  const inp=document.querySelector(`[data-why="${id}"]`);r.why=inp&&inp.value.trim()||'';
  if(act==='pin'){APP.pins[r.mode][pinKey(tg,r.v)]=r.to;note='kept as a pinned value'}
  else if(act==='match'){const n=absorbName(tg,r.v),res=n&&ABSORB[n](r.to);if(!res){toast('Stylist’s controls can’t make that value. Pin it instead');return}
    note=res+' (closest match; pin it if it must be exact)'}
  else if(act==='move'){const twin=APP.review.find(x=>x!==r&&x.v===r.v&&x.kind==='added');
    APP.tokens[r.v]={light:r.mode==='light'?r.to:(twin?twin.to:r.to),dark:r.mode==='dark'?r.to:(twin?twin.to:r.to)};
    if(twin){logChange(twin,'moved to app tokens');APP.review=APP.review.filter(x=>x!==twin)}note='now an app token'}
  else if(act==='revert')note=r.kind==='added'?'discarded: Stylist doesn’t write it':'Stylist’s value comes back on the next export';
  else if(act==='restore')note='Stylist writes it again on the next export';
  logChange(r,act==='move'?'moved to app tokens':act==='match'?'matched':act==='pin'?'pinned':act==='restore'?'restored':'reverted',note);
  APP.review=APP.review.filter(x=>x!==r);saveApp();apply()}
// ---- usage ----
const KNAME={btn:'Button',field:'Field',input:'Input',sel:'Select',opt:'Option',check:'Checkbox',radio:'Radio',switch:'Switch',range:'Slider',tabs:'Tabs',seg:'Segmented',menu:'Menu',tip:'Tooltip',toast:'Toast',card:'Card',badge:'Badge',table:'Table',panel:'Panel',link:'Link',or:'Divider',list:'List',li:'List',lt:'List',th:'Thumbnail',mut:'Text',av:'Avatar',stats:'Stats',bars:'Chart',leg:'Chart',set:'Setting',val:'Setting',tl:'Timeline',empty:'Empty state',canvas:'Canvas',tag:'Tag',glz:'Swatch'};
let CU=null;
function coreUsage(){if(CU)return CU;CU={};for(const ss of document.styleSheets){let rules;try{rules=ss.cssRules}catch(e){continue}
  // only named components count: layout helpers of the gallery (k-hrow, k-hlab…) are skipped, and in ".k-hrow .k-btn" the Button is the one styled
  for(const r of rules){if(!r.selectorText)continue;
    const nms=new Set(r.selectorText.split(',').map(s=>[...s.matchAll(/\.k-([a-z]+)/g)].map(m=>m[1]).filter(k=>KNAME[k]).pop()).filter(Boolean).map(k=>KNAME[k]));if(!nms.size)continue;
    for(const v of r.style.cssText.matchAll(/var\(--([\w-]+)/g)){const t=PREVIEW_BACK[v[1]]||v[1];for(const nm of nms)(CU[t]||(CU[t]=new Set)).add(nm)}}}return CU}
// what reads a token: Stylist's components, the loaded app's components (directly or through an app token pointing at it), and app tokens pointing at it
function usedBy(n){const core=[...(coreUsage()[n]||[])],app=new Set,T=APP.tokens;
  for(const c of APP.components||[]){const u=compUses(c,APP.target);if(u.includes(n))app.add(c.name);for(const k of u)if(T[k]&&T[k].ref===n)app.add(`${c.name} (via --${k})`)}
  for(const k in T)if(T[k].ref===n)app.add('--'+k);
  return {core:core.sort(),app:[...app]}}
// height tokens (any library's) or Tailwind h-N classes = follows; raw px heights = fixed
function heightStatus(c){const css=c.css||'',html=c.html||'';
  if(/height\s*:\s*[^;}]*var\(--(control|ctl|bar|base-button-height|text-field-height|select-trigger-height|space-[5-8])/.test(css)||/class="[^"]*\bh-\d+\b/.test(html))return {f:1};
  const m=css.match(/(?:^|[;{\s])(?:min-)?height\s*:\s*(\d+(?:\.\d+)?px)/);const px=m?parseFloat(m[1]):0;return px>=16&&px<=64?{f:0,v:m[1]}:null} // only heights in the control range: panels and canvases are not controls
function compUses(c,tg){const s=new Set(c.tokens||[]);for(const v of (c.html+' '+c.css).matchAll(/var\(--([\w-]+)/g))s.add(inName(tg,v[1])||v[1]);return [...s]}
