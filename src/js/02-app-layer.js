// ---- the app layer: tokens and components the app owns; Stylist reads them, edits aliases and fixed values, never component code ----
// Stylist's version, shown in the panel and written into every app's files (stylist.json, the theme's header)
const VERSION='1.0';
// Settings in files and setups (stylist.json, Send to agent, migrate.py colours) use plain names; the code keeps its short
// ones. settingsToFile() on the way out, settingsFromFile() on the way in (sanitizeS), so both forms are read.
// The app's own Style (appStyle) and its colour get the same names.
const SETTING_NAMES={dens:'style',warm:'neutrals',tint:'containers',fam:'accentHue',sat:'accentStrength',sup:'harmony',supFam:'supportHue',sh:'shadow',h:'heights',track:'tracking'};
const SETTING_CODE=Object.fromEntries(Object.entries(SETTING_NAMES).map(([k,v])=>[v,k]));
function renameKeys(o,map){if(!o||typeof o!=='object'||Array.isArray(o))return o;const r={};for(const k in o)r[map[k]||k]=o[k];return r}
function nameAppStyle(a,map){if(!a||typeof a!=='object')return a;const r=renameKeys(a,map);if(r.colour)r.colour=renameKeys(r.colour,map);return r}
function settingsToFile(s){const r=renameKeys(s,SETTING_NAMES);if(r.appStyle)r.appStyle=nameAppStyle(r.appStyle,SETTING_NAMES);return r}
function settingsFromFile(s){const r=renameKeys(s,SETTING_CODE);if(r.appStyle)r.appStyle=nameAppStyle(r.appStyle,SETTING_CODE);return r}
// a fresh start: no app loaded yet, so no app tokens or components until one is opened (Open from GitHub, Open app style…)
const appDefault=()=>({brand:{},name:'Your app',target:'css',tokens:{},components:[],
  review:[],reviewNote:'',snapshot:null,exported:null,source:'No app loaded',origin:null});
let APP=appDefault();
// Where the style being edited came from, so a setup can say it (and export.py can check it): the fingerprint of the
// app's settings as loaded, plus those of every setup or package made since (the app may already hold one of them).
// {style:[fp…], sent:[fp…], loaded:'YYYY-MM-DD', from:'github:owner/repo'|'files', new?:true}
function canon(v){return Array.isArray(v)?'['+v.map(canon).join(',')+']':v&&typeof v==='object'?'{'+Object.keys(v).filter(k=>v[k]!==undefined).sort().map(k=>JSON.stringify(k)+':'+canon(v[k])).join(',')+'}':JSON.stringify(v===undefined?null:v)}
// the same as export.py's style_fp()
function styleFp(settings){return fnv(canon({settings:settings||{}}))}
const today=()=>new Date().toISOString().slice(0,10);
// A setup copied or downloaded, or a package saved: the app may hold that style next, so a later setup from this session
// still fits it, and closing the app doesn't warn about it.
function markSent(){noteSent(recipeSettings());saveApp()}
// The style now differs from everything the app could hold (as loaded or started, or anything sent since)
function unsent(){const o=APP.origin;if(!o)return false;const cur=styleFp(recipeSettings()),known=new Set([...(o.style||[]),...(o.sent||[])]);
  if(o.base){const keep=S;S=o.base.settings;known.add(styleFp(recipeSettings()));S=keep}
  return !known.has(cur)}
// Send to agent has nothing to send: a loaded app (not a new one) whose settings and brand are as loaded. A setup
// would only report "No token values changed". A new app always sends: its first setup writes every file.
function sendIdle(){const o=APP.origin;if(!o||o.new||!o.base||!appLoaded())return false;let base;{const keep=S;S=o.base.settings;base=styleFp(recipeSettings());S=keep}
  let br=false;try{br=brChanged()}catch(e){}return !br&&styleFp(recipeSettings())===base}
function renderSendBtn(){const b=$('copy');if(!b)return;const idle=sendIdle();b.setAttribute('aria-disabled',String(idle));b.classList.toggle('idle',idle);
  b.title=idle?'No changes since you loaded it':''}
function noteSent(settings){if(!APP.origin)return;APP.origin.sent=[...new Set([...(APP.origin.sent||[]),styleFp(settings)])].slice(-20)}
// an app counts as loaded once its files were opened, or it was started here as a new app
const appLoaded=()=>APP.source!=='No app loaded'||!!(APP.components||[]).length||!!Object.keys(APP.tokens||{}).length||!!APP.snapshot;
try{const a=JSON.parse(localStorage.getItem('stylist.app.v1')||'null');if(a)APP={...APP,...a}}catch(e){}
const saveApp=()=>{try{localStorage.setItem('stylist.app.v1',JSON.stringify(APP))}catch(e){toast('Too big to remember after a reload')}};
// Stylist's tokens keep their own names in every export; the library's names point at them. Reading goes the other way:
// SHAD_BACK and RX_BACK say which Stylist token a library name stands for, inName() applies them.
const SHAD_BACK={background:'area-page',foreground:'copy-neutral-awake',card:'area-surface','muted-foreground':'copy-neutral-subdued',border:'border-neutral-soft',destructive:'button-area-destructive-enabled',
  primary:'button-area-main-action-enabled','primary-foreground':'button-copy-main-action-enabled',accent:'area-neutral-subdued',radius:'radius-lg','font-sans':'font-ui','font-mono':'font-mono'};
const outName=(tg,n)=>tg==='radix'?rxOut(n):n;
// Radix Themes: Stylist's accent and support take over the nearest Radix colour names; grays override --gray-*
const RX={red:'red',orange:'orange',amber:'amber',yellow:'yellow',lime:'lime',green:'green',emerald:'jade',teal:'teal',cyan:'cyan',sky:'sky',blue:'blue',indigo:'indigo',violet:'violet',purple:'purple',fuchsia:'plum',pink:'pink',rose:'ruby'};
// black: Radix's own no-hue accent, gray (radixCSS writes the black steps onto that Theme's --accent-*, never onto --gray-*)
function radixNames(){const a=isBlack()?'gray':RX[S.fam]||'indigo';let p=RX[supFam()]||'iris';if(p===a)p=a==='iris'?'mint':'iris';return {a,s:p}}
const RX_LIGHT=':root, .light, .light-theme',RX_DARK='.dark, .dark-theme',RT='.radix-themes',RT_DARK='.dark .radix-themes:not(.light, .light-theme), .dark-theme .radix-themes:not(.light, .light-theme), .radix-themes.dark, .radix-themes.dark-theme';
// black accent in Radix: the Theme root with accentColor="gray" gets the black steps on --accent-* (beating Radix's own
// [data-accent-color='gray'] → --gray-*). A component with color="gray" inside sets the attribute itself and stays plain gray.
const RX_BLACK='.radix-themes[data-accent-color="gray"]',RX_BLACK_DARK='.dark .radix-themes[data-accent-color="gray"]:not(.light, .light-theme), .dark-theme .radix-themes[data-accent-color="gray"]:not(.light, .light-theme), .radix-themes.dark[data-accent-color="gray"], .radix-themes.dark-theme[data-accent-color="gray"]';
// An inverse section: one part of a page in the opposite mode, with no tokens of its own. Only where the app
// marks one (cards and dialogs always follow the page). Plain CSS:
// data-theme="inverse" on it; shadcn: class="inverse"; Radix: a nested <Theme appearance> set to the other mode.
// dark = where the dark values go (the page in dark mode, a section of a light page); light = a section of a dark page.
const INV={css:{sec:'[data-theme="inverse"]',dark:':root[data-theme="dark"], [data-theme="inverse"]',light:':root[data-theme="dark"] [data-theme="inverse"]',sys:':root:not([data-theme="light"]) [data-theme="inverse"]'},
  shadcn:{sec:'.inverse',dark:'.dark, .inverse',light:'.dark .inverse'}};
const darkMedia=css=>`@media (prefers-color-scheme: dark) {\n${css.replace(/^/gm,'  ')}\n}`;
const RX_BACK={'color-background':'area-page','color-panel-solid':'area-surface','accent-contrast':'button-copy-main-action-enabled','default-font-family':'font-ui','code-font-family':'font-mono','radius-factor':'radius-factor','radius-full':'radius-round','default-letter-spacing':'tracking-normal'};
function rxOut(n){if(/^(gray|accent)-a?\d+$/.test(n))return n;const m=n.match(/^support-(a?\d+)$/);if(m)return radixNames().s+'-'+m[1];
  return RX_TAKEN(n)?'stylist-'+n:n}
// names Radix uses for its own scales: Stylist's tokens of the same name keep the stylist- prefix there, so Radix's spacing and
// status colours stay its own
const RX_TAKEN=n=>/^(space-\d+|(red|amber|green|sky)-a?\d+)$/.test(n);
let KNOWN=null;const known=v=>(KNOWN||(KNOWN=new Set(Object.keys(derive('light'))))).has(v);
const inName=(tg,v)=>tg==='shadcn'||tg==='radix'?((tg==='shadcn'?SHAD_BACK:RX_BACK)[v]||(tg==='radix'&&v.startsWith('stylist-')?v.slice(8):known(v)?v:null)):v;
let BG={mode:'paper',color:'#f3efe8'};try{const b=JSON.parse(localStorage.getItem('stylist.bg.v1')||'null');if(b)BG={...BG,...b};if(BG.mode!=='custom')BG.mode='paper'}catch(e){}
const saveBG=()=>{try{localStorage.setItem('stylist.bg.v1',JSON.stringify(BG))}catch(e){}};
function isDarkHex(h){const n=parseInt(h.slice(1),16),f=v=>{v/=255;return v<=.04045?v/12.92:((v+.055)/1.055)**2.4};return .2126*f(n>>16&255)+.7152*f(n>>8&255)+.0722*f(n&255)<.18}
try{const s=JSON.parse(localStorage.getItem('stylist.style.v1')||'null');if(s)S={...S,...s};}catch(e){}
if(!S.ui)S={...DEFAULTS};delete S.id;if(!S.sup)S.sup='analogous';if(S.accent!=='black')S.accent='hue';if(S.support!=='neutrals')S.support='harmony';if(!TW[S.fam])S.fam=DEFAULTS.fam;
const $=id=>document.getElementById(id);
const ok=(l,c,h,a)=>`oklch(${l.toFixed(3)} ${c.toFixed(3)} ${+(+h).toFixed(2)}${a!=null?' / '+a:''})`;  // hue to 2 decimals: blended hues came out as 82.69999999999999
// OKLCH -> relative luminance (sRGB, clipped), for the contrast guard
function Y(L,C,h){const a=C*Math.cos(h*Math.PI/180),b=C*Math.sin(h*Math.PI/180);
  const l=(L+.3963377774*a+.2158037573*b)**3,m=(L-.1055613458*a-.0638541728*b)**3,s=(L-.0894841775*a-1.291485548*b)**3;
  const cl=v=>{v=Math.min(1,Math.max(0,v));const g=v<=.0031308?12.92*v:1.055*v**(1/2.4)-.055;const q=Math.min(1,Math.max(0,g));return q<=.04045?q/12.92:((q+.055)/1.055)**2.4};
  const r=cl(4.0767416621*l-3.3077115913*m+.2309699292*s),g=cl(-1.2684380046*l+2.6097574011*m-.3413193965*s),bb=cl(-.0041960863*l-.7034186147*m+1.707614701*s);
  return .2126*r+.7152*g+.0722*bb}
function cr(a,b){return (Math.max(a,b)+.05)/(Math.min(a,b)+.05)}
