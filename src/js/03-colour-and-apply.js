// ---- colour: three 12-step scales (accent, support, gray), Radix-style; every role is a step ----
const SUP={analogous:{name:'Analogous',off:40},complementary:{name:'Complement',off:180},split:{name:'Split',off:210},triadic:{name:'Triadic',off:120},custom:{name:'Custom'}};
const STEP_JOB=['App background','Subtle background','Element','Hovered element','Pressed / selected','Subtle border','Border','Strong border / focus','Solid','Hovered solid','Low-contrast text','High-contrast text'];
const GL=[.993,.962,.938,.918,.898,.875,.84,.76,.63,.58,.505,.27], GD=[.175,.205,.24,.27,.30,.335,.39,.47,.60,.65,.735,.935];
const GCF=[.5,.7,.8,.9,1,1,1.1,1.2,1.3,1.3,1.4,1.6];
const AL=[.99,.975,.955,.93,.90,.865,.81,.73,0,0,0,.30], AD=[.18,.21,.25,.29,.33,.38,.44,.52,0,0,0,.93];
const ACL=[.06,.13,.24,.34,.44,.52,.6,.75,1,1,.85,.45], ACD=[.15,.2,.35,.45,.55,.62,.7,.85,1,1,.85,.3];
function grayScale(D){
  const w=S.warm,k=isBlack()?0:S.sat/100,nh=w<50?250:75,nc=Math.abs(w-50)/50*.022,tint=.006*k;
  const a=nc*Math.cos(nh*Math.PI/180)+tint*Math.cos(accHue()*Math.PI/180),b=nc*Math.sin(nh*Math.PI/180)+tint*Math.sin(accHue()*Math.PI/180);
  const C=Math.hypot(a,b),h=((Math.atan2(b,a)*180/Math.PI)+360)%360;
  const L=(D?GD:GL).slice(),y=i=>Y(L[i],C*GCF[i],h);
  // step 11 (muted text) must read on steps 1 and 2
  for(let i=0;i<40&&(cr(y(10),y(0))<4.6||cr(y(10),y(1))<4.6);i++)L[10]+=D?.01:-.01;
  return {L,C,h,css:L.map((l,i)=>ok(l,C*GCF[i],Math.round(h))),Y:L.map((l,i)=>y(i))};
}
const focusCol=(c,str)=>str>=100?c.accent:`color-mix(in oklab, ${c.accent} ${str}%, transparent)`; // c.accent = the main-action button's shade
// shadcn's components draw the ring at half of --ring (ring-ring/50), so --ring is twice the strength set here
const shadRing=c=>focusCol(c,focusOf().str*2);
// core tokens only: app tokens are stripped (they live in the app layer)
function derive(m){
  const c=deriveRaw(m);for(const k of RESERVED)delete c[k];
  const D=m==='dark',g=grayScale(D);
  if(S.tint!==50)c.surface=surface(D,g);   // 50 = today's surface; 0 = pure white (gray-2 in dark); 100 = twice today's tint
  if(D&&!(S.tint??0))c.surface=c['gray-2'];   // 3.0: dark cards at the default tint keep the neutrals' warmth
  Object.assign(c,alphaSteps(c),uiTokens(c));Object.assign(c,compTokens(c,D,g));
  // 3.0: --accent and --destructive are the solid button shades (Tailwind 700 → 800, white label) in both modes
  for(const [r,n] of [['main-action','accent'],['destructive','destructive']])if(r!=='main-action'||!isBlack())Object.assign(c,{[n]:c[`button-area-${r}-enabled`],[n+'-hover']:c[`button-area-${r}-hovered`],['on-'+n]:c[`button-copy-${r}-enabled`]==='var(--white)'?'#ffffff':c[`button-copy-${r}-enabled`]});
  // text and icons on the solid accent: the button label's colour (uiTokens ran before --on-accent was settled)
  if(!isBlack())for(const el of ['copy','icon'])c[el+'-main-action-contrasted']=c['button-copy-main-action-enabled'];
  Object.assign(c,shadowSet(D,g));
  // focus: the main-action button's shade, see-through by the strength (50% unless changed), black included
  c.focus=focusCol(c,focusOf().str);
  return c;
}
// containers (cards, panels, menus): their own tint, in the direction the Neutrals slider sets. The page background keeps following Neutrals.
function surface(D,g){const t=(S.tint??50)/50,h=Math.round(g.h);
  return D?ok(GD[1],g.C*GCF[1]*t,h):ok(1-(1-GL[0])*t,g.C*GCF[0]*t,h)}
// shadows: Radix-style levels with roles, all built from strength + softness. e = elevation 0..1, so other libraries' scales can be filled in between.
const SH_LEVELS={raised:.25,floating:.6,overlay:1};
// the seed: one shadow you set (colour + opacity, blur, spread, offsets). It is the raised level; higher levels add a scaled copy of it.
const SH_DEFAULT={color:null,op:8,blur:3,spread:0,x:0,y:1.5}; // = Stylist's original shadows
const shOf=()=>({...SH_DEFAULT,...(S.sh||{})});
// Two layers per level, as Stylist always drew them: a tight contact layer and a wide ambient one, both growing with elevation e.
// The seed is the raised level's contact layer; every other value is the same ratio of it as in Stylist's original formula.
function shadowAt(e,D,g,inset){const s=shOf();if(s.op<=0)return 'none';
  const A=a=>+Math.min(.7,a*(s.op/8)*(D?2.6:1)).toFixed(3),r=v=>+v.toFixed(1);
  const col=a=>s.color?`color-mix(in srgb, ${s.color} ${+(a*100).toFixed(1)}%, transparent)`:ok(D?.08:.22,Math.min(.04,g.C*2),Math.round(g.h),a);
  const px=v=>v?v+'px':'0',L=(py,pb,a)=>`${px(r(s.x*py))} ${px(r(s.y*py))} ${px(r(s.blur*pb))}${s.spread?' '+px(s.spread):''} ${col(A(a))}`;
  if(inset)return `inset ${px(r(s.x/1.5))} ${px(r(s.y/1.5))} ${px(r(s.blur/1.5))} ${col(A(.06))}`;
  return `${L((1+2*e)/1.5,(2+4*e)/3,.08)}, ${L((2+16*e)/1.5,(6+42*e)/3,.06+.16*e)}`}
function shadowSet(D,g){const o={'shadow-inset':shadowAt(0,D,g,true)};for(const n in SH_LEVELS)o['shadow-'+n]=shadowAt(SH_LEVELS[n],D,g);return o}
const isShadow=k=>k.startsWith('shadow-');
function deriveRaw(m){
  const D=m==='dark',g=grayScale(D),a=accScale(D,g),sp=supScale(D,g),G=i=>g.css[i-1],A=i=>a.css[i-1],P=i=>sp.css[i-1];
  const scales={};for(let i=1;i<=12;i++){scales['gray-'+i]=G(i);scales['accent-'+i]=A(i);scales['support-'+i]=P(i)}
  const support={support:P(9),'support-hover':P(10),'on-support':sp.on,'support-soft':P(3),'support-text':P(11),'support-border':sp.line};SRC.accent=a.src;SRC.support=sp.src;
  const ink=g.css[11];
  const roles=D?{background:G(1),surface:G(2),hover:G(4)}:{background:G(2),surface:G(1),hover:G(4)};
  return {...roles,text:ink,'text-subdued':G(11),border:G(6),grid:G(3),'grid-major':G(5),axis:G(8),pencil:G(10),
    accent:A(9),'accent-hover':A(10),'on-accent':a.on,'accent-soft':A(3),'accent-text':A(11),'accent-border':a.line,...support,
    fill:ok(g.L[11],g.C*1.6,Math.round(g.h),.05),...statusSet(D,g),scrim:'oklch(0 0 0 / 0.7)',...scales,white:'#ffffff'};  // scrim: the dim behind dialogs and side panels
}
// Alpha steps (gray-a1 … sky-a12): each solid step as the most see-through colour that looks the same over gray-1,
// as Radix makes them, so a fill blends over whatever surface it sits on.
const ALPHA_FAMS=['gray','accent','support',...Object.values(STATUS)];
function alphaSteps(c){const bg=toRGB(c['gray-1']),o={};for(const f of ALPHA_FAMS)for(let i=1;i<=12;i++)o[f+'-a'+i]=alphaHex(toRGB(c[f+'-'+i]),bg);return o}
// UI element tokens (3.0, 30 Dec 2026): element-role-relevance, each pointing at a primitive step. Elements: copy (text), icon,
// area (any filled region), border. Area is pale fills only (light 2 … heavy 6); borders are for decoration (light 5 … awake 8).
// Coloured copy only for neutral, main-action and destructive; coloured icons for every status too. Subdued colour copy is
// step 11 at the most see-through strength that still reads at 4.6:1 on the page. Contrasted: copy and icons on a solid fill.
const UI_ROLES={neutral:'gray','main-action':'accent','secondary-action':'support',destructive:'red',warning:'amber',success:'green',info:'sky'};
const UI_ON={'main-action':'on-accent',destructive:'on-destructive',warning:'on-warning',success:'on-success',info:'on-info'};
const UI_TEXT={copy:['neutral','main-action','destructive'],icon:['neutral','main-action','destructive','warning','success','info']};
const UI_AREA=['light','soft','subdued','awake','heavy'],UI_BORDER=['light','soft','subdued','awake'];
function seeThrough(v,page){const t=toRGB(v),b=toRGB(page),lin=x=>x<=.04045?x/12.92:((x+.055)/1.055)**2.4,Y=c=>.2126*lin(c[0])+.7152*lin(c[1])+.0722*lin(c[2]);
  const yb=Y(b);for(let a=30;a<=100;a++){const m=t.map((x,i)=>x*a/100+b[i]*(1-a/100)),y=Y(m),r=(Math.max(y,yb)+.05)/(Math.min(y,yb)+.05);
    if(r>=4.6)return a>=100?v:hx(t)+Math.round(a/100*255).toString(16).padStart(2,'0')}return v}
// page and cards point at the core step their colour is (gray-2 page in light, gray-1 in dark; white or a gray step for cards);
// a card colour the Containers tint makes between steps stays that colour
const onScale=(c,x)=>{const h=hx(toRGB(x));if(h===hx(toRGB(c.white)))return 'var(--white)';for(let i=1;i<=12;i++)if(hx(toRGB(c['gray-'+i]))===h)return `var(--gray-${i})`;return x};
function uiTokens(c){const v=n=>`var(--${n})`,o={'area-page':onScale(c,c.background),'area-surface':onScale(c,c.surface)};
  for(const [r,f] of Object.entries(UI_ROLES)){
    UI_AREA.forEach((k,i)=>o[`area-${r}-${k}`]=v(f+'-'+(i+2)));
    UI_BORDER.forEach((k,i)=>o[`border-${r}-${k}`]=v(f+'-'+(i+5)));
    for(const el of ['copy','icon'])if(UI_TEXT[el].includes(r)){
      if(r==='neutral')Object.assign(o,{[el+'-neutral-subdued']:v('gray-11'),[el+'-neutral-awake']:v('gray-12'),[el+'-neutral-contrasted']:v('gray-1')});
      else Object.assign(o,{[`${el}-${r}-subdued`]:seeThrough(c[f+'-11'],c.background),[`${el}-${r}-awake`]:v(f+'-11'),[`${el}-${r}-contrasted`]:r==='destructive'?v('white'):c[UI_ON[r]]})}}  // on solid red: white in both modes, as the red button's label
  return o}
// Component tokens (3.0, 30 Dec 2026): component-element-role-state, pointing straight at primitives so each component can
// be tuned on its own. Solid buttons (main-action, destructive) use the family's Tailwind shades in both modes with white
// labels: enabled 700, hovered halfway to 800, selected 800, selected-hover 900 (main-action follows Muted–Vivid; the black
// accent keeps its own black steps). Neutral buttons are white (gray-2 in dark) with the OUTLINE border; ghost, outlined and menu
// items take the see-through gray-a2 / a3 / a5. Disabled is the whole component at --opacity-disabled.
const twShade=(fam,i,sat=100)=>{const [l,c,h]=TW[fam][i];return ok(l,c*sat/100,h)};
const twMid=(fam,i,sat=100)=>{const a=TW[fam][i],b=TW[fam][i+1];return ok((a[0]+b[0])/2,(a[1]+b[1])/2*sat/100,Math.round((a[2]+b[2])/2*10)/10)};
// Bright families (yellow, amber, lime: the ones Stylist gives dark text on 400 in light mode) keep their bright fill with a
// dark label (3.0.1): 700 would turn amber into burnt orange. Enabled 400, hovered 300, selected 500, selected-hover 600.
const brightFam=fam=>hueScale(fam,false,grayScale(false)).src[8]===fam+'-400';
function brightButton(o,role,fam,sat){const on=twShade(fam,10);Object.assign(o,{[`button-area-${role}-enabled`]:twShade(fam,4,sat),[`button-area-${role}-hovered`]:twShade(fam,3,sat),
  [`button-area-${role}-selected`]:twShade(fam,5,sat),[`button-area-${role}-selected-hover`]:twShade(fam,6,sat),[`button-copy-${role}-enabled`]:on,[`button-icon-${role}-enabled`]:on})}
function solidButton(o,role,fam,sat){if(brightFam(fam))return brightButton(o,role,fam,sat);Object.assign(o,{[`button-area-${role}-enabled`]:twShade(fam,7,sat),[`button-area-${role}-hovered`]:twMid(fam,7,sat),
  [`button-area-${role}-selected`]:twShade(fam,8,sat),[`button-area-${role}-selected-hover`]:twShade(fam,9,sat),[`button-copy-${role}-enabled`]:'var(--white)',[`button-icon-${role}-enabled`]:'var(--white)'})}
// snackbar status icons (3.1): the family's step 11 from the other mode, since the strip is the reverse of the page
function snackIcons(D){const sv=S,o={};S={...S,sat:100};try{for(const [r,f] of Object.entries(STATUS))o[`snackbar-icon-${r}-enabled`]=hueScale(f,!D,grayScale(!D)).css[10]}finally{S=sv}return o}
// The one outline neutral buttons, outlined buttons and fields share, the field's on hover, and the one of checkboxes, radios
// and switches: small and often empty, they fade at gray-6. Since 1 Jan 2027 (gab: gray-8 everywhere was too strong).
const OUTLINE={enabled:'gray-6',hovered:'gray-9',choice:'gray-8'};
function compTokens(c,D,g){const v=n=>`var(--${n})`,o={},card=D?v('gray-2'):v('white');
  if(isBlack())Object.assign(o,{'button-area-main-action-enabled':v('accent-9'),'button-area-main-action-hovered':v('accent-10'),'button-area-main-action-selected':v('accent-10'),'button-area-main-action-selected-hover':v('accent-11'),'button-copy-main-action-enabled':c['on-accent'],'button-icon-main-action-enabled':c['on-accent']});
  else solidButton(o,'main-action',S.fam,S.sat??100);
  solidButton(o,'destructive','red');
  Object.assign(o,{'button-area-neutral-enabled':card,'button-area-neutral-hovered':v('gray-3'),'button-area-neutral-selected':v('gray-4'),'button-area-neutral-selected-hover':v('gray-5'),
    'button-border-neutral-enabled':v(OUTLINE.enabled),'button-copy-neutral-enabled':v('gray-12'),'button-icon-neutral-enabled':v('gray-12')});
  for(const k of ['ghost','outlined','menu-item'])Object.assign(o,{[`${k}-area-neutral-hovered`]:v('gray-a2'),[`${k}-area-neutral-selected`]:v('gray-a3'),[`${k}-area-neutral-selected-hover`]:v('gray-a5'),[`${k}-copy-neutral-enabled`]:v('gray-12')});
  o['outlined-border-neutral-enabled']=v(OUTLINE.enabled);o['checkbox-border-neutral-enabled']=v(OUTLINE.choice);
  Object.assign(o,{'field-area-neutral-enabled':D?onScale(c,c.background):v('white'),'field-border-neutral-enabled':v(OUTLINE.enabled),'field-border-neutral-hovered':v(OUTLINE.hovered),'field-copy-neutral-enabled':v('gray-12'),
    'field-border-destructive-enabled':v('red-11'),'field-copy-destructive-enabled':v('red-11'),
    'overlay-area-neutral-enabled':card,'overlay-border-neutral-enabled':v('gray-6'),
    'snackbar-area-neutral-enabled':v('gray-12'),'snackbar-copy-neutral-enabled':v('gray-1'),'snackbar-copy-main-action-enabled':accScale(!D,grayScale(!D)).css[10],
    'snackbar-area-main-action-hovered':D?'oklch(0 0 0 / 0.08)':'oklch(1 0 0 / 0.12)','snackbar-icon-neutral-enabled':v('gray-1'),
    ...snackIcons(D),'scrim-area-neutral-enabled':'oklch(0 0 0 / 0.7)','opacity-disabled':'0.45'});
  return o}
// undo history of the style settings (S); see 20-undo.js
const UNDO={past:[],future:[],cur:null,app:null,t:0,quiet:false};
const PV_VARS=document.createElement('div'),PV_RULE=document.head.appendChild(document.createElement('style'));PV_RULE.id='pvVars';
function apply(){
  // Stylist's own interface follows the light/dark switch too: its --chrome-* tokens read the theme's dark values
  document.documentElement.dataset.theme=mode;
  const c=derive(mode),r=radiusScale(),d=densOf(),hp=effHpx(),fo=effFocus();
  // white is Stylist's own ground (it used to follow your Neutrals in dark); the second swatch is the app's page
  const bg=BG.mode==='custom'?BG.color:c.background;
  const mn=document.querySelector('main');mn.style.setProperty('--mainbg',bg);
  mn.classList.toggle('dk',BG.mode==='custom'?isDarkHex(BG.color):mode==='dark');mn.classList.toggle('odd',mn.classList.contains('dk')!==(mode==='dark'));
  const bp=$('bgpick');bp.querySelector('[data-b=paper]').style.background=c.background;
  bp.querySelectorAll('[data-b]').forEach(x=>x.setAttribute('aria-pressed',x.dataset.b===BG.mode));
  const cl=bp.querySelector('label');cl.classList.toggle('set',BG.mode==='custom');cl.style.setProperty('--bgc',BG.color);
  const pv=Object.fromEntries(Object.entries(c).filter(([k])=>!renamedOld(k)));  // 3.2: the preview gets the same names as the exports, none of the older ones
  const appNames=Object.keys(APP.tokens);
  // the user's style: worked out on one detached element, then written as a single `.pv,.smp{…}` rule, so every sample
  // gets it, including ones a view builds later; Stylist's own parts never carry either class (.own in 02-preview.css)
  [PV_VARS].forEach(el=>{
    for(const k in pv)el.style.setProperty('--'+k,pv[k]);
    (el._app||[]).forEach(n=>{if(!APP.tokens[n])el.style.removeProperty('--'+n)});el._app=appNames;
    for(const n of appNames)el.style.setProperty('--'+n,appExpr(APP.tokens[n],mode,'preview'));
    el.style.setProperty('--font-ui',fam(S.ui)+',system-ui,sans-serif');
    el.style.setProperty('--font-mono',fam(S.mono)+',ui-monospace,monospace');
    for(const k in r)el.style.setProperty('--r-'+k,r[k]+'px');el.style.setProperty('--r-round',S.pill?'9999px':'0px');
    el.style.setProperty('--bar-height',effBar()+'px');el.style.setProperty('--ctl',hp.md+'px');for(const k of HK)el.style.setProperty('--ctl-'+k,hp[k]+'px');el.style.setProperty('--icon-stroke',iconOf().stroke);{const tr=trackOf();for(const k of TK)el.style.setProperty('--tracking-'+k,tr[k]+'em')}el.style.setProperty('--focus-width',fo.w+'px');el.style.setProperty('--focus-offset',fo.off+'px');el.style.setProperty('--focus-ring',fo.shape==='ring'?'0 0 0 var(--focus-offset) var(--area-surface), 0 0 0 calc(var(--focus-offset) + var(--focus-width)) var(--focus)':'0 0 #0000');el.style.setProperty('--focus-outline',fo.shape==='outline'?'var(--focus-width) solid var(--focus)':'none');
    el.style.setProperty('--bar-inset',d.inset+'px');el.style.setProperty('--bar-gap',2*unitOf()+'px');el.style.setProperty('--u',unitOf()+'px');{const mt=motionTokens();for(const k of MK){el.style.setProperty('--motion-'+k,mt[k].duration+'ms');el.style.setProperty('--ease-'+k,mt[k].ease);el.style.setProperty('--motion-'+k+'-exit',mt[k].exit+'ms')}el.style.setProperty('--ease-exit',EXIT_EASE)}el.style.setProperty('--pad',stOf(S.dens).pad*unitOf()+'px');el.style.setProperty('--fs',d.fs+'px');
  });
  // the inverse section in Components: the same names with the other mode's values
  const om=mode==='dark'?'light':'dark',inv=Object.entries({...keepNew(derive(om)),...Object.fromEntries(appNames.map(n=>[n,appExpr(APP.tokens[n],om,'preview')])),'focus-ring':PV_VARS.style.getPropertyValue('--focus-ring')}).map(([k,v])=>`--${k}:${v}`).join(';');
  PV_RULE.textContent='.pv,.smp{'+PV_VARS.style.cssText+'}.pv .inv{'+inv+'}';
  $('sat').value=S.sat;$('warm').value=S.warm;
  document.querySelectorAll('#swatches button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.f===(isBlack()?'black':S.fam)));
  renderBlackCtl();
  document.querySelectorAll('#supFrom button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.v===(fromNeutrals()?'neutrals':'harmony')));
  $('supHarm').hidden=fromNeutrals();$('supN').hidden=!fromNeutrals();
  // the shades From neutrals uses, as they stand in the current mode
  if(fromNeutrals())$('supN').innerHTML=[['soft','support-soft'],['subtle','support-5'],['strong','support'],['text','support-text']].map(([n,k])=>`<span title="--${k}"><i style="background:${c[k]}"></i><code>${n}</code></span>`).join('');
  document.querySelectorAll('#supMode button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.v===S.sup));
  document.querySelectorAll('#supSw button').forEach(b=>{b.setAttribute('aria-pressed',b.dataset.f===supFam());b.classList.toggle('linked',S.sup!=='custom')});
  $('tint').value=S.tint;renderShadowCtl();renderMotionCtl();
  loadFont(S.ui);loadFont(S.mono);
  document.querySelectorAll('.fbtn').forEach(b=>{const n=S[b.dataset.k];b.innerHTML=`<span class="fn" style="font-family:${fam(n)},system-ui">${n}</span>${custom[n]?'<span class="cu">File</span>':''}<svg viewBox="0 0 10 10"><path d="M2.5 4l2.5 2.5L7.5 4"/></svg>`});
  document.querySelectorAll('#round button').forEach(b=>{const c=CORNERS[+b.dataset.i];b.setAttribute('aria-pressed',c.r===S.radius&&!!c.pill===!!S.pill)})
  const U=unitOf();renderDensList();
  renderDensSpec();
  if(typeof renderLens==='function'){renderHeights();renderFocus();renderLens();renderHeightGuides();renderAppBar();if(typeof renderStart==='function')renderStart()}
  if(typeof renderIcons==='function')renderIcons();
  if(typeof renderBrand==='function')renderBrand();
  if(typeof renderMotion==='function')renderMotion();
  if(typeof placeInds==='function')requestAnimationFrame(()=>placeInds());
  if(typeof renderTrack==='function')renderTrack();
  if(typeof renderResets==='function')renderResets();renderSendBtn();
  if(document.activeElement!==$('unit'))$('unit').value=+(U/16).toFixed(4);
  $('uscale').innerHTML=[1,2,4,6,8].map(n=>`<div><span>×${n}</span><i style="width:${n*U}px"></i><span>${rem(n*U)} (${pxs(n*U)})</span></div>`).join('');
  if(typeof renderTokens==='function')renderTokens();
  if(typeof renderCustom==='function')renderCustom();
  try{localStorage.setItem('stylist.style.v1',JSON.stringify(S))}catch(e){}
  undoNote();
}
function setupText(d){ // short: a request line, the settings (compact) and any changed logos; the steps live in APPLY.md
  d=d||brandDelta();
  const cj={stylist:SCHEMA,version:VERSION,framework:FRAMEWORK,app:APP.name,target:APP.target,settings:recipeSettings()};
  if(APP.origin){const o=APP.origin; // the app may already hold this very style (sent before): that fits too
    cj.from={style:[...new Set([...o.style,...(o.sent||[]),styleFp(cj.settings)])],loaded:o.loaded,...(o.from?{source:o.from}:{}),...(o.new?{new:true}:{})}}
  if(d.files.length||d.removed.length)cj.brand={files:d.files.map(f=>({name:f.name,hash:f.hash,base:f.base})),removed:d.removed};
  const own=[S.ui,S.mono].filter(n=>custom[n]),notes=[];
  if(d.files.length)notes.push('Logos changed in Stylist are at the end; export.py writes them.');
  if(d.tooBig)notes.push(`Logos changed in Stylist were too big to include: they come as a separate .zip ("Download brand files").`);
  if(d.removed.length)notes.push(`Removed in Stylist: ${d.removed.join(', ')}. Ask before deleting them in the app.`);
  if(own.length)notes.push(`Not included: the font file ${own.join(', ')}. Add it to the app.`);
  // loaded from a branch (a move onto Stylist not merged yet): the setup says so, and export.py checks it (APPLY.md)
  const br=ghBranch();
  return [`Apply this Stylist setup to ${APP.name}${br?` on its ${br} branch (not merged yet: check it out first)`:''}. How: https://github.com/g-ab/stylist/blob/main/APPLY.md`,
    ...(notes.length?['',...notes]:[]),'','```json',JSON.stringify(cj),'```',
    ...(d.files.length?d.files.flatMap(f=>['',`<!-- stylist-file ${f.name} -->`,'````'+(/\.svg$/.test(f.name)?'svg':/\.css$/.test(f.name)?'css':'markdown'),f.text.replace(/\r\n/g,'\n').trim(),'````']):[]),''].join('\n');
}
$('round').innerHTML=CORNERS.map((c,i)=>`<button data-i="${i}" title="${c.name}${c.pill?': XL radius, pill-shaped buttons and fields':' · '+c.r+'px'}"><i style="border-radius:${c.pill?'999px':Math.min(c.r*1.25,11)+'px'}"></i>${c.name}</button>`).join('');
// The Style dropdown: Stylist's Styles, then the app's own when it has one (a matched app)
function renderDensList(){const it=(k,v)=>`<button type="button" role="option" data-v="${k}" aria-selected="${k===S.dens}"><b>${escH(v.name)}</b><small>${escH(v.desc||'')}</small></button>`;
  $('dens').innerHTML=`<div class="lh">Stylist’s Styles</div>`+Object.entries(DENS).map(([k,v])=>it(k,v)).join('')
    +(S.appStyle?`<hr><div class="lh">Your app</div>`+it('app',S.appStyle):'');
  $('densNm').textContent=densOf().name}
// Black comes first, set apart from the hues by a hairline; it shows the black of the current neutrals (renderBlackCtl)
$('swatches').innerHTML=`<button data-f="black" class="blk" title="Black: the darkest of your neutrals (near-white in dark mode)" aria-label="Black"></button><i class="sep" aria-hidden="true"></i>`+FAMS.map(f=>`<button data-f="${f}" title="${f}" aria-label="${f}" style="background:${solidOf(f)}"></button>`).join('');
// the black swatch follows the neutrals; with black chosen, the Muted–Vivid track shows its range (the floor at Muted, black at Vivid)
function renderBlackCtl(){const lg=grayScale(false),r=blackRange(mode==='dark',grayScale(mode==='dark'));
  $('swatches').querySelector('.blk').style.background=lg.css[11];
  $('sat').classList.toggle('blk',isBlack());if(isBlack())$('sat').style.setProperty('--trk',`linear-gradient(90deg, ${r.css(r.floor)}, ${r.css(r.Lv)})`);else $('sat').style.removeProperty('--trk')}
