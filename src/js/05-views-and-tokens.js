// ---- views ----
// Theme shows its four parts under each other; Brand has the canvas to itself. A part's name (comp, tok, cus, mot) opens Theme there.
const V_PART={comp:'vComp',tok:'vTok',cus:'vCus',mot:'vMot'};
function showView(v){const brand=v==='brand';
  $('sect').querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',(b.dataset.s==='brand')===brand));
  Object.values(V_PART).forEach(id=>$(id).hidden=brand);$('vBrand').hidden=!brand;showTab(PTAB);
  vAll=true;renderTokens();renderCustom();renderMotion();vAll=false;vStale.clear();renderBrand();goPart(v);requestAnimationFrame(()=>placeInds(true))}
// a part out of sight waits: a change redraws only what you see, the rest follows when you scroll near it
const V_DRAW={vTok:()=>renderTokens(),vCus:()=>renderCustom(),vMot:()=>renderMotion()},vStale=new Set();let vAll=false;
function waits(id){const p=$(id);if(p.hidden)return true;if(vAll)return false;
  const r=p.getBoundingClientRect(),m=document.querySelector('main').getBoundingClientRect();if(r.bottom>m.top-300&&r.top<m.bottom+300){vStale.delete(id);return false}vStale.add(id);return true}
document.querySelector('main').addEventListener('scroll',()=>{for(const id of [...vStale])if(!waits(id))V_DRAW[id]()},{passive:true});
function goPart(v,smooth){const m=document.querySelector('main'),p=V_PART[v]&&v!=='comp'?$(V_PART[v]):null;
  m.scrollTo({top:p?p.offsetTop-m.querySelector('.mh').offsetHeight:0,behavior:smooth&&!matchMedia('(prefers-reduced-motion: reduce)').matches?'smooth':'auto'})}
$('sect').onclick=e=>{const b=e.target.closest('button');if(b)showView(b.dataset.s)};
// the motion controls sit in the Style panel: using one brings its examples into view
document.querySelector('.ctl').addEventListener('focusin',e=>{const g=e.target.closest('[data-go]');if(!g)return;
  const r=$(V_PART[g.dataset.go]).getBoundingClientRect(),m=document.querySelector('main').getBoundingClientRect();if(r.top>m.bottom-200||r.bottom<m.top+200)goPart(g.dataset.go,true)});
// gallery: tabs and segmented controls respond to clicks
function slideInd(c,instant){const ind=c.querySelector(':scope>.seg-ind,:scope>.tab-ind'),b=c.querySelector(':scope>[aria-pressed="true"],:scope>[aria-selected="true"]');if(!ind)return;
  if(!b||!b.offsetWidth){ind.style.opacity=0;return}if(instant){ind.style.transition='none'}ind.style.opacity=1;ind.style.width=b.offsetWidth+'px';ind.style.transform=`translateX(${b.offsetLeft}px)`;if(instant){ind.offsetWidth;ind.style.transition=''}}
function placeInds(instant){document.querySelectorAll('#vComp .has-ind').forEach(c=>slideInd(c,instant))}
document.querySelectorAll('#vComp .k-tabs,#vComp .k-seg').forEach(c=>{const tab=c.classList.contains('k-tabs');c.classList.add('has-ind');const i=document.createElement('span');i.className=tab?'tab-ind':'seg-ind';c.prepend(i)});
document.querySelectorAll('.k-tabs').forEach(t=>t.onclick=e=>{const b=e.target.closest('button');if(b){t.querySelectorAll('button').forEach(x=>x.setAttribute('aria-selected',x===b));slideInd(t)}});
// a button with an on state switches when clicked, like the menu's checked item
document.querySelectorAll('#vComp .k-states .k-btn').forEach(b=>b.onclick=()=>b.setAttribute('aria-pressed',b.getAttribute('aria-pressed')!=='true'));
document.querySelectorAll('#vComp .k-menu').forEach(m=>m.onclick=e=>{const b=e.target.closest('button:not(.dng)');if(b)m.querySelectorAll('button:not(.dng)').forEach(x=>x.setAttribute('aria-checked',x===b))});
document.querySelectorAll('.k-seg').forEach(t=>t.onclick=e=>{const b=e.target.closest('button');if(b){t.querySelectorAll('button').forEach(x=>x.setAttribute('aria-pressed',x===b));slideInd(t)}});
// ---- Tokens view: a read-only picture of every token, live ----
const CORE=['background','surface','text','text-subdued','border','hover','accent','accent-hover','on-accent','accent-soft','accent-text','accent-border','support','support-hover','on-support','support-soft','support-text','support-border','destructive','destructive-hover','on-destructive','destructive-soft','destructive-text','destructive-border','warning','warning-hover','on-warning','warning-soft','warning-text','warning-border','success','success-hover','on-success','success-soft','success-text','success-border','info','info-hover','on-info','info-soft','info-text','info-border','scrim'];
const short=v=>v.replace(/oklch\(([\d.]+) ([\d.]+) ([\d.]+)( \/ ([\d.]+))?\)/,(m,l,c,h,_,a)=>`oklch ${(+l*100).toFixed(0)}% ${(+c).toFixed(3)} ${(+h).toFixed(0)}${a?' /'+a:''}`);
// "Used by": point at a token in the Tokens view to see its name, where its value comes from and what reads it
const USE_FOOT=w=>`<div class="t-use" aria-live="polite"><span class="k-mut">Point at a ${w} to see what uses it.</span></div>`;
function showUse(el){const f=el.closest('.t-card')?.querySelector('.t-use');if(!f)return;const n=el.dataset.name.replace(/^--/,''),u=usedBy(n),lb=el.dataset.label,src=el.dataset.src;
  const who=[...u.core.map(x=>`<em>${escH(x)}</em>`),...u.app.map(x=>`<em class="cu">${escH(x)}</em>`)].join('');
  f.innerHTML=`<span class="t-uh">${lb?`<b>${escH(lb)}</b> · `:''}<code>--${escH(n)}</code>${src?` · <span class="k-mut">${escH(src)}</span>`:''}</span><span class="t-ub"><span class="k-mut">Used by</span>${who||'<span class="k-mut">nothing reads it directly</span>'}</span>`}
for(const ev of ['mouseover','focusin'])document.addEventListener(ev,e=>{const el=e.target.closest&&e.target.closest('#tokBody [data-name]');if(el)showUse(el)});
function renderTokens(){
  const t=tokens(),el=$('tokBody');if(!el||waits('vTok'))return;
  const cell=(n,label,v,src,bg)=>`<div class="t-cc"><span class="t-st" data-copy="${v}" data-name="--${escH(n)}" data-label="${escH(label)}" data-src="${escH(src)}" tabindex="0" role="button" title="${escH(label)} · --${escH(n)} · ${escH(short(v))} · click to copy" style="background:linear-gradient(${v},${v}),${bg}"></span><b>${escH(label)}</b><small>${escH(src)}</small></div>`;
  // soft to strong, as in the scales: lightest first in light mode, darkest first in dark mode (translucent ones measured over the surface)
  const lumOn=(v,bg)=>{const h=colorHex(v),b=colorHex(bg),c=i=>parseInt(h.slice(i,i+2),16),a=h.length>7?parseInt(h.slice(7,9),16)/255:1,mix=i=>a*c(i)+(1-a)*parseInt(b.slice(i,i+2),16);return relLum(mix(1),mix(3),mix(5))};
  const bySoft=(list,m)=>list.map(x=>[x,lumOn(x.v,t[m].surface)]).sort((p,q)=>m==='light'?q[1]-p[1]:p[1]-q[1]).map(p=>p[0]);
  // the app's own colour tokens, when it has any; every token of Stylist's is in the grids above
  const appCells=m=>bySoft(Object.entries(APP.tokens).map(([n,d])=>({n,d,v:resolveApp(d,m,t[m])})),m).map(({n,d,v})=>cell(n,n,v,d.ref?d.ref.replace(/-(\d+)$/,' $1')+((d.pct??100)<100?' · '+d.pct+'%':''):'fixed',t[m].surface)).join('');
  const appCard=Object.keys(APP.tokens).length?`<div class="k-card t-card"><div class="blk-h"><div><h4>Your app’s tokens</h4><p>Added by ${escH(APP.name)}, edited in Custom</p></div></div><div class="t-scls">${['light','dark'].map(m=>`<div class="t-scl ${m}"><div class="t-sub">${m==='light'?'Light':'Dark'}</div><div class="t-cells">${appCells(m)}</div></div>`).join('')}</div>${USE_FOOT('colour')}</div>`:'';
  const type=t.type.map(s=>`<div class="t-ty"><span class="t-tn"><b>${s.name}</b><small>${s.size}px · ${s.weight}${s.mono?' · mono':''}</small></span><span class="t-ts smp" style="font:${s.weight} ${s.size}px/1.4 var(${s.mono?'--font-mono':'--font-ui'});${s.upper?'text-transform:uppercase;letter-spacing:.08em;':''}">${s.sample}</span></div>`).join('');
  const sp=Object.entries(t.space).map(([k,v])=>`<div class="t-sp" data-name="--space-${k}" data-label="Space ${k}" data-src="${v}px" tabindex="0"><code>space-${k}</code><small>${v}px</small><span class="t-bar" style="width:${v}px"></span></div>`).join('');
  const rd=[...Object.entries(t.radius).map(([k,v])=>[k,v+'px',v+'px']),...Object.entries(t.nest).map(([k,v])=>[k,v>=9999?'999px':v+'px',v>=9999?'pill':NEST[k].label.split(' · ')[1]+' = '+v+'px']),['round',t.round==='0px'?'0px':'999px',S.pill?'controls: pill':'controls: off']].map(([k,v,l])=>`<div class="t-rd"${k==='round'?'':` data-name="--radius-${k}" data-label="Radius ${k}" data-src="${l}" tabindex="0"`}><span style="border-radius:${v}"></span><code>radius-${k}</code><small>${l}</small></div>`).join('');
  const vis={'bar-height':v=>`<span class="t-szv" style="height:${v}px;width:${Math.min(132,v*2.4)}px"></span>`,control:v=>`<span class="t-szv" style="height:${v}px;width:${Math.min(132,v*2.4)}px"></span>`,
    'bar-inset':v=>`<span class="t-inset" style="padding:${v}px"><i></i></span>`,'bar-gap':v=>`<span class="t-gap" style="gap:${v}px"><i></i><i></i></span>`};
  const sz=[['bar-height','Bar height',t.size['bar-height']],['bar-inset','Inset inside a bar',t.size.inset],['bar-gap','Gap between bars',t.size.gap]].map(([k,l,v])=>`<div class="t-sz">${vis[k](v)}<code>${k}</code><small>${l} · ${v}px</small></div>`).join('');
  const strip=(m,name,label)=>`<div class="t-strip"><span class="t-sn">${label}</span>${Array.from({length:12},(_,i)=>`<span class="t-st" data-copy="${t[m][name+'-'+(i+1)]}" data-name="--${name}-${i+1}" data-label="${label} ${i+1}" data-src="${STEP_JOB[i]}" tabindex="0" role="button" title="--${name}-${i+1} · ${STEP_JOB[i]}${SRC[name]&&m===mode?' · '+SRC[name][i]:''} · click to copy the hex" style="background:${t[m][name+'-'+(i+1)]}"></span>`).join('')}</div>`;
  const astrip=(m,name,label)=>`<div class="t-strip"><span class="t-sn">${label}</span>${Array.from({length:12},(_,i)=>`<span class="t-st" data-copy="${t[m][name+'-a'+(i+1)]}" data-name="--${name}-a${i+1}" data-label="${label} ${i+1}" data-src="${STEP_JOB[i]} · see-through" tabindex="0" role="button" title="--${name}-a${i+1} · see-through, shown over gray 1 · click to copy the hex" style="background:linear-gradient(${t[m][name+'-a'+(i+1)]},${t[m][name+'-a'+(i+1)]}),${t[m]['gray-1']}"></span>`).join('')}</div>`;
  // UI element tokens (3.0): one grid per element, roles across, relevance down; empty where the token isn't made
  const rv=(m,x)=>{for(let n=0;n<4&&/^var\(--/.test(x);n++)x=t[m][x.slice(6,-1)];return x};
  const UI_ABBR={neutral:'neutral','main-action':'main','secondary-action':'second','destructive':'destr.',warning:'warn',success:'success',info:'info'};
  const uiEls=[['copy','Copy',['subdued','awake','contrasted']],['icon','Icon',['subdued','awake','contrasted']],['area','Area',UI_AREA],['border','Border',UI_BORDER]];
  // the grounds everything sits on, and white: one token each, no roles
  const solo=(m,n,lab,cls)=>`<div class="t-strip${cls}"><span class="t-sn">${lab}</span><span class="t-st" data-copy="${rv(m,t[m][n])}" data-name="--${n}" data-label="${n}" data-src="${/^var/.test(t[m][n])?t[m][n].slice(6,-1).replace(/-(\d+)$/,' $1'):'fixed'}" tabindex="0" role="button" title="--${n} · click to copy" style="background:${rv(m,t[m][n])}"></span></div>`;
  const uiGrid=m=>`<div class="t-strip t-nums t-ui t-uh"><span class="t-sn">Ground</span></div>`+solo(m,'area-page','page',' t-ui')+solo(m,'area-surface','surface',' t-ui')+uiEls.map(([el,lab,rels])=>`<div class="t-strip t-nums t-ui t-uh"><span class="t-sn">${lab}</span>${Object.keys(UI_ROLES).map(r=>`<span>${UI_ABBR[r]}</span>`).join('')}</div>`+rels.map(k=>`<div class="t-strip t-ui"><span class="t-sn">${k}</span>${Object.keys(UI_ROLES).map(r=>{const n=`${el}-${r}-${k}`,v=t[m][n];if(!v)return '<span></span>';const x=rv(m,v);
    return `<span class="t-st" data-copy="${x}" data-name="--${n}" data-label="${n}" data-src="${/^var/.test(v)?v.slice(6,-1).replace(/-(a?\d+)$/,' $1'):'see-through, 4.6:1'}" tabindex="0" role="button" title="--${n} · ${escH(v)} · click to copy" style="${el==='copy'||el==='icon'?`background:${k==='contrasted'?rv(m,'var(--'+(r==='neutral'?'gray-12':UI_ON[r].slice(3)==='accent'?'accent':UI_ON[r].slice(3))+')'):t[m].background};color:${x};display:grid;place-items:center;font:600 13px var(--font-ui)`:`background:linear-gradient(${x},${x}),${t[m].background}`}">${el==='copy'||el==='icon'?'Aa':''}</span>`}).join('')}</div>`).join('')).join('');
  // component tokens (3.0): one row per component and role, states across; each sample uses that state's area, border and copy
  const CMP=[['button','main-action','Main action'],['button','destructive','Destructive'],['button','neutral','Neutral'],['ghost','neutral','Ghost'],['outlined','neutral','Outlined'],['menu-item','neutral','Menu item'],['field','neutral','Field'],['field','destructive','Field error'],['checkbox','neutral','Checkbox'],['overlay','neutral','Overlay'],['snackbar','neutral','Snackbar'],['scrim','neutral','Scrim']];
  const CST=['enabled','hovered','selected','selected-hover'];
  const cmpGrid=m=>`<div class="t-strip t-nums t-cmp"><span class="t-sn"></span>${CST.map(s=>`<span>${s}</span>`).join('')}</div>`+CMP.map(([cp,r,lab])=>`<div class="t-strip t-cmp"><span class="t-sn">${lab}</span>${CST.map(s=>{
    const get=el=>{for(const st of [s,'enabled']){const n=`${cp}-${el}-${r}-${st}`;if(t[m][n])return [n,rv(m,t[m][n])]}return [null,null]};
    const [an,a]=get('area'),[,b]=get('border'),[,tx]=get('copy');if(s!=='enabled'&&!t[m][`${cp}-area-${r}-${s}`]&&!t[m][`${cp}-border-${r}-${s}`])return '<span></span>';
    const n=[`${cp}-area-${r}-${s}`,`${cp}-border-${r}-${s}`,`${cp}-copy-${r}-${s}`].find(x=>t[m][x])||an,bg=t[m].background;
    return `<span class="t-st" data-name="--${n}" data-label="${lab} · ${s}" data-src="${escH(t[m][n]||'')}" tabindex="0" title="--${n}" style="background:linear-gradient(${a||'transparent'},${a||'transparent'}),${bg};box-shadow:${b?`inset 0 0 0 1px ${b}`:'none'};color:${tx||t[m].text};display:grid;place-items:center;font:600 12px var(--font-ui)">${['scrim','overlay','checkbox'].includes(cp)?'':'Aa'}</span>`}).join('')}</div>`).join('');
  const cmpCard=`<div class="k-card t-card"><div class="blk-h"><div><h4>Component tokens</h4><p>component-element-role-state, pointing straight at a step · disabled: the whole component at ${t.light['opacity-disabled']*100}%</p></div></div><div class="t-scls">${['light','dark'].map(m=>`<div class="t-scl ${m}"><div class="t-sub">${m==='light'?'Light':'Dark'}</div>${cmpGrid(m)}</div>`).join('')}</div>${USE_FOOT('token')}</div>`;
  const uiCard=`<div class="k-card t-card"><div class="blk-h"><div><h4>UI element tokens</h4><p>element-role-relevance, each pointing at a step</p></div></div><div class="t-scls">${['light','dark'].map(m=>`<div class="t-scl ${m}"><div class="t-sub">${m==='light'?'Light':'Dark'}</div>${uiGrid(m)}</div>`).join('')}</div>${USE_FOOT('token')}</div>`;
  const nums=`<div class="t-strip t-nums"><span class="t-sn"></span>${Array.from({length:12},(_,i)=>`<span>${i+1}</span>`).join('')}</div>`;
  const jobs=`<div class="t-strip t-jobs"><span class="t-sn"></span><span style="grid-column:span 2">Backgrounds</span><span style="grid-column:span 3">Elements</span><span style="grid-column:span 3">Borders</span><span style="grid-column:span 2">Solid</span><span style="grid-column:span 2">Text</span></div>`;
  const scl=['light','dark'].map(m=>`<div class="t-scl ${m}"><div class="t-sub">${m==='light'?'Light':'Dark'}</div>${nums}${strip(m,'accent','Accent')}${strip(m,'support','Support')}${strip(m,'gray','Gray')}${astrip(m,'gray','Gray alpha')}${strip(m,'red','Red')}${strip(m,'amber','Amber')}${strip(m,'green','Green')}${strip(m,'sky','Sky')}${jobs}${solo(m,'white','White','')}</div>`).join('');
  el.innerHTML=`<div class="k-card t-card"><div class="blk-h"><div><h4>Scales</h4></div><span class="k-badge">${isBlack()?'Black from neutrals + '+(fromNeutrals()?'neutrals':'Tailwind '+supFam()):`Tailwind ${S.fam} + ${fromNeutrals()?'neutrals':supFam()}`}</span></div><div class="t-scls">${scl}</div>${USE_FOOT('step')}</div>
  ${uiCard}
  ${cmpCard}
  ${appCard}
   <div class="k-card t-card"><div class="blk-h"><div><h4>Typography</h4></div></div>
     <div class="t-fams"><div data-name="--font-ui" data-label="Interface" data-src="${S.ui}" tabindex="0"><span class="t-aa smp" style="font-family:var(--font-ui)">Aa</span><b>${S.ui}</b><small>Interface · --font-ui</small></div><div data-name="--font-mono" data-label="Numbers &amp; labels" data-src="${S.mono}" tabindex="0"><span class="t-aa smp" style="font-family:var(--font-mono)">01</span><b>${S.mono}</b><small>Numbers &amp; labels · --font-mono</small></div></div>
     <div class="t-tys">${type}</div>
     <div class="t-sub t-gap-top">Letter spacing · Tracking ${t.track.base}em on all text · the steps follow it</div>
     <div class="t-trs">${TK.map(k=>`<div class="t-tr"><span class="t-tn"><b>${k[0].toUpperCase()+k.slice(1)}</b><small>--tracking-${k} · ${t.track[k]}em</small></span><span class="smp" style="letter-spacing:var(--tracking-${k});font:600 ${densOf().fs+5}px/1.3 var(--font-ui)">Spring campaign</span><span class="smp" style="letter-spacing:var(--tracking-${k});font:600 11px var(--font-mono);text-transform:uppercase;color:var(--copy-neutral-subdued)">Front W × H</span></div>`).join('')}</div>${USE_FOOT('font')}</div>
   <div class="k-card t-card"><div class="blk-h"><div><h4>Shadows</h4></div></div>
     <div class="t-shs">${[['inset','Inset','Inputs, wells'],['raised','Raised','Cards, bars, panels'],['floating','Floating','Menus, popovers, toasts'],['overlay','Overlay','Dialogs']].map(([k,l,j])=>`<div class="t-sh" data-name="--shadow-${k}" data-label="${l}" data-src="${j}" tabindex="0"><span class="smp" style="box-shadow:var(--shadow-${k})"></span><b>${l}</b><code>--shadow-${k}</code><small>${j}</small></div>`).join('')}</div>${USE_FOOT('shadow')}</div>
   <div class="t-cols three">
     <div class="k-card t-card"><div class="blk-h"><div><h4>Spacing</h4><p>Steps of ${t.space[1]}px</p></div></div><div class="t-sps">${sp}</div>${USE_FOOT('step')}</div>
     <div class="k-card t-card"><div class="blk-h"><div><h4>Radius</h4><p>${cornerName()} · one choice sets every step</p></div></div><div class="t-rds">${rd}</div>${USE_FOOT('step')}</div>
     <div class="k-card t-card"><div class="blk-h"><div><h4>Sizes</h4><p>${densCustom()?'Custom':densOf().name} density</p></div></div><div class="t-szs">${sz}</div></div>
   </div>`;
}
