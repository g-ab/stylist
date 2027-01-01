// ---- export: one set of tokens, written for each destination ----
function tokens(){const d=densOf();
  return {light:derive('light'),dark:derive('dark'),
    font:{ui:`"${S.ui}", system-ui, sans-serif`,mono:`"${S.mono}", ui-monospace, monospace`},
    radius:radiusScale(),nest:nestScale(),motion:motionTokens(),round:S.pill?'9999px':'0px',
    size:{'bar-height':barOf(),control:hPx().md,inset:d.inset,gap:2*unitOf(),text:d.fs,'card-padding':stOf(S.dens).pad*unitOf()},unit:unitOf(),controls:hPx(),focus:focusOf(),icons:iconOf(),track:trackOf(),
    space:Object.fromEntries(SPACE.map(n=>[n,+(n*unitOf()).toFixed(2)])),
    type:[{name:'Title',size:d.fs,weight:600,sample:'Overview'},{name:'Heading',size:d.fs+1,weight:600,sample:'Save changes?'},{name:'Body',size:d.fs,weight:400,sample:'Sketch the shape in three views.'},{name:'Body strong',size:d.fs,weight:500,sample:'Spring campaign'},{name:'Small',size:d.fs-1,weight:400,sample:'Latest changes are not saved.'},{name:'Caption',size:d.fs-2,weight:400,sample:'Hidden depth for new pieces'},{name:'Label',size:11,weight:600,mono:true,upper:true,sample:'Last edited'},{name:'Number',size:12,weight:400,mono:true,sample:'100 × 105 × 60'}]}}
// The theme loads its own Google fonts, so changing a font in Stylist is all it takes: the app needs no font link of its own.
// Google's first CSS API skips weights a family doesn't have (css2 rejects the whole request), so one line fits every font.
const fontNote=()=>{const g=[S.ui,S.mono].filter((n,i,a)=>!custom[n]&&a.indexOf(n)===i);if(!g.length)return '';
  return `/* Fonts: ${g.join(', ')}, loaded from Google Fonts below. The app needs no font link of its own. */\n@import url("https://fonts.googleapis.com/css?family=${g.map(n=>n.replace(/ /g,'+')+':400,500,600').join('|')}&display=swap");\n`};
// shadcn uses Tailwind's 8 shadow sizes: Stylist's levels land on sm, lg and 2xl, the rest are filled in between
function shadcnShadows(c,M){const D=M==='dark',g=grayScale(D),at=e=>shadowAt(e,D,g);
  return {'shadow-2xs':at(.08),'shadow-xs':at(.15),'shadow-sm':c['shadow-raised'],shadow:at(.32),'shadow-md':at(.45),'shadow-lg':c['shadow-floating'],'shadow-xl':at(.8),'shadow-2xl':c['shadow-overlay'],'inset-shadow-sm':c['shadow-inset']}}
const block=(sel,o)=>`${sel} {\n${Object.entries(o).map(([k,v])=>`  --${k}: ${v};`).join('\n')}\n}`;
const keepNew=o=>Object.fromEntries(Object.entries(o).filter(([k])=>!renamedOld(k)));  // 3.0: older names leave the token blocks (aliases at the end)
function base(t){return keepNew({...keepNew(t.light),'font-ui':t.font.ui,'font-mono':t.font.mono,
  ...Object.fromEntries(Object.entries(t.radius).map(([k,v])=>['radius-'+k,v+'px'])),'radius-round':t.round,...nestVars(t),
  // component corners (3.1): each points at a step, so a component's corner can be tuned on its own
  'radius-button':'var(--radius-lg)','radius-field':'var(--radius-lg)','radius-menu-item':'var(--radius-md)','radius-checkbox':'var(--radius-xs)',
  'radius-badge':'var(--radius-pill)','radius-card':'var(--radius-xl)','radius-dialog':'var(--radius-2xl)',
  ...Object.fromEntries(Object.entries(t.size).map(([k,v])=>[{text:'text-base',inset:'bar-inset',gap:'bar-gap'}[k]||k,v+'px'])),'radius-pill':'999px',
  ...Object.fromEntries(Object.entries(t.space).map(([k,v])=>['space-'+k,v+'px'])),...ctlFocus(t)})}  // 4.0: the retired names leave every block
// The blocks an inverse section needs next to the theme's own. L, D: the tokens in light and in dark. A token that points at
// one that changes (the focus ring) is worked out where it's written, so the section repeats it. Written before the dark
// block: the selectors decide, not the order.
function inverseCSS(tg,L,D,text){const I=INV[tg],moves=v=>[...String(v).matchAll(/var\(--([\w-]+)\)/g)].some(m=>m[1] in D);
  const again=Object.fromEntries(Object.entries(L).filter(([k,v])=>!(k in D)&&moves(v))),light=Object.fromEntries(Object.keys(D).filter(k=>k in L).map(k=>[k,L[k]]));
  const mode=(sel,m)=>`${sel} { color-scheme: ${m}; }`;
  return `/* Optional: a section in the opposite mode (dark on a light page, light on a dark one). Nothing changes unless you ask: cards and\n   dialogs follow the page. Put ${tg==='css'?'data-theme="inverse"':'class="inverse"'} on it and use the same tokens as everywhere else;\n   give it its own background (--area-page or --area-surface). */\n`
    +`${I.sec} { color-scheme: dark; color: var(--${text}); }\n`+(Object.keys(again).length?block(I.sec,again)+'\n':'')
    +(I.sys?darkMedia(block(I.sys,light)+'\n'+mode(I.sys,'light'))+'\n':'')+block(I.light,light)+'\n'+mode(I.light,'light')+'\n\n'}
// Every Stylist token reaches every export (16 Dec 2026), used by the app or not: a library export writes the library's own
// name where it has one, and every other Stylist token as --stylist-<name> in the same theme file (never in app-tokens.css).
// `out` gives the name a Stylist token has in that export, so values that point at other tokens (the focus ring) follow.
function extras(t,dark,skip,out){const o={};
  for(const [k,v] of Object.entries(dark?keepNew(t.dark):base(t))){if(skip(k))continue;o[out(k)]=String(v).replace(/var\(--([\w-]+)\)/g,(m,n)=>`var(--${out(n)})`)}return o}
// control heights + focus, written the same way for CSS variables and Tailwind
const trackVars=t=>({...Object.fromEntries(TK.map(k=>['tracking-'+k,emS(t.track[k])]))});
function ctlFocus(t){const f=t.focus;return {...(t.icons.set!=='phosphor'?{'icon-stroke':String(t.icons.stroke)}:{}),...trackVars(t),...Object.fromEntries(HK.map(k=>['control-'+k,t.controls[k]+'px'])),'focus-width':f.w+'px','focus-offset':f.off+'px',
  'focus-ring':f.shape==='ring'?'0 0 0 var(--focus-offset) var(--area-surface), 0 0 0 calc(var(--focus-offset) + var(--focus-width)) var(--focus)':'0 0 #0000','focus-outline':f.shape==='outline'?'var(--focus-width) solid var(--focus)':'none'}}
// sRGB helpers for Radix: solid hex steps, and alpha steps that look the same over the background
function toRGB(v){const o=toOK(v);if(!o)return [0,0,0];const [L,C,H]=o,a=C*Math.cos(H*Math.PI/180),b=C*Math.sin(H*Math.PI/180);
  const l=(L+.3963377774*a+.2158037573*b)**3,m=(L-.1055613458*a-.0638541728*b)**3,s=(L-.0894841775*a-1.291485548*b)**3;
  const g=v=>{v=Math.min(1,Math.max(0,v));return v<=.0031308?12.92*v:1.055*v**(1/2.4)-.055};
  return [g(4.0767416621*l-3.3077115913*m+.2309699292*s),g(-1.2684380046*l+2.6097574011*m-.3413193965*s),g(-.0041960863*l-.7034186147*m+1.707614701*s)]}
const hx=c=>'#'+c.map(v=>Math.round(Math.min(1,Math.max(0,v))*255).toString(16).padStart(2,'0')).join('');
// As Radix: work in the direction the colour moves from the background (darker over a light one, lighter over a dark one)
// and clamp the channel that goes the other way. Checking every channel made bright colours on a warm white (red-4: more
// red than the page, less green and blue) fully solid.
function alphaHex(t,b){const lum=c=>.2126*c[0]+.7152*c[1]+.0722*c[2],up=lum(t)>lum(b);let a=0;
  for(let i=0;i<3;i++){const d=t[i]-b[i];if(up&&d>1e-4)a=Math.max(a,d/Math.max(1e-6,1-b[i]));if(!up&&d<-1e-4)a=Math.max(a,-d/Math.max(1e-6,b[i]))}
  if(a<=0)return hx(b)+'00';
  // the most see-through alpha whose colour, clamped, still lands within 2/255 of the solid step over the background
  const fg=A=>t.map((v,i)=>Math.min(1,Math.max(0,b[i]+(v-b[i])/A))),err=A=>{const f=fg(A);return Math.max(...f.map((v,i)=>Math.abs(b[i]+(v-b[i])*A-t[i])))*255};
  let A=Math.min(1,Math.ceil(a*255)/255);while(A<1&&err(A)>2)A=Math.min(1,A+1/255);
  return hx(fg(A))+Math.round(A*255).toString(16).padStart(2,'0')}
function rxScale(c,name,src,M,contrast){const bg=toRGB(c['gray-1']),o={};
  for(let i=1;i<=12;i++)o[`${name}-${i}`]=hx(toRGB(c[src+'-'+i]));
  const step=i=>src==='accent'&&!isBlack()&&(i===9||i===10)?c[i===9?'accent':'accent-hover']:c[src+'-'+i];  // 3.0: Radix's solid steps are the button shades
  for(let i=9;i<=10;i++)o[`${name}-${i}`]=hx(toRGB(step(i)));
  for(let i=1;i<=12;i++)o[`${name}-a${i}`]=alphaHex(toRGB(step(i)),bg);
  o[name+'-contrast']=contrast;o[name+'-surface']=hx(toRGB(c[src+'-'+(M==='dark'?3:2)]))+(M==='dark'?'80':'cc');
  o[name+'-indicator']=`var(--${name}-9)`;o[name+'-track']=`var(--${name}-9)`;return o}
function radixCSS(t){const {a,s:sp}=radixNames();
  const blk=isBlack(),sc=(c,M)=>({...(blk?{}:rxScale(c,a,'accent',M,c['on-accent'])),...rxScale(c,sp,'support',M,c['on-support']),...rxScale(c,'gray','gray',M,'white')});
  // Radix's 6 shadows: 1 inset · 2–3 panels (raised) · 4–5 small overlays (floating) · 6 dialogs (overlay), each with Radix's hairline ring
  const sh=(c,M)=>{const D=M==='dark',g=grayScale(D),at=e=>shadowAt(e,D,g),ring=D?'var(--gray-a6)':'var(--gray-a3)',w=x=>x==='none'?`0 0 0 1px ${ring}`:`0 0 0 1px ${ring}, ${x}`;
    return {'shadow-1':c['shadow-inset']==='none'?'inset 0 0 0 1px var(--gray-a5)':`inset 0 0 0 1px var(--gray-a5), ${c['shadow-inset']}`,'shadow-2':w(at(.12)),'shadow-3':w(c['shadow-raised']),'shadow-4':w(at(.45)),'shadow-5':w(c['shadow-floating']),'shadow-6':w(c['shadow-overlay'])}};
  const RX_NAME={'font-ui':'default-font-family','font-mono':'code-font-family',focus:'focus-8','radius-round':'radius-full','icon-stroke':'icon-stroke'};
  const rxName=n=>RX_NAME[n]||rxOut(n),ex=(t,dark)=>extras(t,dark,k=>(rxName(k)!==k&&!RX_TAKEN(k))||/^(gray|accent)-a?\d+$/.test(k),rxName);
  const thm=(c,M)=>({'focus-8':c.focus,'color-background':'var(--area-page)','color-panel-solid':'var(--area-surface)','color-surface':'var(--area-surface)',...sh(c,M),...ex(t,M==='dark')});
  const fixed={'default-font-family':t.font.ui,'heading-font-family':t.font.ui,'code-font-family':t.font.mono,
    ...(t.icons.set!=='phosphor'?{'icon-stroke':String(t.icons.stroke)}:{}),'radius-factor':+(t.radius.lg/8).toFixed(3),...Object.fromEntries(RX_SPACE.map((n,i)=>['space-'+(i+1),pxs(n*t.unit)])),'default-letter-spacing':emS(t.track.base),...Object.fromEntries(RX_LS.map((v,i)=>['letter-spacing-'+(i+1),emS(v+t.track.base)])),'radius-full':t.round,'radius-thumb':S.radius>=6||S.pill?'9999px':'0.5px'};
  const black=blk?'\n\n/* Black accent: <Theme accentColor="gray">. Its solid steps are Stylist\'s black (near-white in dark mode); a component with color="gray" stays gray. */\n'+block(RX_BLACK,rxScale(t.light,'accent','accent','light',t.light['on-accent']))+'\n\n'+block(RX_BLACK_DARK,rxScale(t.dark,'accent','accent','dark',t.dark['on-accent']),'dark'):'';
  return fontNote()+block(RX_LIGHT,sc(t.light,'light'))+'\n\n'+block(RX_DARK,sc(t.dark,'dark'),'dark')+'\n\n'+block(RT,{...fixed,...thm(t.light,'light')})+'\n\n'+block(RT_DARK,thm(t.dark,'dark'),'dark')+black}
// Tailwind's palette off (4.0, gab: no primitives all over the app's code): --color-*: initial drops bg-red-500 and the
// rest, then shadcn's own colour names come back (also the sidebar ones its globals.css keeps), with white and black for
// shadcn's components (bg-black/50 overlays). Stylist's tokens are used as bg-(--area-neutral-soft), one name everywhere.
const TW_COLOURS={'color-*':'initial',...Object.fromEntries(['background','foreground','card','card-foreground','popover','popover-foreground','primary','primary-foreground',
  'secondary','secondary-foreground','muted','muted-foreground','accent','accent-foreground','destructive','border','input','ring',
  'chart-1','chart-2','chart-3','chart-4','chart-5','sidebar','sidebar-foreground','sidebar-primary','sidebar-primary-foreground','sidebar-accent',
  'sidebar-accent-foreground','sidebar-border','sidebar-ring'].map(n=>['color-'+n,`var(--${n})`])),'color-white':'#ffffff','color-black':'#000000'};
// Tailwind's dark: classes follow an inverse section too. The last @custom-variant dark wins, so the app drops its own.
const SH_DARK='\n\n/* dark: classes, inverse sections included. Remove the "@custom-variant dark" line from your globals.css: this one replaces it. */\n@custom-variant dark (&:is(.dark *:not(.inverse, .inverse *), :is(.inverse, .inverse *):not(.dark *)));';
const FMT={
  css:{note:'Plain CSS. Works anywhere: link the file and use var(--copy-neutral-awake) and so on. Dark mode follows the system, or set data-theme="dark" on <html>. A section in the opposite mode: data-theme="inverse" on it. Letter spacing: put letter-spacing: var(--tracking-normal) on body; --tracking-tight and the rest are for headings and labels. Nested corners: use --radius-bar, --radius-segmented and --radius-menu on a container whose items sit a few px inside it, so its corners run parallel to theirs.',
    out:t=>fontNote()+block(':root',base(t))+'\n\n'+`@media (prefers-color-scheme: dark) {\n${block(':root:not([data-theme="light"])',keepNew(t.dark),'dark').replace(/^/gm,'  ')}\n}\n\n`+inverseCSS('css',base(t),keepNew(t.dark),'copy-neutral-awake')+block(INV.css.dark,keepNew(t.dark))},
  shadcn:{note:'shadcn/ui theme (Tailwind v4). Replace the :root and .dark blocks and the @custom-variant dark line in globals.css. A section in the opposite mode: class="inverse" on it. Your colours and shadows are mapped to shadcn’s names (shadow-2xs to shadow-2xl, inset-shadow-sm), so its components pick them up. The @theme inline block at the end switches off Tailwind’s own palette (bg-red-500 and the rest: use Stylist’s tokens, bg-(--area-neutral-soft)), declares shadcn’s colour names again with white and black, and writes Stylist’s exact radius sizes: keep it after shadcn’s own. Its --spacing is Stylist’s unit, so shadcn’s heights (h-9) and widths scale with it too. shadcn buttons stay rounded-md with Full: add rounded-full to them for pill controls. Letter spacing: the tracking-tighter…widest classes use Stylist’s scale; for the default, add tracking-(--tracking-normal) to body in @layer base. Nested corners: shadcn writes these radii into its components, so swap rounded-md for rounded-(--radius-menu) on DropdownMenuContent and similar popovers, and for rounded-(--radius-segmented) on TabsList.',
    out:t=>{const v=n=>`var(--${n})`,m=(c,M)=>({background:v('area-page'),foreground:v('copy-neutral-awake'),card:v('area-surface'),'card-foreground':v('copy-neutral-awake'),popover:v('overlay-area-neutral-enabled'),'popover-foreground':v('copy-neutral-awake'),
      primary:v('button-area-main-action-enabled'),'primary-foreground':v('button-copy-main-action-enabled'),secondary:v('area-page'),'secondary-foreground':v('copy-neutral-awake'),muted:v('area-page'),'muted-foreground':v('copy-neutral-subdued'),accent:v('area-neutral-subdued'),'accent-foreground':v('copy-neutral-awake'),
      // support from neutrals: secondary buttons and badges on the subtle shade with its text; hovered menu items on soft
      ...(fromNeutrals()?{secondary:v('support-5'),'secondary-foreground':v('support-11'),accent:v('area-secondary-action-soft'),'accent-foreground':v('copy-neutral-awake')}:{}),destructive:v('button-area-destructive-enabled'),border:v('border-neutral-soft'),input:v('border-neutral-soft'),ring:shadRing(c),'chart-1':v('accent-9'),'chart-2':v('support-9'),'chart-3':v('accent-7'),'chart-4':v('support-7'),'chart-5':v('gray-9'),
      // shadcn's sidebar (4.0): its globals.css has these in :root, which Stylist's :root replaces, so they follow Stylist's tokens
      sidebar:v('area-page'),'sidebar-foreground':v('copy-neutral-awake'),'sidebar-primary':v('button-area-main-action-enabled'),'sidebar-primary-foreground':v('button-copy-main-action-enabled'),
      'sidebar-accent':v('area-neutral-subdued'),'sidebar-accent-foreground':v('copy-neutral-awake'),'sidebar-border':v('border-neutral-soft'),'sidebar-ring':shadRing(c),...shadcnShadows(c,M)});
      // 3.0: shadcn's names point at Stylist's tokens, which are written under their own names (no --stylist- prefix);
      // the ones shadcn already has a name for (and corners, letter spacing, icons, written as they are) aren't repeated
      const same=k=>/^(radius-(xs|sm|md|lg|xl|2xl|3xl|4xl|bar|segmented|menu)|tracking(-\w+)?|icon-stroke)$/.test(k);
      const shName=n=>SHAD[n]||{focus:'ring','font-ui':'font-sans','font-mono':'font-mono'}[n]||n;
      const ex=(t,dark)=>extras(t,dark,k=>shName(k)!==k||same(k),shName);
      const L={radius:t.radius.lg+'px',...m(t.light,'light'),'font-sans':t.font.ui,'font-mono':t.font.mono,...(t.icons.set!=='phosphor'?{'icon-stroke':String(t.icons.stroke)}:{}),...ex(t,false)},D={...m(t.dark,'dark'),...ex(t,true)};
      for(const o of [L,D])for(const k of ['focus-ring','focus-outline'])if(o[k])o[k]=o[k].replace('var(--ring)','color-mix(in oklab, var(--ring) 50%, transparent)'); // as its own components do
      return fontNote()+block(':root',L)+'\n\n'+inverseCSS('shadcn',L,D,'foreground')+block(INV.shadcn.dark,D)+'\n\n'+'\n\n'+block('@theme inline',{...TW_COLOURS,...Object.fromEntries(Object.entries(t.radius).map(([k,v])=>['radius-'+k,v+'px'])),...nestVars(t),spacing:rem(t.unit),...Object.fromEntries(TK.map(k=>['tracking-'+k,emS(t.track[k])]))})+SH_DARK}},
  radix:{get note(){const {a,s:p}=radixNames();return `Radix Themes. Load after @radix-ui/themes/styles.css and use <Theme accentColor="${a}" grayColor="gray">.${isBlack()?' Black is Radix’s gray accent: Stylist writes its black steps onto that Theme’s accent scale, and components with color="gray" stay gray.':''} ${fromNeutrals()?` Support from neutrals: the ${p} scale holds stronger shades of the greys (use color="${p}" for it).`:''} Stylist rewrites the ${isBlack()?'':a+', '}${p} and gray scales (with alpha steps), backgrounds, fonts, shadows 1–6, space 1–9, letter spacing (the default and each text size’s step, shifted by Stylist’s Tracking) and the radius factor, so the Theme's radius prop no longer matters. Dark mode: Radix's .dark / .dark-theme classes. A section in the opposite mode: a nested <Theme> whose appearance is the other one. Nested corners: Radix works them out itself from the radius factor, so Stylist’s nested radii aren’t written here.`},
    out:t=>radixCSS(t)},
  json:{note:'JSON with light and dark values side by side, for Figma variables or any other tool. App tokens are listed under "app".',
    out:t=>JSON.stringify({color:Object.fromEntries(Object.keys(t.light).filter(k=>!isShadow(k)).map(k=>[k,{light:t.light[k],dark:t.dark[k]}])),font:t.font,radius:t.radius,radiusNested:t.nest,motion:t.motion,size:t.size,controls:t.controls,focus:t.focus,icons:t.icons,tracking:t.track,shadow:Object.fromEntries(Object.keys(t.light).filter(isShadow).map(k=>[k.slice(7),{light:t.light[k],dark:t.dark[k]}])),
      app:Object.fromEntries(Object.entries(APP.tokens).map(([n,d])=>[n,{light:resolveApp(d,'light',t.light),dark:resolveApp(d,'dark',t.dark)}]))},null,2)}
};
let fmt='css';
function renderExport(){$('xcode').textContent=fmt==='json'?FMT.json.out(tokens()):coreCSS(fmt)+'\n\n'+appCSS(fmt);$('xnote').textContent=FMT[fmt].note+(fmt==='json'?'':' The app tokens follow at the end (app-tokens.css in the package).');
  $('xfmt').querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.f===fmt))}
$('export').onclick=()=>{renderExport();$('xmod').hidden=false};
$('xfmt').onclick=e=>{const b=e.target.closest('button');if(b){fmt=b.dataset.f;renderExport()}};
const closeX=()=>$('xmod').hidden=true;
$('xClose').onclick=closeX;$('xmod').onclick=e=>{if(e.target===$('xmod'))closeX()};
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!$('xmod').hidden)closeX()});
$('xCopy').onclick=async()=>{try{await navigator.clipboard.writeText($('xcode').textContent);toast('Copied')}catch(e){const r=document.createRange();r.selectNodeContents($('xcode'));const g=getSelection();g.removeAllRanges();g.addRange(r);toast('Selected. Copy it with ⌘C')}};
