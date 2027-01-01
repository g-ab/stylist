// ---- the app layer: tokens and components the app owns; Stylist reads them, edits aliases and fixed values, never component code ----
const SCHEMA=2;     // stylist.json format version. 2 (Stylist 2.0): plain setting names (SETTING_NAMES)
const FRAMEWORK=9;  // what Stylist can style. 1: colour, typeface, corners, density. 2: + container tint, shadows. 3: + control heights, focus. 4: + icon set. 5: + letter spacing. 6: + black accent. 7: + support from neutrals. 8 (Stylist 2.0): + status colours, scrim; plainer token and setting name. 9 (Stylist 3.0): + semantic and component tokens on the primitives, info, alpha stepss. Bump when a property is added (e.g. shadows) and fill its default in migrate().
// Stylist's version: <major>.<minor>, 2.0 being the first release (framework 8). Bump the minor with FRAMEWORK, and also
// when a token is renamed; the major only for a change that breaks apps (CLAUDE.md, "Rules that keep upgrades safe").
// Shown in the header and written into every app's files (stylist.json, the theme's header), so an upgrade knows where it starts.
const VERSION='4.0';
// what each framework added: an upgrade lists what's new since the app's version
const FRAMEWORK_NOTES={8:'Stylist 2.0, the first release: status colours (destructive, warning, success), a scrim, and plainer token and setting names. Files from before 2.0 aren’t translated: re-send your setup from Stylist',
  9:'Stylist 3.0: semantic tokens (copy, icon, area, border by role and relevance) and component tokens (buttons, field, menu item, overlay, snackbar, scrim) on the primitives, an info colour, status scales and alpha steps. Older role names (--text, --accent…) point at the new ones; a few values change on purpose (CHANGELOG, Upgrading)'}; // framework → what it added
// Tokens renamed over time, e.g. {since:'2.1',from:'surface',to:'card'} (Stylist's own names, no --).
// Exports keep each old name pointing to the new one, so app code written for an older version keeps working;
// export.py lists where the app's code still uses an old name. Remove an entry only in a new major version.
// 3.0 renames: each older role name now points at the semantic or component token with the same value. Plain CSS keeps the
// older names as aliases (aliasCSS); shadcn and Radix never had them (they got library names or --stylist-*).
const TOKEN_RENAMES=Object.entries({background:'area-page',surface:'area-surface',text:'copy-neutral-awake','text-subdued':'copy-neutral-subdued',
  border:'border-neutral-soft',hover:'area-neutral-subdued',accent:'button-area-main-action-enabled','accent-hover':'button-area-main-action-hovered',
  'on-accent':'button-copy-main-action-enabled','accent-soft':'area-main-action-soft','accent-text':'copy-main-action-awake','support-soft':'area-secondary-action-soft',
  destructive:'button-area-destructive-enabled','destructive-hover':'button-area-destructive-hovered','on-destructive':'button-copy-destructive-enabled',
  'destructive-soft':'area-destructive-soft','destructive-text':'copy-destructive-awake','warning-soft':'area-warning-soft','success-soft':'area-success-soft',
  'info-soft':'area-info-soft',scrim:'scrim-area-neutral-enabled'}).map(([from,to])=>({since:'3.0',from,to,removedIn:'3.2'}));
// 4.0 (31 Dec 2026, gab: no repeated names, no 2.x roles): the solid 2.x roles and status text have no 3.x token, so each
// points at its step (or the 3.x token with the same value) for apps whose own tokens still use it; only neutral and
// destructive copy exist. control (= control-md) and tracking (= tracking-normal) were repeats; inset and gap say what
// they belong to now (bar-inset, bar-gap). None is written any more; export.py lists their uses in the app's code.
TOKEN_RENAMES.push(...Object.entries({'accent-border':'button-area-main-action-enabled',support:'support-9','support-hover':'support-10',
  'on-support':'white','support-text':'support-11','support-border':'support-9','destructive-border':'red-9',
  warning:'amber-9','warning-hover':'amber-10','on-warning':'icon-warning-contrasted','warning-text':'amber-11','warning-border':'amber-11',
  success:'green-9','success-hover':'green-10','on-success':'icon-success-contrasted','success-text':'green-11','success-border':'green-9',
  info:'sky-9','info-hover':'sky-10','on-info':'icon-info-contrasted','info-text':'sky-11','info-border':'sky-9',
  control:'control-md',tracking:'tracking-normal',inset:'bar-inset',gap:'bar-gap'}).map(([from,to])=>({since:'4.0',from,to,removedIn:'4.0'})));
// 3.2 (31 Dec, gab: no repeated names): the 3.0 older names are no longer written, not even as Plain CSS aliases. export.py lists
// any left in an app's code with its new name; app tokens that pointed at one point at its new name.
const curName=n=>{const r=TOKEN_RENAMES.find(x=>x.from===n&&x.removedIn);return r?r.to:n};
const renamedOld=k=>TOKEN_RENAMES.some(r=>r.from===k);
// Values that change on purpose when an app's files move to a version (CHANGELOG, "Upgrading"); every other value must
// upgrade unchanged. 3.0: hover on step 4, scrim 70%, dark cards on gray-2, focus on main-action 11, solid main-action and
// destructive on Tailwind 700 with white labels, xs corners 2px. export.py lists these apart from any other change.
// 3.1 (31 Dec, the day after 3.0, with no app on 3.0 yet but gab's test): shadcn's --popover takes the overlay colour, as
// decided, instead of the card colour (they differ when the Containers tint is moved). A 'library:name' entry is that library's own name.
// 4.0: focus is the main-action button's shade at 50%, for black too (files from before had a strength of 100%).
// 4.0 also fixes the see-through steps (alphaHex): bright colours on a warm white no longer come out solid
const ALPHA_4={fams:['gray','accent','support','red','amber','green','sky'],steps:Array.from({length:12},(_,i)=>'a'+(i+1))};
const CHANGED_IN={'4.0':[...TOKEN_RENAMES.filter(r=>r.removedIn==='4.0').map(r=>r.from),...ALPHA_4.fams.flatMap(f=>ALPHA_4.steps.map(x=>f+'-'+x)),'copy-destructive-contrasted','icon-destructive-contrasted','copy-main-action-contrasted','icon-main-action-contrasted','field-area-neutral-enabled','focus','focus-ring','focus-outline',
  'button-border-neutral-enabled','outlined-border-neutral-enabled','field-border-neutral-enabled','field-border-neutral-hovered'],'3.2':TOKEN_RENAMES.filter(r=>r.removedIn==='3.2').map(r=>'css:'+r.from),'3.1':['shadcn:popover'],'3.0':['hover','scrim','surface','focus','focus-ring','accent','accent-hover','on-accent','destructive','destructive-hover','on-destructive','radius-xs']};
const LIB_OF={shadcn:{hover:['accent'],surface:['card','popover'],focus:['ring'],accent:['primary','sidebar-primary'],'on-accent':['primary-foreground','sidebar-primary-foreground'],'radius-xs':['radius-xs']},
  radix:{surface:['color-panel-solid','color-surface'],focus:['focus-8'],'on-accent':['accent-contrast']}};
function onPurpose(tg,from){const vt=s=>String(s||'0').split('.').map(Number),older=(a,b)=>{const x=vt(a),y=vt(b);return x[0]<y[0]||(x[0]===y[0]&&(x[1]||0)<(y[1]||0))},o=new Set();
  for(const [v,ns] of Object.entries(CHANGED_IN))if(!from||older(from,v))for(const n of ns){if(n.includes(':')){const [lib,x]=n.split(':');if(lib===tg)o.add(x);continue}o.add(outName(tg,n));o.add('stylist-'+n);(LIB_OF[tg]?.[n]||[]).forEach(x=>o.add(x))}
  if(o.size&&tg==='radix'&&!isBlack()){const a=radixNames().a;for(const s of ['9','10','a9','a10','contrast','indicator','track'])o.add(`${a}-${s}`)}
  if(tg==='radix'&&(!from||older(from,'4.0'))){const {a,s:sp}=radixNames();for(const n of [a,sp,'gray'])for(const x of ALPHA_4.steps)o.add(`${n}-${x}`)}  // Radix's own scale names for the see-through steps
  o.label=Object.keys(CHANGED_IN).filter(v=>!from||older(from,v)).join(', ');return o}
// Settings in files and setups (stylist.json, Send to agent, migrate.py colours) use plain names; the code keeps its short
// ones. settingsToFile() on the way out, settingsFromFile() on the way in (sanitizeS), so both forms are read.
// The app's own Style (appStyle) and its colour get the same names.
const SETTING_NAMES={dens:'style',warm:'neutrals',tint:'containers',fam:'accentHue',sat:'accentStrength',sup:'harmony',supFam:'supportHue',sh:'shadow',h:'heights',track:'tracking'};
const SETTING_CODE=Object.fromEntries(Object.entries(SETTING_NAMES).map(([k,v])=>[v,k]));
function renameKeys(o,map){if(!o||typeof o!=='object'||Array.isArray(o))return o;const r={};for(const k in o)r[map[k]||k]=o[k];return r}
function nameAppStyle(a,map){if(!a||typeof a!=='object')return a;const r=renameKeys(a,map);if(r.colour)r.colour=renameKeys(r.colour,map);return r}
function settingsToFile(s){const r=renameKeys(s,SETTING_NAMES);if(r.appStyle)r.appStyle=nameAppStyle(r.appStyle,SETTING_NAMES);return r}
function settingsFromFile(s){const r=renameKeys(s,SETTING_CODE);if(r.appStyle)r.appStyle=nameAppStyle(r.appStyle,SETTING_CODE);return r}
const RESERVED=['grid','grid-major','axis','pencil','fill','cut','clay']; // never core tokens: names an app may define in its own app tokens
// a fresh start: no app loaded yet, so no app tokens or components until one is opened (Open from GitHub, Open app style…)
const appDefault=()=>({brand:{},name:'Your app',target:'css',tokens:{},components:[],
  review:[],reviewNote:'',snapshot:null,exported:null,source:'No app loaded',origin:null});
let APP=appDefault();
// Where the style being edited came from, so a setup can say it (and export.py can check it): the fingerprint of the
// app's settings as loaded, plus those of every setup or package made since (the app may already hold one of them).
// {style:[fp…], sent:[fp…], loaded:'YYYY-MM-DD', from:'github:owner/repo'|'files', new?:true}
function canon(v){return Array.isArray(v)?'['+v.map(canon).join(',')+']':v&&typeof v==='object'?'{'+Object.keys(v).filter(k=>v[k]!==undefined).sort().map(k=>JSON.stringify(k)+':'+canon(v[k])).join(',')+'}':JSON.stringify(v===undefined?null:v)}
// pins were removed (12 Dec 2026); the empty `pins` keeps every fingerprint as it was, here and in export.py
function styleFp(settings){return fnv(canon({pins:{light:{},dark:{}},settings:settings||{}}))}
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
try{const a=JSON.parse(localStorage.getItem('stylist.app.v1')||'null');if(a){APP={...APP,...a};delete APP.pins}if(APP.name==='Blueprint')APP.name='Your app';if(/^Built-in/.test(APP.source||'')){APP.tokens={};APP.components=[];APP.source='No app loaded'} /* the old built-in setup was Cast's: drop it unless an app was opened */if(APP.brand&&APP.brand.mark){mergeMark(APP.brand);mergeMark(APP.brandBase)}}catch(e){}
const saveApp=()=>{try{localStorage.setItem('stylist.app.v1',JSON.stringify(APP))}catch(e){toast('Too big to remember after a reload')}};
// names in each target: shadcn renames some core tokens; Stylist-only tokens get a stylist- prefix there
const SHAD={background:'background',text:'foreground',surface:'card','text-subdued':'muted-foreground',border:'border',destructive:'destructive',accent:'primary','on-accent':'primary-foreground',hover:'accent'};
const SHAD_BACK={...Object.fromEntries(Object.entries(SHAD).map(([k,v])=>[v,k])),radius:'radius-lg','font-sans':'font-ui','font-mono':'font-mono',...Object.fromEntries(['tighter','tight','normal','wide','wider','widest'].map(k=>['tracking-'+k,'tracking-'+k]))};
const outName=(tg,n)=>tg==='shadcn'?(SHAD[n]||n):tg==='radix'?rxOut(n):n;
// Radix Themes: Stylist's accent and support take over the nearest Radix colour names; grays override --gray-*
const RX={red:'red',orange:'orange',amber:'amber',yellow:'yellow',lime:'lime',green:'green',emerald:'jade',teal:'teal',cyan:'cyan',sky:'sky',blue:'blue',indigo:'indigo',violet:'violet',purple:'purple',fuchsia:'plum',pink:'pink',rose:'ruby'};
// black: Radix's own no-hue accent, gray (radixCSS writes the black steps onto that Theme's --accent-*, never onto --gray-*)
function radixNames(){const a=isBlack()?'gray':RX[S.fam]||'indigo';let p=RX[supFam()]||'iris';if(p===a)p=a==='iris'?'mint':'iris';return {a,s:p}}
const RX_LIGHT=':root, .light, .light-theme',RX_DARK='.dark, .dark-theme',RT='.radix-themes',RT_DARK='.dark .radix-themes:not(.light, .light-theme), .dark-theme .radix-themes:not(.light, .light-theme), .radix-themes.dark, .radix-themes.dark-theme';
// black accent in Radix: the Theme root with accentColor="gray" gets the black steps on --accent-* (beating Radix's own
// [data-accent-color='gray'] → --gray-*). A component with color="gray" inside sets the attribute itself and stays plain gray.
const RX_BLACK='.radix-themes[data-accent-color="gray"]',RX_BLACK_DARK='.dark .radix-themes[data-accent-color="gray"]:not(.light, .light-theme), .dark-theme .radix-themes[data-accent-color="gray"]:not(.light, .light-theme), .radix-themes.dark[data-accent-color="gray"], .radix-themes.dark-theme[data-accent-color="gray"]';
// An inverse section (1 Jan 2027): one part of a page in the opposite mode, with no tokens of its own. Only where the app
// marks one (gab: cards and dialogs always follow the page). Plain CSS:
// data-theme="inverse" on it; shadcn: class="inverse"; Radix: a nested <Theme appearance> set to the other mode.
// dark = where the dark values go (the page in dark mode, a section of a light page); light = a section of a dark page.
const INV={css:{sec:'[data-theme="inverse"]',dark:':root[data-theme="dark"], [data-theme="inverse"]',light:':root[data-theme="dark"] [data-theme="inverse"]',sys:':root:not([data-theme="light"]) [data-theme="inverse"]'},
  shadcn:{sec:'.inverse',dark:'.dark, .inverse',light:'.dark .inverse'}};
// how Radix's dark blocks were written before (a light section inside a dark page took the dark values): still read
const OLD_RX_DARK=[RT_DARK,RX_BLACK_DARK].map(s=>s.replaceAll(':not(.light, .light-theme)',''));
const darkMedia=css=>`@media (prefers-color-scheme: dark) {\n${css.replace(/^/gm,'  ')}\n}`;
const RX_BACK={'color-background':'background','color-panel-solid':'surface','accent-contrast':'on-accent','default-font-family':'font-ui','code-font-family':'font-mono','radius-factor':'radius-factor','radius-full':'radius-round','default-letter-spacing':'tracking-normal'};
function rxOut(n){if(/^(gray|accent)-a?\d+$/.test(n))return n;const m=n.match(/^support-(a?\d+)$/);if(m)return radixNames().s+'-'+m[1];
  return {background:'color-background',surface:'color-panel-solid','on-accent':'accent-contrast'}[n]||(RX_TAKEN(n)?'stylist-'+n:n)}
// names Radix uses for its own scales: Stylist's tokens of the same name keep the stylist- prefix there, so Radix's spacing and
// status colours stay its own
const RX_TAKEN=n=>/^(space-\d+|(red|amber|green|sky)-a?\d+)$/.test(n);
let KNOWN=null;const known=v=>(KNOWN||(KNOWN=new Set(Object.keys(derive('light'))))).has(v);
const inName=(tg,v)=>tg==='shadcn'||tg==='radix'?(v.startsWith('stylist-')?v.slice(8):(tg==='shadcn'?SHAD_BACK:RX_BACK)[v]||(known(v)?v:null)):v;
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
