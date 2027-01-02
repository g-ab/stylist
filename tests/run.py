#!/usr/bin/env python3
"""Stylist's checks. Run after every change, before publishing:

    python3 build.py && python3 tests/run.py

They open dist/index.html in a headless browser and exercise what has broken before:
the page loading, export round trips, opening saved packages,
migrations of old recipes, the export dialog at small sizes, swatch hex copies and letter spacing.

Needs: pip install playwright && python3 -m playwright install chromium
(or set STYLIST_CHROME to an installed Chrome/Chromium binary).
"""
import asyncio
import json
import os
import re
import sys
from pathlib import Path

from playwright.async_api import async_playwright

PAGE = (Path(__file__).resolve().parent.parent / "dist" / "index.html").as_uri()
RESULTS = []


def check(name, ok, detail=""):
    RESULTS.append((name, bool(ok), detail))
    print(("PASS " if ok else "FAIL ") + name + (f"  ({detail})" if detail and not ok else ""))


async def open_page(browser, w=1440, h=900):
    pg = await browser.new_page(viewport={"width": w, "height": h})
    errors = []
    pg.on("pageerror", lambda e: errors.append(str(e)))
    # Google Fonts can't load here; the page copes, but don't wait on it
    await pg.route(re.compile(r"https://fonts\..*"), lambda r: r.abort())
    await pg.goto(PAGE)
    await pg.wait_for_timeout(300)
    await pg.evaluate("localStorage.clear();startNew('Test','css',0);showView('comp')")
    # roles(mode): the steps, and the worked-out colours most colour checks compare
    await pg.evaluate("""()=>{window.roles=m=>{const c=derive(m),b=n=>valueOf(c,n);return {...c,accent:b('button-area-main-action-enabled'),onAccent:b('button-copy-main-action-enabled'),
        page:b('area-page'),card:b('area-surface'),onSupport:supScale(m==='dark',grayScale(m==='dark')).on}}}""")
    return pg, errors


async def main():
    async with async_playwright() as p:
        kw = {"executable_path": os.environ["STYLIST_CHROME"]} if os.environ.get("STYLIST_CHROME") else {}
        browser = await p.chromium.launch(args=["--no-sandbox"], **kw)
        pg, errors = await open_page(browser)

        # The interface stays readable in dark mode, whatever preview background is picked: the section titles
        # follow that background, the background and light/dark controls sit in the right-hand card, slider knobs and the selected tab stand out, no field is left white
        dk = await pg.evaluate("""()=>{const cx=Object.assign(document.createElement('canvas'),{width:1,height:1}).getContext('2d',{willReadFrequently:true}),
            on=(bg,...cs)=>{cx.fillStyle=bg;cx.fillRect(0,0,1,1);for(const c of cs){cx.fillStyle=c;cx.fillRect(0,0,1,1)}const d=cx.getImageData(0,0,1,1).data,f=i=>{const v=d[i]/255;return v<=.03928?v/12.92:((v+.055)/1.055)**2.4};return .2126*f(0)+.7152*f(1)+.0722*f(2)},
            ratio=(a,b)=>(Math.max(a,b)+.05)/(Math.min(a,b)+.05),cs=(q,p)=>getComputedStyle(typeof q==='string'?document.querySelector(q):q)[p],o={},keep=[mode,{...BG}];
            document.querySelectorAll('main,main *').forEach(e=>e.style.transition='none');
            for(const m of ['light','dark'])for(const [bm,col] of [['paper'],['custom','#111111'],['custom','#f3efe8']]){mode=m;BG.mode=bm;if(col)BG.color=col;apply();
              const bg=cs('main','backgroundColor'),pill=cs('.tb-r','backgroundColor');
              o[m+' '+(col||bm)]=[ratio(on(bg),on(bg,cs('.vh2','color'))),ratio(on(bg,pill),on(bg,pill,cs('#mode','color'))),ratio(on(bg,pill),on(bg,pill,cs('#bgpick','color')))].map(x=>+x.toFixed(1))}
            mode='dark';apply();const v=n=>{const e=document.createElement('i');e.style.color=`var(${n})`;document.querySelector('aside').append(e);const c=getComputedStyle(e).color;e.remove();return c},page=cs('aside','backgroundColor');
            const r={text:o,knob:ratio(on(page),on(page,v('--knob'))),raised:on(page,v('--raised'))>on(page,v('--area-neutral-subdued')),
              fields:['#fq','#ghTokIn','#stRepo'].map(q=>on(cs(q,'backgroundColor'))<.1),scheme:cs(document.documentElement,'colorScheme')};
            [mode]=keep;Object.assign(BG,keep[1]);document.querySelectorAll('main,main *').forEach(e=>e.style.transition='');apply();return r}""")
        check("dark mode: section titles, Background and the light/dark button read at 4.5:1 on any preview background", all(x >= 4.5 for v in dk["text"].values() for x in v), dk["text"])
        check("dark mode: slider knobs and the selected tab stand out, no white fields, native controls dark", dk["knob"] >= 3 and dk["raised"] and all(dk["fields"]) and dk["scheme"] == "dark", dk)

        # The interface's proportions. A restyle with a doubled spacing unit had cut off the number fields and made
        # buttons, fields and switches 30 to 56px tall: every value fits its field, and controls share one height
        pr = await pg.evaluate("""()=>{const keep=[...document.querySelectorAll('#ptabs [aria-selected="true"]')][0],cut=[],hs={},seen=[];
            const H=(k,e)=>{const h=e.getBoundingClientRect().height;if(h)(hs[k]??=new Set()).add(h)};
            for(const t of [...document.querySelectorAll('#ptabs button'),$('sect').lastElementChild]){t.click();const c=document.querySelector('.ctl').getBoundingClientRect();
              document.querySelectorAll('aside .unitf input').forEach(e=>{if(!e.offsetWidth)return;seen.push(1);if(e.scrollWidth>e.clientWidth)cut.push(e.getAttribute('aria-label')+' '+e.value)});
              document.querySelectorAll('aside .unitf,aside .segs,aside .fbtn,aside .libbtn,aside .bbtn,aside .btn').forEach(e=>H(e.className.split(' ')[0],e))}
            showView('comp');const tabs=[...document.querySelectorAll('#ptabs button')],sl=document.querySelector('.ptabs').getBoundingClientRect(),last=tabs.at(-1).getBoundingClientRect();
            for(const m of ['xmod','pmod','sendmod','closemod','ghmod']){$(m).hidden=false;$(m).querySelectorAll('.btn,.xfmt').forEach(e=>H(m,e));$(m).hidden=true}
            const lefts={};document.querySelector('.ctl').scrollTop=0;for(const [v,q] of [['comp','#vComp .k-card'],['tok','#tokBody>*'],['brand','#brBody>*'],['mot','#motBody>*'],['cus','#cusBody>*']]){showView(v);lefts[v]=document.querySelector(q).getBoundingClientRect().left}
            showView('comp');lefts.title=document.querySelector('.vh2').getBoundingClientRect().left;if(keep)keep.click();
            return {cut,seen:seen.length,hs:Object.fromEntries(Object.entries(hs).map(([k,v])=>[k,[...v]])),md:parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--control-md')),tabs:[last.right<=sl.right+.5,sl.right],lefts}}""")
        # Theme and Brand share one look: section titles of one size at one place, with the same space below
        st2 = await pg.evaluate("""()=>{const m=document.querySelector('main'),at=(t,n)=>{const c=getComputedStyle(t),r=t.getBoundingClientRect(),y=r.top+parseFloat(c.paddingTop);return [c.fontSize,c.fontWeight,c.color,Math.round(y),Math.round(r.left+parseFloat(c.paddingLeft)),Math.round(n.getBoundingClientRect().top-r.bottom)].join(' ')};
            showView('mot');showView('brand');const h=document.querySelector('.brv>h2'),b=at(h,h.nextElementSibling);showView('comp');const t=at(document.querySelector('.vh2'),document.querySelector('#vComp .k-card'));return [b,t]}""")
        check("Theme and Brand: section titles have one size, place and space below", st2[0] == st2[1], st2)
        # The canvas: Space and drag moves it, zooming keeps the point under the pointer still, Fit shows every part, Theme and Brand
        # keep their places, Space still types in a text field, and folding the panel moves nothing in its first row
        cam = "[CV.x,CV.y,CV.k].map(v=>+v.toFixed(2))"
        cv = {"start": await pg.evaluate("showView('comp')||" + cam)}
        await pg.mouse.move(900, 500); await pg.keyboard.down("Space"); await pg.mouse.down(); await pg.mouse.move(700, 420, steps=4); await pg.mouse.up(); await pg.keyboard.up("Space")
        cv["drag"] = await pg.evaluate(cam)
        await pg.mouse.wheel(30, 50); await pg.wait_for_timeout(60); cv["wheel"] = await pg.evaluate(cam)
        at = "((x,y)=>[(x-CV.x)/CV.k,(y-CV.y)/CV.k])(700,420)"
        a0 = await pg.evaluate(at); await pg.keyboard.down("Control"); await pg.mouse.wheel(0, -40); await pg.keyboard.up("Control"); await pg.wait_for_timeout(60); a1 = await pg.evaluate(at)
        cv["zoom"] = [await pg.evaluate("CV.k"), max(abs(x - y) for x, y in zip(a0, a1))]
        kept = await pg.evaluate("showView('theme')||" + cam); await pg.wait_for_timeout(500); await pg.evaluate("cvMove(-500,-300)")
        cv["kept"] = await pg.evaluate("(()=>{const a=JSON.stringify([CV.x,CV.y,CV.k]);showView('brand');showView('theme');return a===JSON.stringify([CV.x,CV.y,CV.k])})()")
        await pg.evaluate("cvFit()"); await pg.wait_for_timeout(700)
        cv["fit"] = await pg.evaluate("(()=>{const a=document.querySelector('aside').getBoundingClientRect().right;return cvPanes().length===4&&cvPanes().every(p=>{const r=p.getBoundingClientRect();return r.left>=a&&r.right<=innerWidth&&r.top>=0&&r.bottom<=innerHeight+1})})()")
        await pg.evaluate("showView('comp')"); await pg.click("#vComp .k-input[placeholder='Email']"); await pg.keyboard.type("a b"); cv["type"] = await pg.evaluate("document.activeElement.value")
        row = "['.tb-l .logo','#appNm','#panelBtn'].map(q=>document.querySelector(q).getBoundingClientRect()).map(r=>[r.x,r.y]).join()"
        r0 = await pg.evaluate(row); await pg.click("#panelBtn"); r1 = await pg.evaluate(row + "+document.querySelector('.ctl').checkVisibility()"); await pg.click("#panelBtn"); cv["fold"] = r1 == r0 + "false"
        check("canvas: Space and drag, wheel, zoom at the pointer, fit, own place for Theme and Brand, Space types in a field, the panel folds without a jump",
              cv["drag"] == [cv["start"][0] - 200, cv["start"][1] - 80, 1] and cv["wheel"] == [cv["drag"][0] - 30, cv["drag"][1] - 50, 1] and cv["zoom"][0] > 1 and cv["zoom"][1] < .01
              and cv["kept"] and cv["fit"] and cv["type"] == "a b" and cv["fold"], cv)
        # A question mark beside a title shows its explanation, clear of the controls under it, and hides again
        hp = await pg.evaluate("""()=>[...document.querySelectorAll('aside .hlp')].map(b=>{showView(b.closest('.grp').dataset.tab==='brand'?'brand':'comp');if(!$('vBrand').hidden===false)showTab('style');
            b.dispatchEvent(new MouseEvent('mouseover',{bubbles:true}));const t=$('rtip'),on=!t.hidden&&t.textContent===b.dataset.tip,side=t.getBoundingClientRect().left>=b.getBoundingClientRect().right;
            b.dispatchEvent(new MouseEvent('mouseout',{bubbles:true}));const off=t.hidden;showView('comp');return on&&side&&off&&b.getAttribute('aria-label')===b.dataset.tip})""")
        check("help: each question mark shows its text beside it and hides it again", len(hp) == 2 and all(hp), hp)
        # The interface is built from Stylist's own tokens. No size is typed by hand in its CSS (lines up to 2px, the
        # rings and layout widths are), and its buttons, fields, menus and dialogs take the component tokens every app gets
        typed = []
        for f in sorted((Path(__file__).resolve().parent.parent / "src" / "css").glob("*.css")):
            if f.name[:2] not in ("00", "01", "03", "04", "05", "07", "08", "09"):
                continue
            css = re.sub(r"/\*.*?\*/", "", f.read_text(encoding="utf-8"), flags=re.S)
            for sel, body in re.findall(r"([^{}]+)\{([^{}]*)\}", css):
                if f.name[:2] in ("04", "05", "07") and not re.match(r"\s*\.(toks|cus) ", sel):
                    continue  # the samples' own parts
                for d in body.split(";"):
                    k, _, v = d.partition(":")
                    if re.match(r"(padding|margin|gap|row-gap|column-gap|font|font-size|border-radius)", k.strip()) and re.search(r"(?<![\w.-])-?([2-9]|\d{2,})(\.\d+)?px", v):
                        typed.append(f"{f.name}: {sel.strip()} {d.strip()}"[:110])
        check("interface: no size typed by hand, spacing, text and corners come from tokens", not typed, typed[:12])
        own = await pg.evaluate("""()=>{const r=document.documentElement,P={'--button-border-neutral-enabled':['borderTopColor','.btn:not(.pri):not(.danger),.ctiles button:not([aria-pressed="true"]),.wtiles button:not([aria-pressed="true"]),.rv-nav,.tb-mode'],
            '--button-area-main-action-enabled':['backgroundColor','.btn.pri:not(.idle)'],'--button-area-destructive-enabled':['backgroundColor','.btn.danger'],'--field-border-neutral-enabled':['borderTopColor','.unitf,.fbtn,.libbtn,.bbtn,.fpop input,.st-in,.st-f input,.ghsteps input'],
            '--overlay-area-neutral-enabled':['backgroundColor','.amlist,.fpop,.xcard'],'--radius-button':['borderTopLeftRadius','.btn:not(.split>.btn+.btn),.modebtn'],'--radius-field':['borderTopLeftRadius','.unitf,.fbtn,.libbtn,.bbtn,.st-in'],'--radius-dialog':['borderTopLeftRadius','.xcard'],'--control-md':['height','.btn,.unitf,.fbtn,.libbtn,.bbtn,.st-in,.modebtn']};
            const out=[];let n=0;for(const [t,[p,q]] of Object.entries(P)){const want=/radius|control/.test(t)?'37px':'rgb(1, 2, 3)';r.style.setProperty(t,want);
              document.querySelectorAll(q).forEach(e=>{if(e.closest('.pv,.smp'))return;n++;e.style.transition='none';const v=getComputedStyle(e)[p];if(v!==want)out.push(t+' '+(e.id||e.className)+' '+v);e.style.transition=''});r.style.removeProperty(t)}
            return {n,out}}""")
        check("interface: buttons, fields, menus and dialogs follow the component tokens", own["n"] > 100 and not own["out"], [own["n"], own["out"][:12]])
        # An inverse section has exactly the other mode's values, app tokens included, in every export; a page
        # without one is untouched, and only the one sample card is marked
        bad, seen = [], 0
        for l, css in (await pg.evaluate("()=>Object.fromEntries(['css','shadcn','radix'].map(l=>[l,coreCSS(l)+'\\n'+appCSS(l)]))")).items():
            names = sorted(set(re.findall(r"^\s*(--[\w-]+)\s*:", css, re.M)))
            css = re.sub(r"@import[^;]*;|@custom-variant[^;]*;", "", css).replace("@theme inline", ".x")
            async def read(attr, body, scheme="light"):
                q = await browser.new_page(color_scheme=scheme)
                await q.set_content(f"<!doctype html><html {attr}><style>{css}</style><body>{body}")
                r = await q.evaluate("ns=>{const c=getComputedStyle(document.querySelector('#s'));return ns.map(n=>c.getPropertyValue(n).trim())}", names)
                await q.close()
                return r
            at, g = "data-theme" if l == "css" else "class", "data-accent-color=gray"
            page = {m: await read(f"{at}={m}", f'<div id=s {g} class="radix-themes">') for m in ("light", "dark")}
            for m, other in (("light", "dark"), ("dark", "light")):
                sec = f'<div {g} class="radix-themes"><div id=s {g} class="radix-themes {other}">' if l == "radix" else f"<div id=s {at}=inverse>"
                runs = [await read(f"{at}={m}", sec)] + ([await read("", sec, m)] if l == "css" else [])
                for r in runs:
                    seen += 1
                    bad += [f"{l} on {m}: {n}" for n, x, y in zip(names, r, page[other]) if x != y]
            bad += [f"{l}: light and dark the same"] if page["light"] == page["dark"] else []
        marked = await pg.evaluate("document.querySelectorAll('.inv,[data-theme=\"inverse\"],.inverse').length")
        check("inverse sections: every token takes the other mode's value in Plain CSS, shadcn and Radix; only a marked section does", not bad and seen == 8 and marked == 1, [seen, marked, bad[:8]])
        # the samples' gaps and paddings follow Spacing (only the 2 and 4px insets that nested corners are worked out from are fixed)
        fixed = []
        for name in ("04-gallery.css", "05-motion-view.css", "06-brand-view.css"):
            css = re.sub(r"/\*.*?\*/", "", (Path(__file__).resolve().parent.parent / "src" / "css" / name).read_text(encoding="utf-8"), flags=re.S)
            for sel, body in re.findall(r"([^{}]+)\{([^{}]*)\}", css):
                if sel.strip() in (".k-seg", ".k-menu", ".k-menu hr", ".k-tip::after", ".k-sel svg"):
                    continue
                for d in body.split(";"):
                    if re.match(r"\s*(padding|margin|gap|row-gap|column-gap)[a-z-]*:", d) and re.search(r"(?<![\w.,-])-?([2-9]|\d{2,})px", re.sub(r"calc\((?:[^()]|\([^()]*\))*\)", "", d)):
                        fixed.append(f"{name}: {sel.strip()} {d.strip()}"[:110])
        lst = await pg.evaluate("""()=>{const keep=S.unit,out=[];showView('comp');for(const v of [2,4,6]){S.unit=v;apply();const l=document.querySelector('#vComp .k-list:not(.plain)'),m=parseFloat(getComputedStyle(l).marginLeft),p=parseFloat(getComputedStyle(l.querySelector('.k-li')).paddingLeft);
              out.push([m+p,parseFloat(getComputedStyle(document.querySelector('#vComp .k-input')).paddingLeft)])}S.unit=keep;apply();return out}""")
        check("samples: gaps and paddings follow Spacing, list rows stay in line with their card", not fixed and all(x[0] == 0 for x in lst) and lst[0][1] < lst[1][1] < lst[2][1], [fixed[:10], lst])
        check("interface: every number field shows its whole value", pr["seen"] >= 15 and not pr["cut"], pr["cut"])
        check("interface: buttons, fields, switches and dialogs share one control height", pr["md"] == 30 and all(h == pr["md"] for v in pr["hs"].values() for h in v), pr["hs"])
        check("interface: icon tabs stay inside the panel, every part opens at the same place beside it", pr["tabs"][0] and max(pr["lefts"].values()) - min(pr["lefts"].values()) < 1, [pr["tabs"], pr["lefts"]])

        # 1. The page loads and is called Stylist everywhere
        r = await pg.evaluate("({title:document.title,h1:document.querySelector('h1').textContent})")
        check("loads as Stylist", r["title"] == "Stylist" and r["h1"] == "Stylist", r)

        # 2. Export → open the same files: nothing to review, for each library
        rt = await pg.evaluate("""async()=>{const o={};for(const tg of ['css','shadcn','radix']){
            S={...DEFAULTS,radius:12,track:{base:0.01}};apply();const pk=buildPackage(tg);
            await openFiles(pk.files.map(f=>new File([f.text],f.name.split('/').pop())));
            o[tg]={review:APP.review.length,radius:S.radius,track:trackOf().base,names:pk.files.map(f=>f.name)}}return o}""")
        for tg, v in rt.items():
            check(f"round trip {tg}", v["review"] == 0 and v["radius"] == 12 and v["track"] == 0.01, v)
        check("package file names", {"stylist.json", "stylist-theme.css", "app-tokens.css"} <= set(rt["css"]["names"]), rt["css"]["names"])

        # 3. The sample app (tests/sample-app: a real package from the current version) opens with nothing to review
        sa = Path(__file__).resolve().parent / "sample-app"
        files = [[f.name, f.read_text(encoding="utf-8")] for f in sorted(sa.iterdir())]
        v = await pg.evaluate("""async(files)=>{S={...DEFAULTS};apply();await openFiles(files.map(([n,t])=>new File([t],n)));
            return {review:APP.review.length,radius:S.radius,track:trackOf().base}}""", files)
        check("opens the sample app", v["review"] == 0 and v["radius"] == 12 and v["track"] == 0.01, v)

        # 5. Letter spacing reaches every library's export
        ls = await pg.evaluate("""()=>{S={...DEFAULTS,track:{base:0.02}};apply();
            return {css:/--tracking-normal: 0.02em/.test(coreCSS('css'))&&!/--tracking: /.test(coreCSS('css')),shadcn:/--tracking-wide: 0.045em/.test(coreCSS('shadcn')),radix:/--default-letter-spacing: 0.02em/.test(coreCSS('radix'))}}""")
        check("letter spacing exported", all(ls.values()), ls)

        # 5b. Black accent: Vivid = the neutrals' darkest step, Muted stops at the last grey where the text on it
        # reads at 4.5:1 (white in light mode; the darkest neutral on near-white in dark mode), for cool, grey and warm neutrals
        bk = await pg.evaluate("""()=>{const yv=v=>{const o=toOK(v);return Y(o[0],o[1],o[2])},o={};
            for(const warm of [0,50,100]){S={...DEFAULTS,accent:'black',warm,sat:10};apply();
              const l=roles('light'),d=roles('dark'),gl=grayScale(false),gd=grayScale(true),rl=blackRange(false,gl),rd=blackRange(true,gd);
              const lighter=r=>cr(Y(+(r.floor+(r.Lv>r.floor?-.001:.001)).toFixed(3),r.C,r.h),r.onY);
              S={...S,sat:100};apply();const lv=roles('light'),dv=roles('dark');
              o[warm]={floorL:cr(yv(l.accent),yv(l.onAccent)),floorD:cr(yv(d.accent),yv(d.onAccent)),onL:l.onAccent,onD:d.onAccent===gd.css[0],
                tightL:lighter(rl)<4.5,tightD:lighter(rd)<4.5,vividL:lv.accent===gl.css[11],vividD:dv.accent===gd.css[11],
                warmBlack:toOK(lv.accent)[2],chroma:toOK(lv.accent)[1]}}
            return o}""")
        check("black accent: Muted stops at 4.5:1 in light and dark", all(v["floorL"] >= 4.5 and v["floorD"] >= 4.5 and v["tightL"] and v["tightD"] and v["onL"] == "#ffffff" and v["onD"] for v in bk.values()), bk)
        check("black accent: Vivid is the neutrals' darkest step (warm app, warm black)", all(v["vividL"] and v["vividD"] for v in bk.values()) and bk["50"]["chroma"] == 0 and abs(bk["100"]["warmBlack"] - 75) < 1, bk)
        bx = await pg.evaluate("""async()=>{S={...DEFAULTS,accent:'black',sat:60,warm:70,radius:12,track:{base:0.01}};apply();const l=roles('light'),d=roles('dark'),o={};
            const v=(css,sel,n)=>{const m=css.split(sel+' {')[1];return m&&(m.split('}')[0].match(new RegExp('--'+n+': ([^;]+);'))||[])[1]};
            const css=coreCSS('css'),sh=coreCSS('shadcn'),rx=coreCSS('radix');
            // names point at tokens with var(), so compare the worked-out colours
            const H=x=>hx(toRGB(x)),rc=resolveSnap(parseCSS(css)),rs=resolveSnap(parseCSS(sh));
            o.css=rc.light['button-area-main-action-enabled']===H(l.accent)&&rc.light['button-copy-main-action-enabled']===H(l.onAccent)&&rc.dark['button-area-main-action-enabled']===H(d.accent);
            o.shadcn=rs.light.primary===H(l.accent)&&rs.light['primary-foreground']==='#ffffff'&&rs.dark.primary===H(d.accent)&&rs.dark['primary-foreground']===H(d.onAccent);
            const g9=hx(toRGB(l['gray-9']));
            o.radix=/accentColor="gray"/.test(FMT.radix.note)&&v(rx,RX_BLACK,'accent-9')===hx(toRGB(l.accent))&&v(rx,RX_BLACK,'accent-contrast')==='#ffffff'
              &&v(rx,RX_BLACK_DARK,'accent-9')===hx(toRGB(d.accent))&&v(rx,RX_BLACK_DARK,'accent-contrast')===d.onAccent&&v(rx,RX_LIGHT,'gray-9')===g9&&!/--gray-9: [^;]+;[^]*--gray-9:/.test(rx.split(RT)[0].split(RX_DARK)[0]);
            for(const tg of ['css','shadcn','radix']){const pk=buildPackage(tg);S={...DEFAULTS};apply();
              await openFiles(pk.files.map(f=>new File([f.text],f.name.split('/').pop())));o['rt_'+tg]=APP.review.length===0&&S.accent==='black'&&S.sat===60&&S.fam==='blue';
              S={...DEFAULTS,accent:'black',sat:60,warm:70,radius:12,track:{base:0.01}};apply()}
            return o}""")
        check("black accent exported: Plain CSS, shadcn --primary, Radix accentColor gray", bx["css"] and bx["shadcn"] and bx["radix"], bx)
        check("black accent round trips in every library", bx["rt_css"] and bx["rt_shadcn"] and bx["rt_radix"], bx)
        ui = await pg.evaluate("""()=>{S={...DEFAULTS,fam:'teal'};apply();const sw=$('swatches'),first=sw.firstElementChild,o={first:first.dataset.f,sep:first.nextElementSibling.classList.contains('sep')};
            first.click();o.black=S.accent==='black'&&S.fam==='teal'&&first.getAttribute('aria-pressed')==='true'&&isBlack()&&$('sat').classList.contains('blk')&&/gradient/.test($('sat').style.getPropertyValue('--trk'));
            sw.querySelector('[data-f="teal"]').click();o.back=S.accent==='hue'&&S.fam==='teal'&&!$('sat').classList.contains('blk');return o}""")
        check("black swatch first, set apart; picking a hue again brings it back", ui["first"] == "black" and ui["sep"] and ui["black"] and ui["back"], ui)

        # 5c. Support from neutrals: stronger shades of the greys, its text roles at 4.5:1 or more in light and
        # dark for cool, grey and warm neutrals; Harmony keeps working exactly and comes back unchanged after a switch
        sn = await pg.evaluate("""()=>{const yv=v=>v==='#ffffff'?1:(o=>Y(o[0],o[1],o[2]))(toOK(v)),o={};
            for(const warm of [0,50,100])for(const accent of ['hue','black'])for(const m of ['light','dark']){S={...DEFAULTS,support:'neutrals',accent,warm};apply();const c=roles(m),g=grayScale(m==='dark');
              o[m+warm+accent]={on:Math.min(cr(yv(c['support-9']),yv(c.onSupport)),cr(yv(c['support-10']),yv(c.onSupport))),
                text:Math.min(...[c.page,c.card,c['support-3'],c['support-5']].map(b=>cr(yv(c['support-11']),yv(b)))),
                shades:c['support-3']===g.css[3]&&c['support-5']===g.css[5]&&c['support-12']===g.css[11]&&c['support-1']===g.css[0]}}
            return o}""")
        check("support from neutrals: text roles at 4.5:1 in light and dark", all(v["on"] >= 4.5 and v["text"] >= 4.5 for v in sn.values()), {k: (round(v["on"], 2), round(v["text"], 2)) for k, v in sn.items()})
        check("support from neutrals: shades of the greys, a step stronger", all(v["shades"] for v in sn.values()), sn)
        sx = await pg.evaluate("""async()=>{const set={...DEFAULTS,support:'neutrals',fam:'teal',sat:80,warm:70,radius:12,track:{base:0.01}};S={...set};apply();const l=derive('light'),d=derive('dark'),o={};
            const v=(css,sel,n)=>{const m=css.split(sel+' {')[1];return m&&(m.split('}')[0].match(new RegExp('--'+n+': ([^;]+);'))||[])[1]};
            const css=coreCSS('css'),sh=coreCSS('shadcn'),rx=coreCSS('radix'),{s:rn}=radixNames();
            o.css=v(css,':root','support-9')===l['support-9']&&v(css,':root','support-11')===l['support-11']&&v(css,INV.css.dark,'support-9')===d['support-9'];
            o.shadcn=v(sh,':root','secondary')==='var(--support-5)'&&v(sh,':root','secondary-foreground')==='var(--support-11)'&&v(sh,':root','accent')==='var(--area-secondary-action-soft)'
              &&(r=>r.dark.secondary===hx(toRGB(d['support-5']))&&r.dark.accent===hx(toRGB(d['support-3'])))(resolveSnap(parseCSS(sh)));
            o.radix=v(rx,RX_LIGHT,rn+'-9')===hx(toRGB(l['support-9']))&&v(rx,RX_DARK,rn+'-9')===hx(toRGB(d['support-9']))&&v(rx,RX_LIGHT,rn+'-contrast')==='#ffffff'&&/Support from neutrals/.test(FMT.radix.note);
            for(const tg of ['css','shadcn','radix']){const pk=buildPackage(tg);S={...DEFAULTS};apply();
              await openFiles(pk.files.map(f=>new File([f.text],f.name.split('/').pop())));o['rt_'+tg]=APP.review.length===0&&S.support==='neutrals'&&S.sup==='analogous';S={...set};apply()}
            // Harmony: shadcn as before, and switching to neutrals and back changes nothing, a custom support colour included
            const hm={};for(const sup of Object.keys(SUP)){S={...DEFAULTS,support:'harmony',fam:'blue',sat:70,warm:40,sup,supFam:sup==='custom'?'lime':null};apply();
              const a=JSON.stringify([derive('light'),derive('dark'),coreCSS('shadcn'),coreCSS('radix')]),c0=derive('light');
              $('supFrom').querySelector('[data-v=neutrals]').click();const n=derive('light')['support-9'];$('supFrom').querySelector('[data-v=harmony]').click();
              hm[sup]=a===JSON.stringify([derive('light'),derive('dark'),coreCSS('shadcn'),coreCSS('radix')])&&n!==c0['support-9']&&v(coreCSS('shadcn'),':root','secondary')==='var(--area-page)'&&v(coreCSS('shadcn'),':root','accent')==='var(--area-neutral-subdued)'&&S.sup===sup}
            o.harmony=hm;o.ui=(()=>{S={...DEFAULTS,support:'neutrals'};apply();const a=!$('supN').hidden&&$('supHarm').hidden&&$('supN').querySelectorAll('i').length===4&&fromNeutrals();
              S={...S,support:'harmony'};apply();return a&&$('supN').hidden&&!$('supHarm').hidden})();
            return o}""")
        check("support from neutrals exported: Plain CSS, shadcn --secondary/--accent, Radix support scale", sx["css"] and sx["shadcn"] and sx["radix"], sx)
        check("support from neutrals round trips in every library", sx["rt_css"] and sx["rt_shadcn"] and sx["rt_radix"], sx)
        check("harmonies unchanged, and unchanged after switching to neutrals and back", all(sx["harmony"].values()), sx["harmony"])
        check("support switch shows the neutral shades or the harmony controls", sx["ui"], sx["ui"])

        # 5d. One set of defaults, no colour themes: every saved setting has a default; the colour tab is Accent,
        # Neutrals, Support and Containers with no theme picker
        dt = await pg.evaluate("""()=>({missing:RECIPE_KEYS.filter(k=>!(k in DEFAULTS)),themes:typeof THEMES,picker:!!document.getElementById('preBtn'),
            col:[...document.querySelectorAll('aside .grp[data-tab=col] h2')].map(h=>h.firstChild.textContent.trim()),id:RECIPE_KEYS.includes('id')})""")
        check("defaults cover every setting; no colour themes", not dt["missing"] and dt["themes"] == "undefined" and not dt["picker"] and not dt["id"], dt)
        check("colour tab: Accent, Neutrals, Support, Containers, Focus", dt["col"] == ["Accent", "Neutrals", "Support", "Containers", "Focus"], dt["col"])

        # 5e. Focus is a soft ring: the main-action button's shade at 50%, black included, in light and dark, and a focused field keeps its own edge (a second dark line filled the gap and made the ring look solid)
        fb = await pg.evaluate("""()=>{const keep={...S},bad=[];for(const a of ['black','hue'])for(const m of ['light','dark']){S.accent=a;S.focus={...FOCUS_DEFAULT};const c=roles(m);if(c.focus!==`color-mix(in oklab, ${c.accent} 50%, transparent)`)bad.push(a+' '+m+' '+c.focus)}
            Object.assign(S,keep);apply();const i=document.querySelector('.k-input.is-focus'),e=getComputedStyle(i).borderTopColor;i.classList.remove('is-focus');const r=getComputedStyle(i).borderTopColor;i.classList.add('is-focus');
            return {bad,edge:e===r,bar:!!document.querySelector('.warm')}}""")
        check("focus: the main-action button's shade at 50%, and a field keeps its own edge inside the gap", not fb["bad"] and fb["edge"] and not fb["bar"], fb)

        # shadcn draws its ring at half of --ring, 3px and touching the edge: --ring is written at twice the strength, so the app gets what the samples show
        sr = await pg.evaluate("""()=>{const k=S.focus,t=APP.target;S.focus={...FOCUS_DEFAULT};APP.target='shadcn';apply();const css=coreCSS('shadcn'),c=derive(mode),o={ring:css.includes('--ring: '+roles('light').accent+';'),own:/--focus-ring:[^;]*var\\(--ring\\) 50%/.test(css)||css.includes('--focus-ring: 0 0 #0000'),f:effFocus()};S.focus=k;APP.target=t;apply();return o}""")
        check("focus in shadcn: --ring is solid at 50%, 3px, no gap", sr["ring"] and sr["own"] and sr["f"]["off"] == 0 and sr["f"]["w"] == 3, sr)
        # Stylist's own ring keeps a 2px gap
        own_css = (Path(__file__).resolve().parent.parent / "stylist-theme.css").read_text()
        check("focus: Stylist's own ring sits 2px out", "--focus-offset: 2px;" in own_css and "--focus-offset: 1px;" not in own_css)

        # 5f. Status colours: destructive, warning, success and info are readable in light and dark, whatever the accent
        sc = await pg.evaluate("""()=>{const keep={...S},bad=[],yv=v=>{const m=v.match(/oklch\\(([\\d.]+) ([\\d.]+) ([\\d.]+)/);return m?Y(+m[1],+m[2],+m[3]):(v==='#ffffff'?1:0)};
            for(const acc of [{accent:'black'},{accent:'hue',fam:'teal',sat:30}])for(const m of ['light','dark']){S={...DEFAULTS,...acc};const g=grayScale(m==='dark'),c=roles(m);
              for(const [n,f] of Object.entries(STATUS)){const on=n==='destructive'?null:valueOf(c,`icon-${n}-contrasted`);
                if(on&&(cr(yv(c[f+'-9']),yv(on))<4.5||cr(yv(c[f+'-10']),yv(on))<4.5))bad.push(m+' '+n+' on');
                if(Math.min(cr(yv(c[f+'-11']),g.Y[0]),cr(yv(c[f+'-11']),g.Y[1]),cr(yv(c[f+'-11']),yv(c[f+'-3'])))<4.5)bad.push(m+' '+n+' step 11')}}
            S=keep;apply();return bad}""")
        check("status colours: destructive, warning, success and info, readable in light and dark", not sc, sc)

        sm = await pg.evaluate("()=>[derive('light')['scrim-area-neutral-enabled'],derive('dark')['scrim-area-neutral-enabled'],getComputedStyle(document.querySelector('.pv .scrim')||document.body).backgroundColor]")
        check("scrim: black at 70% in light and dark, used by the preview's dialog", sm[0] == sm[1] == "oklch(0 0 0 / 0.7)", sm)

        # 6. Every swatch in the Tokens view copies as a hex code
        hx = await pg.evaluate("""()=>{showView('tok');const bad=[...document.querySelectorAll('#tokBody [data-copy]')].map(e=>colorHex(e.dataset.copy)).filter(h=>!/^#[0-9a-f]{6}([0-9a-f]{2})?$/.test(h));
            return {n:document.querySelectorAll('#tokBody [data-copy]').length,bad:bad.length}}""")
        check("swatches copy as hex", hx["n"] > 50 and hx["bad"] == 0, hx)

        # 6a. "Used by" names only real components (no gallery helpers like hrow/hlab), and the Custom view has no Usage card
        ub = await pg.evaluate("""()=>{showView('tok');const names=new Set(Object.values(KNAME)),cu=coreUsage(),odd=[...new Set(Object.values(cu).flatMap(s=>[...s]))].filter(n=>!names.has(n));
            const el=document.querySelector('#tokBody [data-name="--button-area-main-action-hovered"]');showUse(el);const foot=el.closest('.t-card').querySelector('.t-use').innerText;
            showView('cus');const usage=[...document.querySelectorAll('#cusBody h4')].some(h=>h.textContent==='Usage');showView('comp');
            return {odd,foot,usage,accent:[...(cu['button-area-main-action-enabled']||[])]}}""")
        check("used by: real components only, shown in Tokens", not ub["odd"] and "Button" in ub["foot"] and "--button-area-main-action-hovered" in ub["foot"] and "Button" in ub["accent"] and not ub["usage"], ub)
        cv = await pg.evaluate("""()=>{const t=tokens(),o=refOptions('area-page');return {sel:/value="area-page" selected/.test(o),cmp:o.includes('value="button-area-main-action-enabled"'),dark:resolveApp({ref:'area-page'},'dark',t.dark),light:resolveApp({ref:'button-area-main-action-enabled'},'light',t.light)}}""")
        check("custom tokens can point at any named token: listed, selected, and their swatches follow to each mode's value", cv["sel"] and cv["cmp"] and not cv["dark"].startswith("var(") and not cv["light"].startswith("var("), cv)
        xp = await pg.evaluate("""()=>{S={...DEFAULTS,accent:'hue',fam:'teal',sat:60};apply();const o={};
            for(const tg of ['css','shadcn','radix']){const css=coreCSS(tg),names=new Set([...css.matchAll(/--([\\w-]+):/g)].map(m=>m[1]));
              o[tg]={own:names.has('bar-inset')&&names.has('bar-gap')&&names.has('control-md')&&names.has('tracking-normal'),
                undef:[...new Set([...css.matchAll(/var\\(--([\\w-]+)\\)/g)].map(m=>m[1]))].filter(n=>!names.has(n)&&!/^(radix|color|accent|gray|focus|font|letter|space|radius|cursor|shadow|scaling|default)/.test(n))}}
            S={...DEFAULTS};apply();return o}""")
        check("exports: bar, control and tracking tokens are in every one, and nothing points at an undefined token", all(x["own"] and not x["undef"] for x in xp.values()), xp)
        al = await pg.evaluate("""()=>{const o={};for(const cs of [{},{accent:'hue',fam:'teal',sat:60}]){S={...DEFAULTS,...cs};apply();for(const m of ['light','dark']){const c=derive(m),bg=toRGB(c['gray-1']);let worst=0;const solid=[];
              for(const f of ['gray','accent','support','red','amber','green','sky'])for(let i=1;i<=12;i++){const h=c[f+'-a'+i],A=parseInt(h.slice(7,9),16)/255,fg=[1,3,5].map(k=>parseInt(h.slice(k,k+2),16)/255),t=toRGB(c[f+'-'+i]);
                worst=Math.max(worst,...fg.map((v,k)=>Math.abs(bg[k]+(v-bg[k])*A-t[k])*255));if(i<=6&&A>=0.999)solid.push(f+'-a'+i)}
              o[(cs.fam||'default')+' '+m]={worst:+worst.toFixed(2),solid}}}S={...DEFAULTS};apply();return o}""")
        check("see-through steps land within 2/255 of their solid step, and steps 1-6 are never solid", all(x["worst"] <= 2.01 and not x["solid"] for x in al.values()), al)
        tw = await pg.evaluate("""()=>{const css=coreCSS('shadcn'),th=css.split('@theme inline {')[1].split('}')[0],ln=th.split('\\n').map(x=>x.trim()).filter(Boolean);
            return {first:ln[0],bg:/--color-background: var\\(--background\\);/.test(th),side:/--color-sidebar: var\\(--sidebar\\);/.test(th)&&/--sidebar: var\\(--area-page\\);/.test(css),white:/--color-white: #ffffff;/.test(th),black:/--color-black: #000000;/.test(th),red:/--color-red-/.test(th)}}""")
        check("shadcn: Tailwind's palette is off (--color-*: initial first), shadcn's colour names, sidebar, white and black come back", tw["first"] == "--color-*: initial;" and tw["bg"] and tw["side"] and tw["white"] and tw["black"] and not tw["red"], tw)
        import importlib.util, tempfile
        spec = importlib.util.spec_from_file_location("stylist_export", Path(__file__).resolve().parent.parent / "export.py"); ex = importlib.util.module_from_spec(spec); spec.loader.exec_module(ex)
        with tempfile.TemporaryDirectory() as td:
            tdp = Path(td); (tdp / "src").mkdir(); (tdp / "src" / "Card.tsx").write_text('<div className="bg-red-500 hover:text-sky-700/50 bg-background text-white">\n<p style={{color:"var(--gray-3)"}} className="bg-(--amber-a4) bg-(--area-surface)"/>\n')
            (tdp / "app-tokens.css").write_text(":root{--fill:var(--gray-3)}")
            twh, prh = ex.tailwind_palette_in_code(tdp), ex.primitives_in_code(tdp)
        check("export.py lists Tailwind palette classes and primitives in the app's code, not shadcn's names or app-tokens.css", [h.split(":")[0] for h in twh] == ["bg-red-500", "hover"] and len(twh) == 2 and sorted(h.split(":")[0] for h in prh) == ["--amber-a4", "--gray-3"], (twh, prh))

        # 6b. "Copy setup for Claude" carries the full recipe, and export.py turns it into the files
        import shutil, subprocess, tempfile
        root = Path(__file__).resolve().parent.parent
        fx_files = [[f.name, f.read_text()] for f in sorted((root / "tests" / "sample-app").iterdir()) if f.is_file()]
        setup = await pg.evaluate("""async(fs)=>{localStorage.clear();APP=appDefault();S={...DEFAULTS};apply();await openFiles(fs.map(([n,t])=>new File([t],n)));
            S={...S,radius:16,fam:'teal'};APP.name='Fixture';APP.target='css';apply();return setupText()}""", fx_files)
        block = json.loads(setup[setup.index("{"):setup.rindex("}") + 1])
        keys = await pg.evaluate("RECIPE_KEYS.map(k=>SETTING_NAMES[k]||k)")
        check("copy setup is a full recipe", set(keys) <= set(block["settings"]) and block["settings"]["radius"] == 16, list(block)[:6])
        code_names = {"dens", "warm", "tint", "fam", "sat", "sup", "supFam", "sh", "h", "track", "shStr", "shSoft"}
        check("setups use plain setting names, none of the code's short ones", not (code_names & set(block["settings"])) and not (code_names & set((block["settings"].get("appStyle") or {}))), sorted(block["settings"]))
        steps = await pg.evaluate("$('copy').textContent")
        apply_md = (Path(__file__).resolve().parent.parent / "APPLY.md").read_text()
        check("setup is short and points to APPLY.md", "Send to agent" in steps and setup.startswith("Apply this Stylist setup to Fixture.") and "blob/main/APPLY.md" in setup and len(setup) < 2500 and "Claude" not in setup
              and all(w in apply_md for w in ("export.py", "Exit code 2", "First time", "upgrade Stylist", "Removed in Stylist")), {"chars": len(setup), "start": setup[:60]})
        with tempfile.TemporaryDirectory() as tmp:
            app = Path(tmp) / "app"
            shutil.copytree(root / "tests" / "sample-app", app)
            (Path(tmp) / "setup.txt").write_text(setup)
            r1 = subprocess.run([sys.executable, str(root / "export.py"), str(app), str(Path(tmp) / "setup.txt")], capture_output=True, text=True)
            theme = (app / "stylist-theme.css").read_text() if (app / "stylist-theme.css").exists() else ""
            check("export.py applies a setup", r1.returncode == 0 and "--radius-lg: 16px" in theme and "--radius-lg: 12px → 16px" in r1.stdout, r1.stdout[-300:] + r1.stderr[-300:])
            r2 = subprocess.run([sys.executable, str(root / "export.py"), str(app)], capture_output=True, text=True)
            check("export.py again: nothing changes", r2.returncode == 0 and "No token values changed" in r2.stdout, r2.stdout[-200:])
            (app / "stylist-theme.css").write_text(theme.replace("--radius-lg: 16px", "--radius-lg: 10px"))
            r3 = subprocess.run([sys.executable, str(root / "export.py"), str(app), str(Path(tmp) / "setup.txt")], capture_output=True, text=True)
            check("export.py stops on hand edits", r3.returncode == 2 and "radius-lg" in r3.stdout, r3.stdout[-200:])
            # load first: a setup made from Stylist's defaults, or from an older copy of the app's style, stops before writing
            app2 = Path(tmp) / "app2"
            shutil.copytree(root / "tests" / "sample-app", app2)
            def ex(a, text):
                (Path(tmp) / "s.md").write_text(text)
                return subprocess.run([sys.executable, str(root / "export.py"), str(a), str(Path(tmp) / "s.md")], capture_output=True, text=True)
            before = (app2 / "stylist.json").read_text()
            cold = await pg.evaluate("()=>{localStorage.clear();APP=appDefault();S={...DEFAULTS,radius:16};apply();return setupText()}")
            rc = ex(app2, cold)
            check("load first: a setup made without loading the app stops", rc.returncode == 2 and "Load it in Stylist first" in rc.stdout and (app2 / "stylist.json").read_text() == before, rc.stdout[-200:])
            first = ex(app2, setup)
            again = await pg.evaluate("""async(fs)=>{localStorage.clear();APP=appDefault();S={...DEFAULTS};apply();await openFiles(fs.map(([n,t])=>new File([t],n)));
                S={...S,radius:16,fam:'teal'};APP.name='Fixture';APP.target='css';apply();setupText();markSent();S={...S,radius:8};apply();return setupText()}""", fx_files)
            r6 = ex(app2, again)
            check("load first: a second setup from the same session still applies", first.returncode == 0 and r6.returncode == 0 and "--radius-lg: 16px → 8px" in r6.stdout, (first.stdout[-150:], r6.stdout[-200:], r6.stderr[-200:]))
            j = json.loads((app2 / "stylist.json").read_text()); j["settings"]["radius"] = 20
            (app2 / "stylist.json").write_text(json.dumps(j, indent=2))
            r7 = ex(app2, again)
            check("load first: the app changed since loading stops", r7.returncode == 2 and "changed since it was loaded" in r7.stdout, r7.stdout[-200:])
            # fonts come with the theme; an app's own Google Fonts link is pointed out
            th = (app2 / "stylist-theme.css").read_text()
            (app2 / "index.html").write_text('<link href="https://fonts.googleapis.com/css2?family=IBM+Plex+Mono&display=swap" rel="stylesheet">\n')
            r8 = subprocess.run([sys.executable, str(root / "export.py"), str(app2)], capture_output=True, text=True)
            imp = await pg.evaluate("()=>{S={...S,ui:'Inter',mono:'Reddit Mono'};apply();return ['css','shadcn','radix'].map(t=>coreCSS(t).split('\\n').slice(0,3).join(' '))}")
            check("fonts load from the theme; the app's own link is listed", '@import url("https://fonts.googleapis.com/css?family=' in th and r8.returncode == 0 and "index.html:1" in r8.stdout and "lists none" not in r8.stdout
                  and all("family=Inter:400,500,600|Reddit+Mono:400,500,600" in x for x in imp), (th[:200], r8.stdout[-200:], [x[:160] for x in imp]))
            # first time: an app folder with no Stylist files gets the whole package from a setup
            new = Path(tmp) / "new-app"
            new.mkdir()
            (new / "index.html").write_text("<!doctype html><title>New</title>")
            r4 = subprocess.run([sys.executable, str(root / "export.py"), str(new), str(Path(tmp) / "setup.txt")], capture_output=True, text=True)
            added = sorted(p.name for p in new.iterdir())
            check("export.py styles a new app", r4.returncode == 0 and {"stylist.json", "stylist-theme.css", "app-tokens.css"} <= set(added) and "First time" in r4.stdout and "fill components.json" in r4.stdout and "--radius-lg: 16px" in (new / "stylist-theme.css").read_text(), added)
            r5 = subprocess.run([sys.executable, str(root / "export.py"), str(new)], capture_output=True, text=True)
            check("export.py on the new app again: nothing changes", r5.returncode == 0 and "No token values changed" in r5.stdout, r5.stdout[-200:] + r5.stderr[-200:])
            agents = (new / "AGENTS.md").read_text() if (new / "AGENTS.md").exists() else ""
            check("new app gets the AI instructions", agents.count("<!-- stylist:start -->") == 1 and "upgrade Stylist" in agents and (new / "CLAUDE.md").read_text().strip() == "@AGENTS.md", agents[:120])
            # stale instructions between the markers are refreshed; files explaining Stylist their own way are left alone
            (new / "AGENTS.md").write_text("# Mine\n\nKeep this.\n\n<!-- stylist:start -->\nold text\n<!-- stylist:end -->\n")
            subprocess.run([sys.executable, str(root / "export.py"), str(new)], capture_output=True, text=True)
            refreshed = (new / "AGENTS.md").read_text()
            own = Path(tmp) / "own"
            shutil.copytree(root / "tests" / "sample-app", own)
            (own / "CLAUDE.md").write_text("# Notes\n\n## Restyling with Stylist\nOur own steps.\n")
            subprocess.run([sys.executable, str(root / "export.py"), str(own)], capture_output=True, text=True)
            check("AI instructions stay current, own notes untouched", "Keep this." in refreshed and "old text" not in refreshed and refreshed.count("<!-- stylist:start -->") == 1 and "upgrade Stylist" in refreshed
                  and (own / "CLAUDE.md").read_text() == "# Notes\n\n## Restyling with Stylist\nOur own steps.\n" and not (own / "AGENTS.md").exists(), refreshed[:160])
            empty = Path(tmp) / "empty"
            empty.mkdir()
            r6 = subprocess.run([sys.executable, str(root / "export.py"), str(empty)], capture_output=True, text=True)
            check("export.py asks for a setup on a new app", r6.returncode == 1 and "first time" in r6.stderr, r6.stderr[-200:])

        # Task rows (15-task-rows.js): a mark per status, the running row opens by itself, a click sticks, nothing jumps,
        # and the status colours come from Stylist's own app tokens, so they change with dark mode
        tr = await pg.evaluate("""async()=>{const ol=document.createElement('ol');ol.style.width='420px';document.body.append(ol);
          const rows=s=>[{key:'a',label:'Read',status:'done',details:[{label:'Files',meta:3}]},
            {key:'b',label:'Match',amount:'7 changes',status:s,step:2,details:[{label:'Places',meta:12},{label:'Last news',ago:Date.now()-30000}]},
            {key:'c',label:'Review',status:'waiting',step:3},
            {key:'d',label:'Push',status:'failed',step:4,pill:{text:'Can’t reach GitHub',tone:'destructive',retry:true},details:[{label:'Trying again'}]}];
          const wait=()=>new Promise(r=>setTimeout(r,400)),li=k=>ol.querySelector(`[data-key=${k}]`),hd=k=>li(k).querySelector('.tr-head');
          taskRows(ol,rows('running'));await wait();
          const o={marks:[...ol.children].map(x=>{const m=x.querySelector('.tr-mark');return x.dataset.st+':'+(m.querySelector('.tr-badge.ok')?'ok':m.querySelector('.tr-badge.bad')?'bad':m.querySelector('.tr-ring.on')?'spin':m.querySelector('.tr-ring')?'ring':'?')+':'+(m.querySelector('b')?.textContent||'')}),
            pills:[...ol.children].map(x=>{const p=x.querySelector('.tr-pill');return p.hidden?'':p.textContent+'/'+p.dataset.tone}),
            open:[...ol.children].map(x=>x.hasAttribute('data-open')),waitingBtn:hd('c').disabled,ago:li('b').querySelector('[data-ago]').textContent};
          const h0=hd('b').getBoundingClientRect().height,t0=hd('c').getBoundingClientRect().top;
          hd('b').click();await wait();o.closedByClick=!li('b').hasAttribute('data-open')&&hd('b').getAttribute('aria-expanded')==='false';
          o.headSame=hd('b').getBoundingClientRect().height===h0;o.below=Math.round(t0-hd('c').getBoundingClientRect().top);
          const same=li('b');taskRows(ol,rows('running'));o.kept=li('b')===same&&!li('b').hasAttribute('data-open');
          taskRows(ol,rows('done'));o.doneNow=li('b').dataset.st==='done'&&li('b').querySelector('.tr-badge.ok')!==null;
          const ok=()=>getComputedStyle(li('a').querySelector('.tr-badge')).backgroundColor,pill=()=>getComputedStyle(li('a').querySelector('.tr-pill')).backgroundColor;
          o.light=[ok(),pill()];document.documentElement.dataset.theme='dark';o.dark=[ok(),pill()];document.documentElement.dataset.theme='light';
          ol.remove();return o}""")
        check("task rows: done, running, waiting and failed marks, each step's number in its ring", tr["marks"] == ["done:ok:", "running:spin:2", "waiting:ring:3", "failed:bad:"]
              and tr["pills"] == ["Done/success", "", "", "Can’t reach GitHub/destructive"] and tr["ago"] == "30 s ago", tr)
        check("task rows: running and failed rows open by themselves, a click closes and sticks, a row with no details can't open",
              tr["open"] == [False, True, False, True] and tr["waitingBtn"] and tr["closedByClick"] and tr["kept"] and tr["doneNow"], tr)
        check("task rows: opening and closing moves no header, only the rows below", tr["headSame"] and tr["below"] > 0, tr)
        check("task rows: status colours from Stylist's own tokens, different in dark mode", all(tr["light"]) and "rgba(0, 0, 0, 0)" not in tr["light"] and tr["light"][0] != tr["dark"][0] and tr["light"][1] != tr["dark"][1], tr)

        check("no page errors (main page)", not errors, errors[:3])
        await pg.close()

        # 6c. Connecting a repo (served here by a fake GitHub): g-ab/cast is public with Stylist files, g-ab/plain is
        # public with none, g-ab/secret is private (readable only with the token "good"); anything else doesn't exist.
        fxd = Path(__file__).resolve().parent / "sample-app"
        sent = []  # (url, Authorization header) of every request to GitHub
        review_branch = {}  # g-ab/plain's stylist-review branch: path -> bytes, filled as the assistant would
        plain_on_stylist = False
        def tiny_png(rgb):  # a 4×3 PNG, enough to stand for a capture
            import struct, zlib
            raw = b"".join(b"\x00" + bytes(rgb) * 4 for _ in range(3))
            chunk = lambda t, d: struct.pack(">I", len(d)) + t + d + struct.pack(">I", zlib.crc32(t + d) & 0xffffffff)
            return b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", struct.pack(">IIBBBBB", 4, 3, 8, 2, 0, 0, 0)) + chunk(b"IDAT", zlib.compress(raw)) + chunk(b"IEND", b"")
        def push(path, data):
            review_branch[".stylist/review/" + path] = data if isinstance(data, bytes) else json.dumps(data).encode()
        cors = {"Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "Authorization, Accept"}
        async def fake_github(route):
            req = route.request
            if req.method == "OPTIONS":
                await route.fulfill(status=204, headers=cors)
                return
            auth = req.headers.get("authorization")
            sent.append((req.url, auth))
            def can_see(repo):
                return repo in ("cast", "plain") or (repo == "secret" and auth == "Bearer good")
            if auth and auth != "Bearer good":
                await route.fulfill(status=401, body="{}", headers=cors)
                return
            if "/compare/" in req.url or "/pulls?" in req.url:  # stylist-review: two commits ahead, no pull request found
                await route.fulfill(json={"ahead_by": 2, "commits": [{"sha": "a"}]} if "/compare/" in req.url else [], headers=cors)
                return
            m = re.match(r"https://raw\.githubusercontent\.com/g-ab/(\w+)/([^/]+)/([^?]+)", req.url)
            if not m:
                a = re.match(r"https://api\.github\.com/repos/g-ab/(\w+)/contents/([^?]+)(?:\?ref=([^&]+))?", req.url)
                m = a and (a.group(1), a.group(3) or "HEAD", a.group(2))
            else:
                m = m.groups()
            if m:
                repo, ref, path = m[0], m[1], m[2]
                body = None
                if can_see(repo) and ref == "stylist-review" and repo == "plain":
                    body = review_branch.get(path)       # what the assistant has pushed so far
                elif can_see(repo) and ref == "HEAD" and (repo in ("cast", "secret") or (repo == "plain" and plain_on_stylist)):
                    f = fxd / path
                    body = f.read_bytes() if f.is_file() else None
                await route.fulfill(status=200 if body is not None else 404, body=body if body is not None else b"", headers=cors)
                return
            m = re.match(r"https://api\.github\.com/repos/g-ab/(\w+)$", req.url)
            await route.fulfill(status=200 if m and can_see(m.group(1)) else 404, json={"default_branch": "main"}, headers=cors)
        gh, gerr = await open_page(browser)
        await gh.route(re.compile(r"https://(raw\.githubusercontent|api\.github)\.com/.*"), fake_github)
        await gh.evaluate("closeApp()")
        await gh.fill("#stRepo", "https://github.com/g-ab/cast")
        await gh.click("#stGhGo")
        await gh.wait_for_timeout(500)
        g1 = await gh.evaluate("({hidden:$('start').hidden&&getComputedStyle($('start')).display==='none'&&document.querySelector('aside').getBoundingClientRect().top<80,src:APP.source,review:APP.review.length,radius:S.radius,track:trackOf().base,last:localStorage.getItem('stylist.gh.v1')})")
        check("connect: Stylist files open the editor", g1["hidden"] and "g-ab/cast" in g1["src"] and g1["review"] == 0 and g1["radius"] == 12 and g1["track"] == 0.01 and "g-ab/cast" in (g1["last"] or ""), g1)
        api = [(u, t) for u, t in sent if "api.github.com" in u]
        check("connect: a public repo's files come without GitHub's API, which is asked once, after, for the default branch's name", len(api) <= 1 and all(u.endswith("/repos/g-ab/cast") and not t for u, t in api) and "raw.github" in sent[0][0], [api, sent[:2]])

        # 6d. Moving an app onto Stylist: g-ab/plain has no Stylist files → the Move onto Stylist screen, which reads
        # the assistant's progress on stylist-review, then review mode, then Done → the line → the editor.
        await gh.evaluate("closeApp()")
        await gh.fill("#stRepo", "g-ab/plain")
        await gh.click("#stGhGo")
        await gh.wait_for_timeout(500)
        m1 = await gh.evaluate("({move:!$('stMove').hidden,home:$('stHome').hidden,mod:$('ghmod').hidden,title:$('mvTitle').textContent,line:$('mvLine').textContent,steps:[...$('mvSteps').children].map(li=>({done:'done',running:'now',turn:'you',waiting:'todo',failed:'failed'})[li.dataset.st]),open:$('mvOpen').hidden,mv:JSON.parse(sessionStorage.getItem('stylist.move.v1')||'null')})")
        check("move: no Stylist files → Move onto Stylist, no dialog", m1["move"] and m1["home"] and m1["mod"] and "g-ab/plain isn’t on Stylist yet" == m1["title"], m1)
        check("move: the line names the repo and MIGRATE.md, matching the app's look", m1["line"] == "Move github.com/g-ab/plain onto Stylist, matching its look: follow https://github.com/g-ab/stylist/blob/main/MIGRATE.md", m1["line"])
        check("move: no choice before the move (every move matches the app)", await gh.evaluate("!document.getElementById('mvPick')"), "mvPick present")
        check("move: waiting for you to paste the line, kept for a reload", m1["steps"] == ["done", "you", "todo", "todo", "todo"] and m1["open"] and m1["mv"]["phase"] == "wait", m1)
        # The line to paste is step 2 of Progress (a 'turn' task row with content), not a card of its own
        pz = await gh.evaluate("""(()=>{const li=$('mvSteps').children[1];return {card:!!document.querySelector('.mv-ask'),inRow:li.contains($('mvLine'))&&li.contains($('mvCopy')),open:li.hasAttribute('data-open'),label:li.querySelector('.tr-label').textContent,pill:li.querySelector('.tr-pill').textContent+'/'+li.querySelector('.tr-pill').dataset.tone,you:!!li.querySelector('.tr-you'),spin:!!li.querySelector('.tr-ring.on'),notes:$('mvNotes').hidden,exp:!$('mvExp').hidden,text:li.querySelector('.tr-details').textContent}})()""")
        check("move: the line and Copy sit in step 2, which waits on you (no spinner) and is open", not pz["card"] and pz["inRow"] and pz["open"] and pz["label"] == "Paste this to your agent" and pz["pill"] == "Your turn/warning" and pz["you"] and not pz["spin"] and "Done when it pushes this branch" in pz["text"], pz)
        await gh.click("#mvExpBtn")
        pz2 = await gh.evaluate("({notes:!$('mvNotes').hidden,exp:$('mvExpBtn').getAttribute('aria-expanded')})")
        check("move: What to expect is closed until opened", pz["notes"] and pz["exp"] and pz2["notes"] and pz2["exp"] == "true", (pz, pz2))
        await gh.click("#mvExpBtn")
        qt = await gh.evaluate("MV.since=Date.now()-11*60000;mvTick();({pill:$('mvSteps').children[1].querySelector('.tr-pill').textContent,t:$('mvStale').textContent})")
        await gh.evaluate("MV.since=Date.now();renderMove()")
        check("move: quiet while it's your turn says 'Still waiting' and asks whether the line was pasted", qt["pill"] == "Still waiting" and "If you haven’t pasted the line yet" in qt["t"], qt)
        await gh.focus("#mvCopy")
        push("progress.json", {"step": "started"})
        await gh.evaluate("mvPoll()")
        await gh.wait_for_timeout(300)
        pz3 = await gh.evaluate("(()=>{const li=$('mvSteps').children[1];return {st:li.dataset.st,open:li.hasAttribute('data-open'),kept:li.contains($('mvLine')),focus:document.activeElement===li.querySelector('.tr-head'),text:li.querySelector('.tr-details').textContent}})()")
        check("move: once the assistant pushes, step 2 is done and closes; the line stays one click away and focus stays on the row", pz3["st"] == "done" and not pz3["open"] and pz3["kept"] and pz3["focus"] and "Working on" in pz3["text"], pz3)
        push("progress.json", {"step": "captured", "screens": 2})
        await gh.evaluate("mvPoll()")
        await gh.wait_for_timeout(300)
        m2 = await gh.evaluate("({steps:[...$('mvSteps').children].map(li=>({done:'done',running:'now',turn:'you',waiting:'todo',failed:'failed'})[li.dataset.st]+':'+li.querySelector('.tr-amt').textContent)})")
        check("move: progress read from stylist-review", m2["steps"][2] == "done:2 screens" and m2["steps"][3].startswith("now"), m2)
        shots = [{"id": "start", "name": "Start", "w": 1440, "h": 900, "before": "screens/start.png", "after": "screens/start-after.png"},
                 {"id": "phone", "name": "Start · phone", "w": 390, "h": 844, "before": "screens/phone.png", "after": "screens/phone-after.png"}]
        changes = [{"id": "corners-9", "category": "corners", "from": "9px", "to": "8px", "token": "--radius-md", "label": "9px → 8px · medium", "note": "Start cards", "places": 11, "swatch": {"radius": "9px"}, "where": {"start": [[404, 113, 200, 204]], "phone": [[95, 113, 200, 204]]}},
                   {"id": "accent", "category": "colours", "from": "#1f6fa8", "to": "accent 600", "places": 8, "swatch": {"colour": "#1f6fa8"}, "where": {"start": [[487, 157, 35, 31]]}},
                   {"id": "type-10", "category": "type", "from": "10px", "to": "11px", "places": 74, "sample": {"text": "Front W × H", "font": "Inter"}, "where": {"phone": [[2, 60, 26, 355]]}}]
        push("review.json", {"format": 1, "app": "g-ab/plain", "made": "2026-12-02T10:00:00Z", "fonts": ["Inter"], "screens": shots, "changes": changes})
        for n, c in [("start", (250, 250, 250)), ("start-after", (240, 240, 250)), ("phone", (250, 250, 250)), ("phone-after", (240, 240, 250))]:
            push(f"screens/{n}.png", tiny_png(c))
        push("progress.json", {"step": "ready", "screens": 2, "changes": 3, "places": 93, "note": "Ready when you are."})
        await gh.evaluate("mvPoll()")
        await gh.wait_for_timeout(300)
        m3 = await gh.evaluate("({open:!$('mvOpen').hidden,note:$('mvNote').textContent,steps:[...$('mvSteps').children].map(li=>({done:'done',running:'now',turn:'you',waiting:'todo',failed:'failed'})[li.dataset.st])})")
        check("move: review ready → Open the review", m3["open"] and m3["steps"] == ["done"] * 5 and "Ready when you are." in m3["note"], m3)
        await gh.click("#mvOpen")
        await gh.wait_for_timeout(600)
        r1 = await gh.evaluate("({rv:document.body.classList.contains('reviewing')&&!$('review').hidden,start:getComputedStyle($('start')).display,name:$('rvName').textContent,pos:!!document.getElementById('rvPos'),cards:[...$('rvCards').children].map(c=>c.dataset.id),strip:$('rvStrip').children.length,img:$('rvBefore').src.startsWith('blob:'),boxes:$('rvBoxes').children.length,count:$('rvCount').textContent,next:$('rvNextCh').textContent})")
        check("review: opens on the first screen with its changes", r1["rv"] and r1["start"] == "none" and r1["name"] == "Start" and not r1["pos"] and r1["cards"] == ["corners-9", "accent"] and r1["strip"] == 2 and r1["img"], r1)
        check("review: Show changes outlines the selected change", r1["boxes"] == 1 and r1["count"] == "0 of 2 screens seen · 3 changes to Stylist’s tokens" and r1["next"] == "Next screen", r1)
        lay = await gh.evaluate("""(()=>{const cs=e=>getComputedStyle(e),bar=document.querySelector('.rv-bar'),panel=document.querySelector('.rv-panel'),card=document.querySelector('#rvStrip button');
          return {bar:[cs(bar).boxShadow,cs(bar).borderTopLeftRadius],panel:[cs(panel).boxShadow,cs(panel).borderTopLeftRadius,cs(panel).backgroundColor===cs($('review')).backgroundColor],
            scroll:cs($('rvCards')).overflowY,nextFirst:!!($('rvNextCh').compareDocumentPosition($('rvCards'))&Node.DOCUMENT_POSITION_FOLLOWING),
            progUnder:!!$('rvSegs').closest('.rv-main')&&!!($('rvStrip').compareDocumentPosition($('rvSegs'))&Node.DOCUMENT_POSITION_FOLLOWING),
            cardRadius:parseFloat(cs(card).borderTopLeftRadius),done:$('rvDone').textContent,back:$('rvBack').textContent}})()""")
        check("review layout: flat bar and panel on the page ground, changes scroll in the panel under Next screen, progress under the screens, screen cards not pills",
              lay["bar"] == ["none", "0px"] and lay["panel"][:2] == ["none", "0px"] and lay["panel"][2] and lay["scroll"] == "auto" and lay["nextFirst"]
              and lay["progUnder"] and lay["cardRadius"] < 20 and lay["done"] == "Finish review" and lay["back"] == "← Back", lay)
        shot = "(()=>{const r=$('rvShot').getBoundingClientRect();return [Math.round(r.width),Math.round(r.height)]})()"
        size_now = await gh.evaluate(shot)
        await gh.click("#rvView button[data-v='overlay']")
        size_ov = await gh.evaluate(shot)
        check("review: switching to Overlay keeps the capture's size (the slider's row is always there)", size_now == size_ov and size_now[0] > 0, {"now": size_now, "overlay": size_ov})
        r2 = await gh.evaluate("({after:!$('rvAfter').hidden,clip:$('rvAfter').style.clipPath,div:!$('rvDiv').hidden,count:$('rvCount').textContent,choices:document.querySelectorAll('#rvCards [data-k], #rvCards .rv-dec').length})")
        check("review: awareness only (nothing to choose per change), and the Overlay with its divider", r2["after"] and r2["clip"] == "inset(0px 0px 0px 50%)" and r2["div"] and r2["choices"] == 0, r2)
        await gh.evaluate("$('rvShow').click()")
        r2b = await gh.evaluate("$('rvBoxes').children.length")
        check("review: Show changes off hides the outlines", r2b == 0, r2b)
        await gh.click("#rvSegs button[data-i='1']")
        sg = await gh.evaluate("[$('rvName').textContent,document.querySelector('#rvStrip button.cur').dataset.i,$('rvSegs').children[1].getAttribute('aria-current')]")
        await gh.click("#rvSegs button[data-i='0']")
        check("review: a progress segment opens its screen", sg == ["Start · phone", "1", "true"], sg)
        await gh.click("#rvNextCh")
        r3 = await gh.evaluate("({name:$('rvName').textContent,cards:[...$('rvCards').children].map(c=>c.dataset.id),segs:[...$('rvSegs').children].map(s=>s.className),next:$('rvNextCh').textContent,sample:!!document.querySelector('#rvCards .rv-smp')})")
        check("review: Next screen → the next screen and its changes", r3["name"] == "Start · phone" and r3["cards"] == ["corners-9", "type-10"] and r3["segs"] == ["on", " cur"] and r3["next"] == "Finish review" and r3["sample"], r3)
        await gh.click("#rvNextCh")
        await gh.wait_for_timeout(300)
        steps = "[...$('mvSteps').children].map(li=>({done:'done',running:'now',turn:'you',waiting:'todo',failed:'failed'})[li.dataset.st])"
        details = "[...document.querySelectorAll('#mvSteps .tr-details li')].map(d=>[...d.children].map(c=>c.textContent).join(' ')).join(' | ')"
        r4 = await gh.evaluate("({rv:document.body.classList.contains('reviewing'),move:!$('stMove').hidden,title:$('mvTitle').textContent,line:$('mvLine').textContent,sum:$('mvSum').textContent,back:$('mvBack').textContent,phase:MV.phase,steps:" + steps + ",stepsText:[...$('mvSteps').children].map(li=>li.textContent)})")
        check("done: back on the Move layout, with the line to paste back", not r4["rv"] and r4["move"] and r4["title"] == "Applying your review to g-ab/plain" and r4["phase"] == "apply"
              and r4["line"] == "Apply the Stylist review on stylist-review (made 2026-12-02T10:00:00Z)." and "Every change uses Stylist’s tokens" in r4["sum"] and "All 3 changes use Stylist’s tokens" in " ".join(r4["stepsText"])
              and r4["back"] == "← Back to the review" and r4["steps"] == ["done", "you", "todo", "todo"], r4)
        pb = await gh.evaluate("(()=>{const li=$('mvSteps').children[1];return {label:li.querySelector('.tr-label').textContent,inRow:li.contains($('mvLine'))&&li.contains($('mvSum')),exp:$('mvExp').hidden}})()")
        check("done: the line to paste back is step 2, with the summary, without the notes", pb["label"] == "Paste this back to your agent" and pb["inRow"] and pb["exp"], pb)
        kept_store = await gh.evaluate("Object.keys(localStorage).filter(k=>k.startsWith('stylist.review.v1:g-ab/plain'))")
        check("review: the screens seen are kept in this browser", len(kept_store) == 1, kept_store)
        await gh.reload()
        await gh.wait_for_timeout(700)
        r4b = await gh.evaluate("({move:!$('stMove').hidden,title:$('mvTitle').textContent,line:$('mvLine').textContent,steps:" + steps + ",checked:$('mvChecked').textContent})")
        check("done: a reload comes back to the same screen", r4b["move"] and r4b["title"] == r4["title"] and r4b["line"] == r4["line"] and r4b["steps"] == r4["steps"] and r4b["checked"].startswith("checked"), r4b)
        def stylist_on_branch(on):  # the assistant's export.py writes the Stylist files on stylist-review
            for f in fxd.iterdir():
                if f.is_file():
                    if on: review_branch[f.name] = f.read_bytes()
                    else: review_branch.pop(f.name, None)
        stylist_on_branch(True)  # there from MIGRATE.md step 6, long before the review is applied: not opened yet
        push("progress.json", {"step": "applying", "note": "Got your line: applying it"})
        await gh.click("#mvCheck")
        await gh.wait_for_timeout(400)
        rr = await gh.evaluate("({steps:" + steps + ",text:" + details + ",note:$('mvNote').textContent,loaded:appLoaded()})")
        check("done: 'applying' shows, and the editor waits until it's applied", rr["steps"] == ["done", "done", "now", "todo"] and "Applying on stylist-review" in rr["text"] and "Got your line" in rr["note"] and not rr["loaded"], rr)
        stale = await gh.evaluate("MV.changedAt=Date.now()-11*60000;MV.prog.at=null;mvTick();({on:!$('mvStale').hidden,t:$('mvStale').textContent,pill:(e=>e&&!e.hidden?e.textContent+'/'+e.dataset.tone:'')($('mvSteps').querySelector('[data-st=running] .tr-pill'))})")
        check("waiting: a hint when the assistant has been quiet for 10 minutes, and 'No news' on the running step", stale["on"] and "No news from your assistant for 11 minutes" in stale["t"] and stale["pill"] == "No news/warning", stale)
        push("progress.json", {"step": "applied", "pr": "https://github.com/g-ab/plain/pull/3"})
        await gh.click("#mvCheck")
        await gh.wait_for_timeout(1000)
        r6 = await gh.evaluate("({menuPr:(renderAppBar(),($('appInfo').querySelector('a')||{}).href||null),src:APP.source,from:APP.origin&&APP.origin.from,rv:document.body.classList.contains('reviewing'),review:$('review').hidden,mv:MV,ss:sessionStorage.getItem('stylist.move.v1'),start:$('start').hidden,info:(renderAppBar(),$('appInfo').textContent),bar:!$('appBranch').hidden&&$('appBranchNm').textContent,setup:setupText()})")
        check("move: kept values applied → the editor opens from stylist-review, not merged", r6["from"] == "github:g-ab/plain/tree/stylist-review" and "branch stylist-review" in (r6["src"] or "")
              and not r6["rv"] and r6["review"] and r6["mv"] is None and r6["ss"] is None and r6["start"] and "not merged yet" in r6["info"] and r6["bar"] == "stylist-review", {k: v for k, v in r6.items() if k != "setup"})
        check("move: the app menu links to the pull request", r6["menuPr"] == "https://github.com/g-ab/plain/pull/3", r6["menuPr"])
        check("move: a setup made before merging names the branch", r6["setup"].startswith("Apply this Stylist setup to ") and "on its stylist-review branch (not merged yet: check it out first)" in r6["setup"].split("\n")[0] and "plain/tree/stylist-review" in r6["setup"], r6["setup"][:200])
        # connecting the repo again before merging: the finished move opens from its branch (no new move)
        await gh.evaluate("closeApp()")
        await gh.fill("#stRepo", "g-ab/plain")
        await gh.click("#stGhGo")
        await gh.wait_for_timeout(1000)
        c1 = await gh.evaluate("({from:APP.origin&&APP.origin.from,move:!$('stMove').hidden})")
        check("connect: a finished move not merged yet opens from stylist-review", c1 == {"from": "github:g-ab/plain/tree/stylist-review", "move": False}, c1)
        # a move still running (earlier step) goes back to its Move onto Stylist screen instead
        await gh.evaluate("closeApp()")
        push("progress.json", {"step": "captured", "screens": 2})
        await gh.click("#stGhGo")
        await gh.wait_for_timeout(800)
        c2 = await gh.evaluate("({move:!$('stMove').hidden,loaded:appLoaded()})")
        check("connect: a move still running shows its progress, even with Stylist files on the branch", c2 == {"move": True, "loaded": False}, c2)
        await gh.click("#mvBack")
        # merged: the branch is gone and the default branch has the files; Reload from GitHub switches to it
        push("progress.json", {"step": "applied"})
        await gh.click("#stGhGo")
        await gh.wait_for_timeout(1000)
        review_branch.clear()
        plain_on_stylist = True
        await gh.evaluate("$('mReload').click()")
        await gh.wait_for_timeout(1200)
        c3 = await gh.evaluate("({from:APP.origin&&APP.origin.from,info:(renderAppBar(),$('appInfo').textContent),bar:!$('appBranch').hidden&&[$('appBranchNm').textContent,$('appBranch').classList.contains('rev'),$('appBranchSt').hidden]})")
        check("reload: merged and the branch deleted → reads the default branch, the line under the app's name says so", c3["from"] == "github:g-ab/plain" and "not merged" not in c3["info"] and c3["bar"][0] in ("main", "Default branch") and c3["bar"][1:] == [False, True], c3)
        plain_on_stylist = False
        await gh.evaluate("closeApp()")
        m4 = await gh.evaluate("({home:!$('stHome').hidden,move:$('stMove').hidden})")
        check("move: closing the app goes back to the start screen", m4 == {"home": True, "move": True}, m4)
        # export.py: a setup made from a branch doesn't run on another one (it would write Stylist files on main)
        with tempfile.TemporaryDirectory() as td2:
            subprocess.run(["git", "init", "-q", "-b", "main", td2], check=True)
            stp = Path(td2) / "setup.md"
            stp.write_text("Apply this Stylist setup to x on its stylist-review branch\n```json\n" + json.dumps({"app": "x", "settings": {}, "from": {"source": "github:g-ab/x/tree/stylist-review", "style": ["a"]}}) + "\n```\n")
            r = subprocess.run([sys.executable, str(root / "export.py"), td2, str(stp)], capture_output=True, text=True)
            check("export.py: a branch setup stops on another branch, writing nothing", r.returncode == 2 and "made from x's stylist-review branch, but the app folder is on main" in (r.stdout + r.stderr) and not (Path(td2) / "stylist.json").exists(), (r.returncode, (r.stdout + r.stderr)[-300:]))

        await gh.fill("#stRepo", "g-ab/secret")
        await gh.click("#stGhGo")
        await gh.wait_for_timeout(500)
        g3 = await gh.evaluate("({msg:$('stGhMsg').textContent,link:!!$('stTok'),mod:$('ghmod').hidden})")
        check("connect: repo GitHub doesn't show → Repo not found, add a token", "Repo not found" in g3["msg"] and g3["link"] and g3["mod"], g3)
        await gh.click("#stTok")
        g3b = await gh.evaluate("({mod:!$('ghmod').hidden&&!$('ghTok').hidden,why:$('ghWhy').textContent,href:$('ghLink').href,forget:$('ghForget').hidden})")
        g3c = await gh.evaluate("getComputedStyle($('ghNone')).display")
        check("token dialog shows alone (not on Stylist yet stays hidden)", g3c == "none", g3c)
        check("token dialog: prefilled GitHub link, read-only, this owner", g3b["mod"] and "wasn’t found" in g3b["why"] and "contents=read" in g3b["href"] and "target_name=g-ab" in g3b["href"] and "expires_in=7" in g3b["href"] and "Your repository wasn’t found" in g3b["why"] and g3b["forget"], g3b)
        await gh.fill("#ghTokIn", "wrong")
        await gh.click("#ghGo")
        await gh.wait_for_timeout(500)
        g4 = await gh.evaluate("({msg:$('ghMsg').textContent,mod:!$('ghmod').hidden,ss:sessionStorage.getItem('stylist.ghtoken.v1'),ls:localStorage.getItem('stylist.ghtoken.v1')})")
        check("token dialog: a refused token says so and isn't kept", "didn’t accept" in g4["msg"] and g4["mod"] and not g4["ss"] and not g4["ls"], g4)
        sent.clear()
        await gh.fill("#ghTokIn", "good")
        await gh.click("#ghGo")
        await gh.wait_for_timeout(600)
        g5 = await gh.evaluate("({mod:$('ghmod').hidden,src:APP.source,radius:S.radius,ss:sessionStorage.getItem('stylist.ghtoken.v1'),ls:localStorage.getItem('stylist.ghtoken.v1'),forget:(renderAppBar(),!$('mForget').hidden)})")
        check("token: opens the private repo", g5["mod"] and "g-ab/secret" in (g5["src"] or "") and g5["radius"] == 12, g5)
        check("token: kept for this tab only without Remember", "good" in (g5["ss"] or "") and not g5["ls"] and g5["forget"], g5)
        check("token: sent only to api.github.com", all(u.startswith("https://api.github.com/") for u, a in sent if a) and any(a for _, a in sent), sent[:3])

        sent.clear()
        await gh.evaluate("$('mReload').click()")
        await gh.wait_for_timeout(600)
        g6 = await gh.evaluate("({src:APP.source,mod:$('ghmod').hidden})")
        check("Reload from GitHub uses the token", "g-ab/secret" in g6["src"] and g6["mod"] and any(a == "Bearer good" for _, a in sent), g6)
        await gh.evaluate("$('mForget').click()")
        g7 = await gh.evaluate("({ss:sessionStorage.getItem('stylist.ghtoken.v1'),ls:localStorage.getItem('stylist.ghtoken.v1'),held:!!ghTk,item:(renderAppBar(),$('mForget').hidden)})")
        check("Forget GitHub token clears it", g7 == {"ss": None, "ls": None, "held": False, "item": True}, g7)
        await gh.evaluate("$('mReload').click()")
        await gh.wait_for_timeout(600)
        g8 = await gh.evaluate("({mod:!$('ghmod').hidden&&!$('ghTok').hidden,why:$('ghWhy').textContent})")
        check("Reload without the token asks for it", g8["mod"] and "wasn’t found" in g8["why"], g8)
        await gh.click("#ghCancel")

        await gh.goto(PAGE + "?app=g-ab/cast")
        await gh.wait_for_timeout(700)
        g9 = await gh.evaluate("({src:APP.source,radius:S.radius,start:!$('start').hidden,bar:(renderAppBar(),$('appInfo').textContent)})")
        check("?app= link opens the app, past the start screen", "g-ab/cast" in (g9["src"] or "") and g9["radius"] == 12 and not g9["start"] and "g-ab/cast" in g9["bar"], g9)
        await gh.evaluate("closeApp()")
        await gh.goto(PAGE + "?app=g-ab/secret")
        await gh.wait_for_timeout(700)
        g10 = await gh.evaluate("({mod:!$('ghmod').hidden&&!$('ghTok').hidden,repo:$('stRepo').value})")
        check("?app= link to a private repo asks for the token", g10["mod"] and g10["repo"] == "g-ab/secret", g10)
        await gh.fill("#ghTokIn", "good")
        await gh.check("#ghRem")
        await gh.click("#ghGo")
        await gh.wait_for_timeout(600)
        g11 = await gh.evaluate("({src:APP.source,ls:localStorage.getItem('stylist.ghtoken.v1')})")
        check("token: Remember on this browser keeps it", "g-ab/secret" in (g11["src"] or "") and "good" in (g11["ls"] or ""), g11)
        await gh.evaluate("ghForget()")
        g12 = await gh.evaluate("[ghParse('https://github.com/g-ab/x/tree/main/styles'),ghParse('g-ab/x/ui/theme'),ghParse('g-ab/x')]")
        check("GitHub links with a folder", g12[0] == {"owner": "g-ab", "repo": "x", "ref": "main", "path": "styles"} and g12[1]["path"] == "ui/theme" and g12[2]["path"] == "", g12)
        # migrate.py capture: outlines land on the picture: a screen reached by a link that smooth-scrolls to its
        # section, a heading that slides in, and a label with padding above its text. The capture measures once the page
        # has settled, and text is outlined on the text itself.
        import tempfile
        with tempfile.TemporaryDirectory() as td:
            app_dir = Path(td) / "app"; app_dir.mkdir()
            (app_dir / "index.html").write_text("""<!doctype html><style>html{scroll-behavior:smooth}body{margin:0;font:16px sans-serif}
              .spacer{height:1400px}@keyframes up{from{transform:translateY(40px)}to{transform:none}}
              h2{animation:up 3s both;margin:40px;font-size:32px;color:#222}label{display:block;padding-top:40px;margin:0 40px;color:#555}</style>
              <a id="go" href="#buy">Buy</a><div class="spacer"></div><section id="buy"><h2>Simple pricing</h2><label>Source language</label></section>
              <div class="spacer"></div>""")
            (Path(td) / "screens.json").write_text(json.dumps([{"id": "buy", "name": "Buy", "path": "/index.html", "w": 800, "h": 600, "steps": [{"click": "#go", "wait": 50}]}]))
            r = subprocess.run([sys.executable, str(root / "migrate.py"), "capture", app_dir.as_uri(), str(Path(td) / "screens.json"), str(Path(td) / "rv")], capture_output=True, text=True)
            els = json.loads((Path(td) / "rv" / "values.json").read_text())["elements"]["buy"] if r.returncode == 0 else []
            got = {e["text"]: e for e in els if e["text"] in ("Simple pricing", "Source language")}
            pg = await browser.new_page(viewport={"width": 800, "height": 600})
            await pg.goto((app_dir / "index.html").as_uri())
            await pg.add_style_tag(content="html{scroll-behavior:auto!important}")
            await pg.click("#go")
            await pg.evaluate("document.getAnimations().forEach(a=>a.finish())")
            await pg.wait_for_timeout(200)
            want = await pg.evaluate("""()=>{const b=e=>{const r=e.getBoundingClientRect();return [r.x,r.y,r.width,r.height].map(Math.round)},
              t=e=>{const g=document.createRange();g.selectNodeContents(e.firstChild);const r=g.getBoundingClientRect();return [r.x,r.y,r.width,r.height].map(Math.round)},
              h=document.querySelector('h2'),l=document.querySelector('label');return {h2:b(h),label:b(l),labelText:t(l)}}""")
            await pg.close()
            near = lambda a, b: a and b and all(abs(x - y) <= 1 for x, y in zip(a, b))
            check("migrate.py capture: boxes measured once smooth scrolling and animations have settled; text outlined on the text",
                  r.returncode == 0 and near(got.get("Simple pricing", {}).get("box"), want["h2"]) and near(got.get("Source language", {}).get("box"), want["label"])
                  and near(got.get("Source language", {}).get("tbox"), want["labelText"]) and got["Source language"]["tbox"][3] < got["Source language"]["box"][3],
                  {"err": r.stderr[-300:], "got": {k: [v.get("box"), v.get("tbox")] for k, v in got.items()}, "want": want})
        # migrate.py review: values that changed between the two captures become changes, with their places
        import tempfile
        with tempfile.TemporaryDirectory() as td:
            el = lambda path, box, **v: {"path": path, "box": box, "text": "Open", "v": v}
            shot = [{"id": "start", "name": "Start", "w": 800, "h": 600, "file": "screens/start.png"}]
            (Path(td) / "values.json").write_text(json.dumps({"screens": shot, "elements": {"start": [
                el("div:0", [10, 10, 100, 40], radius="9px", background="rgb(255, 255, 255)"),
                {**el("div:1", [10, 60, 100, 40], radius="9px", size="10px", font="Inter"), "tbox": [20, 70, 40, 14]},
                el("div:2", [10, 110, 100, 40], radius="12px")]}}))
            (Path(td) / "values-after.json").write_text(json.dumps({"screens": [{**shot[0], "file": "screens/start-after.png"}], "elements": {"start": [
                el("div:0", [10, 10, 100, 40], radius="8px", background="rgb(255, 255, 255)"),
                el("div:1", [10, 60, 100, 40], radius="8px", size="11px", font="Inter"),
                el("div:2", [10, 110, 100, 40], radius="12px")]}}))
            r = subprocess.run([sys.executable, str(root / "migrate.py"), "review", td, "--app", "g-ab/x", "--made", "2026-12-02T10:00:00Z"], capture_output=True, text=True)
            rv = json.loads((Path(td) / "review.json").read_text()) if r.returncode == 0 else {}
            ch = {c["id"]: c for c in rv.get("changes", [])}
            check("migrate.py review: changes with their places, unchanged counted", r.returncode == 0 and set(ch) == {"corners-9px-to-8px", "type-10px-to-11px"}
                  and ch["corners-9px-to-8px"]["places"] == 2 and ch["corners-9px-to-8px"]["where"]["start"] == [[10, 10, 100, 40], [10, 60, 100, 40]]
                  and ch["type-10px-to-11px"]["where"]["start"] == [[20, 70, 40, 14]] and ch["type-10px-to-11px"]["sample"]["text"] == "Open" and rv["screens"][0]["after"] == "screens/start-after.png" and rv["fonts"] == ["Inter"]
                  and {m["category"]: m["places"] for m in rv["matched"]} == {"colours": 1, "corners": 1, "type": 1}, (r.stderr[-300:], rv))
            bad = subprocess.run([sys.executable, str(root / "migrate.py"), "progress", td, "applied", "--pr", "https://evil.example/pull/1"], capture_output=True, text=True)
            good = subprocess.run([sys.executable, str(root / "migrate.py"), "progress", td, "applied", "--pr", "https://github.com/g-ab/x/pull/12"], capture_output=True, text=True)
            check("migrate.py progress --pr takes only a GitHub pull request link", bad.returncode != 0 and good.returncode == 0 and json.loads((Path(td) / "progress.json").read_text())["pr"] == "https://github.com/g-ab/x/pull/12", (bad.stderr[-200:], good.stderr[-200:]))
            r = subprocess.run([sys.executable, str(root / "migrate.py"), "progress", td, "captured", "--screens", "3", "--note", "Hi"], capture_output=True, text=True)
            pj = json.loads((Path(td) / "progress.json").read_text())
            check("migrate.py progress writes what Stylist reads", r.returncode == 0 and pj["step"] == "captured" and pj["screens"] == 3 and pj["note"] == "Hi", pj)
        check("no page errors (GitHub)", not gerr, gerr[:3])
        await gh.close()

        # 6e. Start screen until an app is loaded; Start new; the app menu (Revert, Destination, Rename, Close)
        st, sterr = await open_page(browser)
        await st.evaluate("localStorage.clear();APP=appDefault();S={...DEFAULTS};apply()")
        s0 = await st.evaluate("({start:!$('start').hidden,aside:getComputedStyle(document.querySelector('aside')).display,bar:$('appBtn').offsetParent===null})")
        await st.click("#stNew")
        await st.fill("#stName", "Kiln journal")
        await st.click('#stDest [data-t="shadcn"]')
        await st.click('#stNewForm button[type="submit"]')
        s1 = await st.evaluate("({start:!$('start').hidden||getComputedStyle($('start')).display!=='none'||$('start').getBoundingClientRect().height>0,name:$('appNm').textContent,src:(renderAppBar(),$('appInfo').textContent),t:APP.target,col:[S.accent,S.support,S.warm,S.dens],stPre:!!$('stPre'),isNew:!!APP.origin.new})")
        await st.evaluate("S={...S,radius:20};apply()")
        await st.click("#appBtn")
        await st.click("#mRevert")
        s2 = await st.evaluate("S.radius===DEFAULTS.radius")
        await st.click("#appBtn")
        await st.click('#libSeg [data-t="radix"]')
        await st.click("#appBtn")
        await st.click("#mRename")
        await st.fill("#appRen", "Kiln")
        await st.press("#appRen", "Enter")
        s3 = await st.evaluate("({t:APP.target,name:$('appNm').textContent,reload:$('mReload').hidden})")
        await st.evaluate("S={...S,radius:4};apply()")
        await st.click("#appBtn")
        await st.click("#mClose")
        w1 = await st.evaluate("({dlg:!$('closemod').hidden,title:$('closeTitle').textContent,loaded:appLoaded()})")
        await st.click("#closeCancel")
        await st.evaluate("setupText();markSent()")
        await st.click("#appBtn")
        await st.click("#mClose")
        w2 = await st.evaluate("({dlg:!$('closemod').hidden,loaded:appLoaded()})")
        check("close app: warns only when changes weren't sent", w1["dlg"] and w1["title"] == "Close Kiln?" and w1["loaded"] and not w2["dlg"] and not w2["loaded"], (w1, w2))
        s4 = await st.evaluate("({start:!$('start').hidden,loaded:appLoaded()})")
        check("start screen: shown with no app, hides the workspace", s0["start"] and s0["aside"] == "none" and s0["bar"], s0)
        check("start new: name and destination, then the workspace on the defaults (grey, black, support from neutrals)", not s1["start"] and s1["name"] == "Kiln journal" and s1["t"] == "shadcn" and s1["col"] == ["black", "neutrals", 50, "default"] and not s1["stPre"] and s1["isNew"] and "New app" in s1["src"], s1)
        check("app menu: revert, destination, rename, close", s2 and s3["t"] == "radix" and s3["name"] == "Kiln" and s3["reload"] and s4["start"] and not s4["loaded"], (s2, s3, s4))
        check("no page errors (start screen)", not sterr, sterr[:3])
        await st.close()

        # 6d. "Download brand files" gives just the brand folder, and is off until there is a logo or symbol
        bp, berr = await open_page(browser)
        b0 = await bp.evaluate("(()=>{APP.brand={};apply();return $('brDl').disabled})()")
        await bp.evaluate("""(()=>{APP.brand={main:{light:{name:'symbol.svg',svg:'<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 10 10\"><circle cx=\"5\" cy=\"5\" r=\"4\"/></svg>'}}};saveApp();apply()})()""")
        await bp.evaluate("document.querySelector('#sect [data-s=brand]').click()")
        async with bp.expect_download() as dl:
            await bp.click("#brDl")
        d = await dl.value
        import zipfile
        names = zipfile.ZipFile(await d.path()).namelist()
        check("download brand files", b0 and d.suggested_filename.endswith("-brand.zip") and names and all(n.startswith("brand/") for n in names) and "brand/mark.svg" in names and not berr, {"off_when_empty": b0, "files": names, "errors": berr[:2]})
        await bp.close()

        # 6e. Send to your agent: logos travel only when changed, checked on arrival
        OLD = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 10"><rect width="40" height="10" fill="#111"/></svg>'
        NEW = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 10"><rect width="40" height="10" rx="3" fill="#0b5fd0"/></svg>'
        def make_app(base):
            app = base / "app"
            shutil.copytree(root / "tests" / "sample-app", app)
            (app / "brand").mkdir()
            (app / "brand" / "logo.svg").write_text(OLD + "\n")
            return app
        def app_payload(app):
            fs = [[f.name, f.read_text()] for f in sorted(app.iterdir()) if f.is_file()]
            return fs + [["brand/" + f.name, f.read_text()] for f in sorted((app / "brand").glob("*.svg"))]
        def export(app, text):
            sf = app.parent / "setup.md"
            sf.write_text(text)
            return subprocess.run([sys.executable, str(root / "export.py"), str(app), str(sf)], capture_output=True, text=True)
        sp, serr = await open_page(browser)
        with tempfile.TemporaryDirectory() as tmp:
            app = make_app(Path(tmp))
            load = """async(fs)=>{localStorage.clear();APP=appDefault();S={...DEFAULTS};apply();await openFiles(fs.map(([n,t])=>new File([t],n.split('/').pop())));return true}"""
            await sp.evaluate(load, app_payload(app))
            t0 = await sp.evaluate("(()=>{S={...S,radius:20};apply();return setupText()})()")
            check("send: unchanged logos stay out", "stylist-file" not in t0 and '"brand"' not in t0, t0[-200:])
            t1 = await sp.evaluate("(n)=>{APP.brand.logo={...(APP.brand.logo||{}),light:{name:'logo.svg',svg:n}};apply();return setupText()}", NEW)
            r = export(app, t1)
            check("send: a changed logo is written", r.returncode == 0 and (app / "brand" / "logo.svg").read_text().strip() == NEW and "brand/logo.svg" in r.stdout and "--radius-lg: 12px → 20px" in r.stdout, {"code": r.returncode, "logo": (app / "brand" / "logo.svg").read_text()[:90], "out": r.stdout[-260:], "err": r.stderr[-200:]})
        with tempfile.TemporaryDirectory() as tmp:
            app = make_app(Path(tmp))
            await sp.evaluate(load, app_payload(app))
            t1 = await sp.evaluate("(n)=>{APP.brand.logo={...(APP.brand.logo||{}),light:{name:'logo.svg',svg:n}};apply();return setupText()}", NEW)
            r = export(app, t1.replace('rx="3"', 'rx="4"'))
            check("send: a damaged logo stops it", r.returncode == 2 and "damaged" in r.stdout and (app / "brand" / "logo.svg").read_text().strip() == OLD, r.stdout[-200:])
            (app / "brand" / "logo.svg").write_text(OLD.replace("#111", "#222"))
            r = export(app, t1)
            check("send: a logo changed in the app stops it", r.returncode == 2 and "changed in the app" in r.stdout, r.stdout[-200:])
        with tempfile.TemporaryDirectory() as tmp:
            app = make_app(Path(tmp))
            t2 = await sp.evaluate("(n)=>{localStorage.clear();APP=appDefault();S={...DEFAULTS};APP.brand={logo:{light:{name:'logo.svg',svg:n}}};apply();return setupText()}", NEW)
            r = export(app, t2)
            check("send: made without loading the app, it asks first", r.returncode == 2 and "Load it in Stylist first" in r.stdout and (app / "brand" / "logo.svg").read_text().strip() == OLD, r.stdout[-200:])
            await sp.evaluate(load, app_payload(app))
            big = await sp.evaluate("""()=>{const p=Array.from({length:900},(_,i)=>`<rect x="${i%40}" y="${i%10}" width="1" height="1" fill="#${(i*2654435761>>>8&0xffffff).toString(16).padStart(6,'0')}"/>`).join('');
              APP.brand.logo={...(APP.brand.logo||{}),light:{name:'logo.svg',svg:`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 10">${p}</svg>`}};apply();const d=brandDelta();return {n:d.files.length,big:d.tooBig,text:setupText(d)}}""")
            check("send: logos too big fall back to the download", big["n"] == 0 and big["big"] > 30 * 1024 and "Download brand files" in big["text"] and "stylist-file" not in big["text"], {k: big[k] for k in ("n", "big")})
            await sp.evaluate(load, app_payload(app))
            rm = await sp.evaluate("(()=>{delete APP.brand.logo.light;apply();return setupText()})()")
            r = export(app, rm)
            check("send: a removed logo is listed, not deleted", r.returncode == 0 and "ask before deleting" in r.stdout and (app / "brand" / "logo.svg").exists(), r.stdout[-200:])
            # the panel: what's included, Download suggested when logos travel, file download
            await sp.evaluate(load, app_payload(app))
            await sp.evaluate("(n)=>{APP.brand.logo={...(APP.brand.logo||{}),light:{name:'logo.svg',svg:n}};apply()}", NEW)
            await sp.click("#copy")
            pnl = await sp.evaluate("({open:!$('sendmod').hidden,sum:$('sendSum').innerText,copy:!$('sendCopy').hidden&&$('sendCopy').classList.contains('pri'),dl:!$('sendDl').hidden&&!$('sendDl').classList.contains('pri'),label:$('copy').textContent})")
            async with sp.expect_download() as dl:
                await sp.click("#sendDl")
            fname = (await dl.value).suggested_filename
            check("send: short setup → Download file + Copy (main)", pnl["open"] and "Copy and paste" in pnl["sum"] and pnl["copy"] and pnl["dl"] and "Send to agent" in pnl["label"] and fname.endswith("-stylist-setup.md"), {**pnl, "file": fname})
            # a heavier logo makes it too long to paste: Download only, with the reason
            await sp.evaluate("""()=>{const p=Array.from({length:260},(_,i)=>`<rect x="${i%40}" y="${i%10}" width="1" height="1" fill="#${(i*2654435761>>>8&0xffffff).toString(16).padStart(6,'0')}"/>`).join('');
              APP.brand.logo={...(APP.brand.logo||{}),light:{name:'logo.svg',svg:`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 10">${p}</svg>`}};apply();openSend()}""")
            lng = await sp.evaluate("({len:sendText.length,copy:!$('sendCopy').hidden,dl:!$('sendDl').hidden&&$('sendDl').classList.contains('pri'),sum:$('sendSum').innerText})")
            check("send: too long → Download file only", lng["len"] > 8000 and not lng["copy"] and lng["dl"] and "apply this" in lng["sum"], lng)
        check("no page errors (send)", not serr, serr[:3])
        await sp.close()

        # 6f. Safe upgrades: the version is shown and written; upgrading changes no value the app has
        vp, verr = await open_page(browser)
        ver = await vp.evaluate("({shown:$('ver').textContent,v:VERSION,json:JSON.parse(buildPackage('css').files[0].text).stylist,head:coreCSS('css').split(String.fromCharCode(10))[0]})")
        check("version shown and written", ver["shown"] == "Stylist v" + ver["v"] and ver["json"] == ver["v"] and f"Stylist {ver['v']}" in ver["head"], ver)
        with tempfile.TemporaryDirectory() as tmp:
            app = Path(tmp) / "sample-app"
            shutil.copytree(root / "tests" / "sample-app", app)
            r = subprocess.run([sys.executable, str(root / "export.py"), str(app)], capture_output=True, text=True)
            check("upgrade keeps every value (sample app)", r.returncode == 0 and "No token values changed." in r.stdout, r.stdout[-300:] + r.stderr[-200:])
        check("no page errors (versions)", not verr, verr[:3])
        await vp.close()

        # 6b. App components never draw over each other or outside the Custom tab, whatever their CSS: fixed and
        # viewport widths, long text, nowrap rows, tables, badges and dropdowns sticking out, negative margins, a fixed
        # overlay, a component that grows after it's shown. Small ones keep the old columns.
        LONG = "Lorem ipsum dolor sit amet " * 40
        stress = [("fixed", '<div class="a">Fixed</div>', ".a{width:733px;height:40px;background:var(--accent-9)}"),
            ("fill", '<div class="a">Fill</div>', ".a{height:40px;background:var(--accent-9)}"),
            ("text", f"<p>{LONG}</p>", "p{margin:0}"),
            ("vw", '<div class="a">vw</div>', ".a{width:100vw;height:30px}"),
            ("nav", "<nav>" + "".join(f"<a>Item number {i}</a>" for i in range(9)) + "</nav>", "nav{display:flex;gap:16px;white-space:nowrap}"),
            ("badge", '<div class="b">Card<span>9</span></div>', ".b{position:relative;width:200px;height:60px}.b span{position:absolute;right:-60px;top:-10px}"),
            ("dropdown", '<div class="d">Menu<ul><li>One</li><li>Two</li><li>Three</li></ul></div>', ".d{position:relative;width:180px;height:30px}.d ul{position:absolute;top:100%;margin:0}"),
            ("overlay", '<div class="m">Modal</div>', ".m{position:fixed;inset:0;background:#0006}"),
            ("negative", '<div class="n">Pulled</div>', ".n{margin-left:-80px;width:200px;height:30px}"),
            ("grows", '<div class="g">Grows</div>', ".g{height:30px}"),
            ("table", "<table><tr>" + "".join(f"<td>Column{i}</td>" for i in range(14)) + "</tr></table>", "td{padding:4px 10px}")]
        comps = json.dumps({"app": "Stress", "components": [{"name": n, "html": h, "css": c} for n, h, c in stress]})
        small = json.dumps({"app": "Small", "components": [{"name": f"S{i}", "html": f'<div class="s">S{i}</div>', "css": f".s{{width:{w};height:40px}}"} for i, w in enumerate(["auto", "200px", "auto", "150px"])]})
        lay = """async([comps])=>{localStorage.clear();APP=appDefault();S={...DEFAULTS};apply();const pk=buildPackage('css');
            await openFiles([...pk.files.filter(f=>!f.name.endsWith('components.json')).map(f=>new File([f.text],f.name.split('/').pop())),new File([comps],'components.json')]);
            const o={};for(const [v,g] of [['cus','.cus .c-comps']]){showView(v);await new Promise(r=>setTimeout(r,100));
              const grow=[...document.querySelectorAll(g+' [data-ci]')].find(h=>h.shadowRoot.querySelector('.g'));if(grow)Object.assign(grow.shadowRoot.querySelector('.g').style,{width:'900px',height:'120px'});
              await new Promise(r=>setTimeout(r,300));
              const G=document.querySelector(g),gr=G.getBoundingClientRect(),ink=[...G.children].map(e=>{const h=e.querySelector('[data-ci]'),hr=h.getBoundingClientRect(),clip=getComputedStyle(h).overflowX!=='visible';
                let l=hr.left,t=hr.top,r=hr.right,b=hr.bottom;for(const x of h.shadowRoot.querySelectorAll('*')){if(x.tagName==='STYLE')continue;const q=x.getBoundingClientRect();if(!q.width&&!q.height)continue;
                  l=Math.min(l,clip?Math.max(q.left,hr.left):q.left);r=Math.max(r,clip?Math.min(q.right,hr.right):q.right);t=Math.min(t,clip?Math.max(q.top,hr.top):q.top);b=Math.max(b,clip?Math.min(q.bottom,hr.bottom):q.bottom)}
                return {l,t,r,b,w:Math.round(e.getBoundingClientRect().width)}});
              const ov=[];ink.forEach((a,i)=>ink.slice(i+1).forEach((b,k)=>{if(a.l<b.r-1&&b.l<a.r-1&&a.t<b.b-1&&b.t<a.b-1)ov.push([i,i+k+1])}));
              o[v]={overlaps:ov,outside:ink.map((x,i)=>x.r>gr.right+1||x.l<gr.left-1?i:-1).filter(i=>i>=0),widths:ink.map(x=>x.w),view:Math.round(gr.width)}}return o}"""
        for w in (1440, 760):
            pg, errors = await open_page(browser, w, 900)
            r = await pg.evaluate(lay, [comps])
            ok = all(not v["overlaps"] and not v["outside"] and v["widths"][0] >= min(733, v["view"]) and v["widths"][9] >= min(900, v["view"]) for v in r.values())
            check(f"app components never overlap or spill out at {w}px", ok and not errors, {**r, "errors": errors[:2]})
            if w == 1440:
                s2 = await pg.evaluate(lay, [small])
                check("small app components keep the old columns", all(len(set(v["widths"])) == 1 and v["widths"][0] < v["view"] / 2 and not v["overlaps"] for v in s2.values()), s2)
            await pg.close()

        # 6c. Stylist's controls draw with core tokens only, so they show for any app, not just one that defines its own
        # --axis: checkbox and radio outlines, a switch's off track
        pg, errors = await open_page(browser, 1440, 900)
        r = await pg.evaluate("""async()=>{localStorage.clear();APP=appDefault();S={...DEFAULTS};apply();const pk=buildPackage('css');
            await openFiles(pk.files.filter(f=>!f.name.endsWith('components.json')).map(f=>new File([f.text],f.name.split('/').pop())));
            const pv=document.querySelector('.pv'),noAxis=!getComputedStyle(pv).getPropertyValue('--axis').trim();showView('mot');await new Promise(r=>setTimeout(r,100));
            $('mSw').checked=false;const out={noAxis,motion:getComputedStyle($('mSw')).backgroundColor};showView('comp');await new Promise(r=>setTimeout(r,100));
            const g=s=>{const e=document.querySelector('.gal '+s+':not(:checked)');return e?getComputedStyle(e):null},ck=g('.k-check'),rd=g('.k-radio'),sw=g('.k-switch');
            Object.assign(out,{check:ck&&ck.borderTopWidth,radio:rd&&rd.borderTopWidth,switchOff:sw&&sw.backgroundColor});return out}""")
        check("controls show for an app without --axis", r["noAxis"] and r["motion"] not in (None, "rgba(0, 0, 0, 0)") and r["check"] not in (None, "0px") and r["radio"] not in (None, "0px")
              and r["switchOff"] not in (None, "rgba(0, 0, 0, 0)"), {**r, "errors": errors[:2]})
        await pg.close()

        # Stylist's own parts of a view never take the user's style: only samples (.pv) do. Motion: the view's
        # titles, captions, charts, Replay and checkboxes stay as they are under extreme settings; the demos change.
        pg, errors = await open_page(browser, 1440, 900)
        await pg.evaluate("localStorage.clear();APP=appDefault();S={...DEFAULTS};apply();startNew('Demo','css',0)")
        await pg.evaluate("showView('mot')")
        await pg.wait_for_timeout(200)
        own = "#motBody h3, #motBody .m-cv b, #motBody .m-cv small, #motBody .m-cv code, #motBody .m-demo>b, #motBody .m-demo>small, #mReplay, #motBody .chk, #motBody .m-card, #motBody .m-cv .en"
        demo = "#mTabs, #mDdBtn, #mList .it, #mDd"
        look = """s=>[...document.querySelectorAll(s)].map(e=>{const c=getComputedStyle(e);return [c.color,c.fontFamily,c.fontSize,c.borderTopLeftRadius,c.boxShadow,c.backgroundColor,c.paddingTop,e.id==='mReplay'||!e.closest('#motBody')?c.height:'',c.stroke].join('|')})"""
        own0, demo0 = await pg.evaluate(f"({look})(`{own}`)"), await pg.evaluate(f"({look})(`{demo}`)")
        await pg.evaluate("S={...S,accent:'hue',fam:'red',radius:0,pill:false,ui:'Georgia',sh:{...S.sh,op:0},h:{xs:8,sm:10,md:12,lg:14},unit:6};apply();renderMotion()")
        await pg.wait_for_timeout(200)
        own1, demo1 = await pg.evaluate(f"({look})(`{own}`)"), await pg.evaluate(f"({look})(`{demo}`)")
        moved = [i for i, (a, b) in enumerate(zip(own0, own1)) if a != b]
        await pg.evaluate("$('mStage').classList.add('on')")
        await pg.wait_for_timeout(600)
        fit = await pg.evaluate("(()=>{const s=$('mStage').getBoundingClientRect(),d=document.querySelector('#mStage .m-dlg').getBoundingClientRect();return [d.top>=s.top,d.bottom<=s.bottom,d.left>=s.left,d.right<=s.right,$('mStage').closest('.m-demo').classList.contains('wide')]})()")
        check("Motion: the open dialog fits inside its stage, on its own row (extreme settings)", all(fit), fit)
        ali = await pg.evaluate("(()=>{const i=$('mInd').getBoundingClientRect(),b=$('mTabs').querySelector('[aria-selected=true]').getBoundingClientRect();return [i.x-b.x,i.y-b.y,i.height-b.height].map(v=>Math.round(v))})()")
        check("Motion: the tabs' indicator sits exactly on the selected tab (extreme settings)", ali == [0, 0, 0], ali)
        check("Motion: Stylist's own parts ignore the user's style, the demos follow it", len(own0) >= 12 and not moved and len(demo0) == len(demo1) and all(a != b for a, b in zip(demo0, demo1)) and not errors,
              {"own_changed": [own0[i] + " → " + own1[i] for i in moved][:3], "demo_same": [a for a, b in zip(demo0, demo1) if a == b][:3], "errors": errors[:2]})
        await pg.close()

        # Every view: only samples (.pv, .smp) take the user's style. Everything else keeps its look with every
        # control at an extreme; the few elements that show a value (swatches, size examples) are named here
        pg, errors = await open_page(browser, 1440, 900)
        sapp = [[f.name, f.read_text(encoding="utf-8")] for f in sorted((Path(__file__).resolve().parent / "sample-app").iterdir()) if f.is_file()]
        vw = await pg.evaluate("""async files=>{await openFiles(files.map(([n,t])=>new File([t],n)));
            document.head.appendChild(Object.assign(document.createElement('style'),{textContent:'*{transition:none!important;animation:none!important}'}));
            const P=['borderTopLeftRadius','boxShadow','backgroundColor','borderTopColor','color','fontFamily','fontSize','letterSpacing','paddingTop','paddingLeft','rowGap'],
              values='.t-st,.t-rd>span,.t-szv,.t-inset,.t-inset *,.t-gap,.t-gap *,.c-chip,.c-sw',look=e=>{const s=getComputedStyle(e);return P.map(p=>s[p])},
              base=JSON.stringify(S),moved=[],still=[],n={};
            for(const m of ['light','dark'])for(const [v,q] of [['tok','#tokBody'],['brand','#brBody'],['cus','#cusBody'],['mot','#motBody'],['comp','#kHeights']]){
              mode=m;S=JSON.parse(base);apply();showView(v);
              const get=()=>[...document.querySelectorAll(q+','+q+' *')],own=e=>!e.closest('.pv,.smp,svg')&&!e.matches(values),
                a=get(),A=a.map(look),ai=document.querySelectorAll(q+' svg.ic').length;
              Object.assign(S,{radius:16,pill:true,unit:6,accent:'hue',fam:'rose',sat:100,warm:0,tint:100,ui:'Georgia',mono:'Courier New',track:{base:.1},sh:{...SH_DEFAULT,op:45,blur:24,y:10},icons:{...iconOf(),set:'tabler'}});apply();
              const b=get();if(a.length!==b.length)moved.push(v+': rows');
              b.forEach((e,i)=>{const B=look(e),d=P.filter((_,k)=>A[i][k]!==B[k]);if(own(e)&&d.length)moved.push(m+' '+v+' '+e.tagName+'.'+e.className+' '+d)});
              const smp=b.map((e,i)=>[e,i]).filter(([e])=>e.matches('.smp,.pv'));n[v]=smp.length;
              if(!smp.some(([e,i])=>String(look(e))!==String(A[i])))still.push(m+' '+v)}
            mode='light';S=JSON.parse(base);apply();showView('comp');return {moved:moved.slice(0,6),count:moved.length,still,n}}""", sapp)
        check("views: only samples take the user's style, in light and dark (Tokens, Brand, Custom, Motion, Heights)", vw["count"] == 0 and not vw["still"] and all(vw["n"].values()) and not errors, {**vw, "errors": errors[:2]})
        # The samples keep the rule apps are given: named tokens, never a colour step (or white) straight
        root0 = Path(__file__).resolve().parent.parent
        raw = [f"{f.name}: {m}" for f in [*sorted((root0 / "src/css").glob("*.css")), root0 / "src/index.html"]
               for m in re.findall(r"var\(--(?:(?:gray|accent|support|red|amber|green|sky)-a?\d+|white)\)", f.read_text(encoding="utf-8"))]
        check("samples: named tokens only, no colour steps", not raw, raw[:5])
        # every component token is used by a sample you can see in Components or Motion: change the token, and something there
        # changes (hover states, which need a pointer, are read from the CSS)
        cu = await pg.evaluate("""()=>{showView('comp');apply();const names=Object.keys(derive('light')).filter(n=>/^(button|ghost|outlined|menu-item|field|overlay|snackbar|scrim)-/.test(n)),
              css=[...document.styleSheets].map(s=>{try{return [...s.cssRules].map(r=>r.cssText).join()}catch(e){return ''}}).join(),els=[...document.querySelectorAll('#vComp .pv *,#vComp .smp *')];
            const st=document.createElement('style');st.textContent='*{transition:none!important}';document.head.append(st);
            const P=['backgroundColor','color','borderTopColor'],look=()=>els.map(e=>{const c=getComputedStyle(e);return P.map(p=>c[p]).join()}).join('|'),base=look(),miss=[],rule=$('pvVars'),css0=rule.textContent;
            for(const n of names){if(/hover/.test(n)||n.startsWith('scrim')){if(!css.includes(`var(--${n})`))miss.push(n);continue}
              rule.textContent=css0+`.pv,.smp{--${n}:rgb(1,254,3)!important}`;if(look()===base)miss.push(n)}
            rule.textContent=css0;st.remove();return {n:names.length,miss}}""")
        check("samples: every component token is used", cu["n"] >= 50 and not cu["miss"], cu)
        # copy and icons on a solid fill (red, and every accent) read at 4.5:1, in light and dark
        onf = await pg.evaluate("""()=>{const keep=S,bad=[],L=h=>relLum(...[1,3,5].map(i=>parseInt(h.slice(i,i+2),16))),rv=(t,x)=>{for(let n=0;n<5&&/^var\\(--/.test(x);n++)x=t[x.slice(6,-1)];return x};
            for(const fam of ['black',...[...document.querySelectorAll('#swatches button')].map(b=>b.dataset.f).filter(f=>f!=='black')]){S={...DEFAULTS,...(fam==='black'?{accent:'black'}:{accent:'hue',fam})};
              for(const m of ['light','dark']){const t=derive(m);for(const [r,bg] of [['main-action','button-area-main-action-enabled'],['destructive','button-area-destructive-enabled']])for(const el of ['copy','icon']){
                const a=L(colorHex(rv(t,t[`${el}-${r}-contrasted`]))),b=L(colorHex(rv(t,t[bg]))),c=(Math.max(a,b)+.05)/(Math.min(a,b)+.05);if(c<4.5)bad.push([fam,m,el,r,c.toFixed(2)].join(' '))}}}
            S=keep;return bad}""")
        check("tokens: contrasted copy and icons read at 4.5:1 on solid fills, every accent, light and dark", not onf, onf[:6])
        # The Tokens view shows each token once ("Colours in use" repeated the grids); the app's own tokens have
        # a card only when there are some
        tv = await pg.evaluate("""()=>{const look=()=>{mode='light';apply();showView('tok');const ns=[...document.querySelectorAll('#tokBody [data-name]')].map(e=>e.dataset.name);
              return {twice:ns.filter((n,i)=>ns.indexOf(n)!==i),names:ns,h:[...document.querySelectorAll('#tokBody h4')].map(x=>x.textContent)}};
            const a=look(),keep=APP.tokens;APP.tokens={};const b=look();APP.tokens=keep;apply();showView('comp');
            return {twice:a.twice,unknown:a.names.filter(n=>/^--(button|ghost|outlined|menu-item|field|overlay|snackbar|scrim|copy|icon|area|border)-/.test(n)&&!(n.slice(2) in derive('light'))),missing:['--area-page','--area-surface','--white','--gray-1','--button-area-main-action-enabled','--scrim-area-neutral-enabled',...Object.keys(keep).map(n=>'--'+n)].filter(n=>!a.names.includes(n)),card:[a.h.includes('Your app’s tokens'),b.h.includes('Your app’s tokens')],n:a.names.length}}""")
        check("Tokens: each token shows once, the app's own in their card", not tv["twice"] and not tv["unknown"] and not tv["missing"] and tv["card"] == [True, False] and tv["n"] > 150, tv)
        await pg.close()

        # 6d. Undo: ⌘Z / Ctrl+Z takes back style edits one step at a time (a slider drag is one step, a Style switch is one
        # step with no dialog), ⇧⌘Z redoes; typing in a text field keeps its own undo; loading another app starts afresh
        pg, errors = await open_page(browser, 1440, 900)
        await pg.evaluate("""async()=>{localStorage.clear();APP=appDefault();S={...DEFAULTS};apply();const pk=buildPackage('css');
            await openFiles(pk.files.map(f=>new File([f.text],f.name.split('/').pop())));showTab('col')}""")
        await pg.wait_for_timeout(450)
        snap = "()=>({fam:S.fam,sat:S.sat,dens:S.dens,radius:S.radius,dlg:!!document.querySelector('dialog[open]')})"
        s0 = await pg.evaluate(snap)
        other = await pg.evaluate("()=>[...document.querySelectorAll('#swatches button')].map(b=>b.dataset.f).find(f=>f!==S.fam&&f!=='black')")
        await pg.click(f'#swatches button[data-f="{other}"]'); await pg.wait_for_timeout(450)
        s1 = await pg.evaluate(snap)
        for v in (90, 80, 70, 60):  # one drag
            await pg.evaluate(f"()=>{{const r=$('sat');r.value={v};r.dispatchEvent(new Event('input',{{bubbles:true}}))}}"); await pg.wait_for_timeout(40)
        await pg.wait_for_timeout(450)
        s2 = await pg.evaluate(snap)
        to = await pg.evaluate("()=>[...document.querySelectorAll('#dens button')].map(b=>b.dataset.v).find(v=>v!==S.dens)")
        await pg.evaluate("showTab('style')"); await pg.click("#densBtn"); await pg.click(f'#dens button[data-v="{to}"]'); await pg.wait_for_timeout(450)
        s3 = await pg.evaluate(snap)
        mod = "Meta" if await pg.evaluate("MAC") else "Control"
        await pg.locator("body").click(position={"x": 700, "y": 5}, force=True)
        und = []
        for _ in range(3):
            await pg.keyboard.press(f"{mod}+z"); await pg.wait_for_timeout(60); und.append(await pg.evaluate(snap))
        await pg.keyboard.press(f"{mod}+Shift+z"); await pg.wait_for_timeout(60); red = await pg.evaluate(snap)
        await pg.evaluate("()=>{const i=document.createElement('input');i.id='tUndo';document.body.append(i);i.focus()}")
        await pg.keyboard.press(f"{mod}+z"); await pg.wait_for_timeout(60); typed = await pg.evaluate(snap)
        await pg.evaluate("async()=>{$('tUndo').remove();const pk=buildPackage('css');await openFiles(pk.files.map(f=>new File([f.text],f.name.split('/').pop())))}")
        await pg.wait_for_timeout(450)
        fresh = await pg.evaluate("()=>[UNDO.past.length,UNDO.future.length]")
        ok = (s1["fam"] == other and s2["sat"] == 60 and s3["dens"] == to and not s3["dlg"]
              and und[0] == s2 and und[1] == s1 and und[2] == s0 and red == s1 and typed == red and fresh == [0, 0])
        check("undo and redo style edits with the keyboard, Style switch without a dialog", ok and not errors,
              {"s0": s0, "s1": s1, "s2": s2, "s3": s3, "undo": und, "redo": red, "typed": typed, "fresh": fresh, "errors": errors[:2]})
        await pg.close()

        # 6g. Styles hold every control but colour; reset dots compare with the chosen Style (colour: the colour defaults)
        pg, errors = await open_page(browser)
        mod = "Meta" if await pg.evaluate("MAC") else "Control"
        await pg.evaluate("()=>{localStorage.clear();APP=appDefault();S={...DEFAULTS};apply()}")
        await pg.click("#stNew"); await pg.fill("#stName", "Soft app"); await pg.click('#stStyle [data-s="soft"]'); await pg.click('#stNewForm button[type="submit"]'); await pg.wait_for_timeout(100)
        ss = await pg.evaluate("""()=>{renderResets();return {opts:[...$('stStyle').querySelectorAll('b')].map(b=>b.textContent),dens:S.dens,radius:S.radius,pill:S.pill,accent:S.accent,
            dots:[...document.querySelectorAll('.rdot[data-ri]')].filter(d=>!d.hidden).length,base:APP.origin.base.settings.dens}}""")
        check("Start new offers the Styles and starts on the one picked, with no dots", ss == {"opts": ["Stylist", "Soft", "Dense"], "dens": "soft", "radius": 12, "pill": True, "accent": "black", "dots": 0, "base": "soft"}, ss)
        sk = await pg.evaluate("""()=>{const need=['unit','h','radius','pill','ui','mono','track','sh','focus','icons','motion','inset','fs','pad'],colour=['accent','fam','sat','warm','support','sup','supFam','tint'];
            return Object.keys(DENS).filter(k=>!DENS[k].legacy).map(k=>[k,need.filter(n=>!(n in stOf(k))),colour.filter(n=>n in DENS[k])])}""")
        check("every Style holds every control but colour", all(not m and not c for _, m, c in sk), sk)
        sw = await pg.evaluate("""()=>{localStorage.clear();startNew('Styles','css');S={...S,accent:'hue',fam:'teal',warm:70,radius:3,mono:'Inter',track:{base:0.03},sh:{...shOf(),blur:9},focus:{...focusOf(),w:4},icons:{...iconOf(),set:'phosphor'},motion:{...motionOf(),exit:40}};apply();
            setStyle('dense');const d=stOf('dense'),pick=x=>JSON.stringify([x.radius,x.pill,x.ui,x.mono,x.unit,x.h,trackOf().base,shOf(),focusOf(),iconOf(),motionOf()]);
            return {all:pick(S)===JSON.stringify([d.radius,d.pill,d.ui,d.mono,d.unit,d.h,d.track.base,d.sh,d.focus,d.icons,d.motion]),colour:[S.accent,S.fam,S.warm],edits:styleEdits().length}}""")
        check("picking a Style sets every control it holds and leaves colour alone", sw["all"] and sw["colour"] == ["hue", "teal", 70] and sw["edits"] == 0, sw)
        dt = await pg.evaluate("""()=>{localStorage.clear();startNew('Dots','css');renderResets();const o={start:[...document.querySelectorAll('.rdot[data-ri]')].filter(d=>!d.hidden).map(d=>d.dataset.tip)};
            S={...S,radius:4,accent:'hue',fam:'teal',sh:{...shOf(),blur:9}};apply();o.edited=[...document.querySelectorAll('.rdot[data-ri]')].filter(d=>!d.hidden).map(d=>d.dataset.tip).sort();
            setStyle('soft');o.soft=[...document.querySelectorAll('.rdot[data-ri]')].filter(d=>!d.hidden).map(d=>d.dataset.tip);S={...S,focus:{...focusOf(),w:3}};apply();o.softEdit=[...document.querySelectorAll('.rdot[data-ri]')].filter(d=>!d.hidden).map(d=>d.dataset.tip).sort();
            $('densH').closest('h2').querySelector('.rdot').click();o.back=[...document.querySelectorAll('.rdot[data-ri]')].filter(d=>!d.hidden).map(d=>d.dataset.tip);o.w=focusOf().w;
            $('hueH').closest('h2').querySelector('.rdot').click();o.end=[...document.querySelectorAll('.rdot[data-ri]')].filter(d=>!d.hidden).map(d=>d.dataset.tip);o.accent=S.accent;return o}""")
        check("reset dots compare with the chosen Style; colour dots with the default colours",
              dt["start"] == [] and dt["edited"] == ["Reset accent to black · 100% (default colours)", "Reset radius to 8px (Stylist)", "Reset shadow blur to 3px (Stylist)", "Reset style to Stylist’s own values"]
              and dt["soft"] == ["Reset accent to black · 100% (default colours)"] and dt["softEdit"] == ["Reset accent to black · 100% (default colours)", "Reset focus width to 2px (Soft)", "Reset style to Soft’s own values"]
              and dt["back"] == ["Reset accent to black · 100% (default colours)"] and dt["w"] == 2 and dt["end"] == [] and dt["accent"] == "black", dt)
        files = [[f.name, f.read_text(encoding="utf-8")] for f in sorted((root / "tests" / "sample-app").iterdir())]
        ex = await pg.evaluate("""async(files)=>{localStorage.clear();APP=appDefault();S={...DEFAULTS};apply();await openFiles(files.map(([n,t])=>new File([t],n)));renderResets();return [...document.querySelectorAll('.rdot[data-ri]')].filter(d=>!d.hidden).map(d=>d.dataset.tip)}""", files)
        check("an opened app shows where it differs from its Style (the sample app's 12px corners and 0.01em tracking)", ex == ["Reset tracking to 0em (Stylist)", "Reset radius to 8px (Stylist)", "Reset style to Stylist’s own values"], ex)
        await pg.wait_for_timeout(450)
        await pg.evaluate("()=>{undoCommit();S={...S,sh:{...shOf(),blur:9},motion:{...motionOf(),exit:40}};apply();undoCommit();setStyle('soft');undoCommit();document.activeElement&&document.activeElement.blur()}")
        await pg.keyboard.press(f"{mod}+z"); await pg.wait_for_timeout(60)
        un = await pg.evaluate("()=>({dens:S.dens,blur:shOf().blur,exit:motionOf().exit,radius:S.radius})")
        check("undo takes a Style switch back, shadows and motion included", un == {"dens": "default", "blur": 9, "exit": 40, "radius": 12} and not errors, (un, errors[:2]))
        # the app's own Style (a matched app): a snapshot, colour included; no dots as matched; edits reset to it
        ap = await pg.evaluate("""()=>{localStorage.clear();startNew('Website','css');S={...S,accent:'hue',fam:'teal',sat:60,warm:30,radius:6,ui:'Inter',sh:{...shOf(),blur:7}};
            S.appStyle=makeAppStyle('Website');S.dens='app';apply();renderResets();const o={matched:[...document.querySelectorAll('.rdot[data-ri]')].filter(d=>!d.hidden).map(d=>d.dataset.tip),name:$('densNm').textContent,
              list:[...$('dens').querySelectorAll('.lh,button')].map(e=>e.classList.contains('lh')?'#'+e.textContent:e.dataset.v)};
            S={...S,fam:'blue',radius:10};apply();o.edited=[...document.querySelectorAll('.rdot[data-ri]')].filter(d=>!d.hidden).map(d=>d.dataset.tip).sort();o.count=styleEdits().length;
            switchStyle('soft');o.soft={dots:[...document.querySelectorAll('.rdot[data-ri]')].filter(d=>!d.hidden).map(d=>d.dataset.tip).sort(),fam:S.fam,radius:S.radius};
            switchStyle('app');o.back={dots:[...document.querySelectorAll('.rdot[data-ri]')].filter(d=>!d.hidden).map(d=>d.dataset.tip),fam:S.fam,sat:S.sat,warm:S.warm,radius:S.radius,ui:S.ui,blur:shOf().blur};return o}""")
        check("the app's own Style: listed under 'Your app', no dots as matched, edits reset to its values (colour too)",
              ap["matched"] == [] and ap["name"] == "Website" and ap["list"] == ["#Stylist’s Styles", "default", "soft", "dense", "#Your app", "app"]
              and ap["edited"] == ["Reset accent to teal · 60% (Website)", "Reset radius to 6px (Website)", "Reset style to Website’s own values"] and ap["count"] == 2
              and ap["soft"]["fam"] == "blue" and ap["soft"]["radius"] == 12 and "Reset accent to black · 100% (default colours)" in ap["soft"]["dots"]
              and ap["back"] == {"dots": [], "fam": "teal", "sat": 60, "warm": 30, "radius": 6, "ui": "Inter", "blur": 7}, ap)
        rt = await pg.evaluate("""async()=>{const pk=buildPackage('css');S={...DEFAULTS};apply();await openFiles(pk.files.map(f=>new File([f.text],f.name.split('/').pop())));renderResets();
            return {dens:S.dens,name:S.appStyle&&S.appStyle.name,review:APP.review.length,dots:[...document.querySelectorAll('.rdot[data-ri]')].filter(d=>!d.hidden).map(d=>d.dataset.tip)}}""")
        check("the app's own Style is saved in stylist.json and opens as it was", rt == {"dens": "app", "name": "Website", "review": 0, "dots": []}, rt)
        none = await pg.evaluate("()=>{localStorage.clear();startNew('Plain','css');return [...$('dens').querySelectorAll('.lh')].map(e=>e.textContent)}")
        check("without its own Style, the dropdown lists only Stylist's Styles", none == ["Stylist’s Styles"], none)
        await pg.close()

        # 6h. Hand-written setups (a move's step 6) through export.py: a named Style fills what the setup leaves out;
        # "style":"app" (a move's matching) makes the app's own Style from the matched settings
        with tempfile.TemporaryDirectory() as tmp:
            def first(name, settings):
                d = Path(tmp) / name; d.mkdir()
                (Path(tmp) / f"{name}.md").write_text(f"Apply this Stylist setup to {name}\n```json\n" + json.dumps({"app": name, "target": "css", "settings": settings}) + "\n```\n")
                r = subprocess.run([sys.executable, str(root / "export.py"), str(d), str(Path(tmp) / f"{name}.md")], capture_output=True, text=True)
                return r, d
            r1, d1 = first("Softapp", {"style": "soft", "accent": "hue", "accentHue": "teal", "accentStrength": 70})
            s1 = json.loads((d1 / "stylist.json").read_text())["settings"] if (d1 / "stylist.json").exists() else {}
            check("a setup naming a Style takes that Style's values for what it leaves out", r1.returncode == 0 and s1.get("style") == "soft" and s1.get("radius") == 12 and s1.get("pill") is True
                  and s1.get("heights") == {"xs": 6, "sm": 8, "md": 9, "lg": 10} and s1.get("accentHue") == "teal" and s1.get("accent") == "hue" and not s1.get("appStyle"), (r1.stdout[-300:], {k: s1.get(k) for k in ("style", "radius", "pill", "heights", "accentHue")}))
            r2, d2 = first("Website", {"style": "app", "appStyle": {"fs": 15}, "radius": 6, "ui": "Inter", "unit": 4, "heights": {"xs": 6, "sm": 7, "md": 9, "lg": 11},
                                        "accent": "hue", "accentHue": "teal", "accentStrength": 60, "neutrals": 30, "support": "neutrals"})
            s2 = json.loads((d2 / "stylist.json").read_text())["settings"] if (d2 / "stylist.json").exists() else {}
            a2 = s2.get("appStyle") or {}
            check("a move's matching setup makes the app's own Style, named after the app, colour included", r2.returncode == 0 and s2.get("style") == "app" and a2.get("name") == "Website"
                  and a2.get("fs") == 15 and a2.get("radius") == 6 and a2.get("ui") == "Inter" and (a2.get("colour") or {}).get("accentHue") == "teal" and (a2.get("colour") or {}).get("support") == "neutrals", (r2.stdout[-300:], a2))
            files = [[f.name, f.read_text(encoding="utf-8")] for f in sorted(d2.iterdir()) if f.is_file()]
            pg, errors = await open_page(browser)
            o2 = await pg.evaluate("""async(files)=>{localStorage.clear();APP=appDefault();S={...DEFAULTS};apply();await openFiles(files.map(([n,t])=>new File([t],n)));renderResets();
                return {dens:S.dens,name:$('densNm').textContent,fs:densOf().fs,review:APP.review.length,dots:[...document.querySelectorAll('.rdot[data-ri]')].filter(d=>!d.hidden).map(d=>d.dataset.tip)}}""", files)
            check("a matched app opens on its own Style with no dots", o2 == {"dens": "app", "name": "Website", "fs": 15, "review": 0, "dots": []}, o2)
            await pg.close()

        # 6i. A move's colour matching (migrate.py colours → suggestColours): greys → warm, accent → black or a hue, support
        pg, errors = await open_page(browser)
        cm = await pg.evaluate("""()=>{const g=cs=>cs.map(c=>{const x=toOK(c);return [x[0],x[1],x[2],1]}),o={};
            o.round=[0,25,50,75,100].map(w=>{const s=S;S={...DEFAULTS,warm:w};const r=greysAsWarm(grayScale(false).css.map(c=>{const x=toOK(c);return [x[0],x[1],x[2],1]}));S=s;return r});
            o.tw=[['#0f172a','#334155','#64748b','#e2e8f0','#f8fafc'],['#18181b','#3f3f46','#71717a','#e4e4e7','#fafafa'],['#171717','#404040','#737373','#e5e5e5','#fafafa'],['#1c1917','#44403c','#78716c','#e7e5e4','#fafaf9']].map(x=>greysAsWarm(g(x)));
            const el=(v,h)=>({path:'x',box:[0,0,100,40],text:'',v:{...v,...(h?{height:'36px'}:{})}}),rep=(e,n)=>Array(n).fill(e);
            o.teal=suggestColours({elements:{s:[...rep(el({background:'rgb(13, 148, 136)'},1),5),...rep(el({color:'#0f172a'}),20)]}}).settings;
            o.black=suggestColours({elements:{s:[...rep(el({background:'#18181b'},1),6),...rep(el({color:'#27272a'}),20)]}}).settings;
            o.two=suggestColours({elements:{s:[...rep(el({background:'#2563eb'},1),6),...rep(el({background:'#f59e0b'},1),3),...rep(el({color:'#111827'}),10)]}}).settings;
            S={...DEFAULTS,accent:'hue'};o.absorb=[ABSORB['button-area-main-action-enabled']('#18181b'),S.accent,S.sat];return o}""")
        check("colour matching: Stylist's own greys read back; Tailwind's slate < zinc < neutral < stone", cm["round"] == [0, 25, 50, 75, 100] and cm["tw"][0] < cm["tw"][1] < cm["tw"][2] < cm["tw"][3] and cm["tw"][2] == 50, cm)
        check("colour matching: teal buttons → teal; zinc buttons → black; a second brand colour → harmony support",
              cm["teal"].get("accent") == "hue" and cm["teal"].get("accentHue") == "teal" and cm["teal"].get("support") == "neutrals" and cm["teal"].get("neutrals", 50) < 50
              and cm["black"].get("accent") == "black" and cm["black"].get("accentStrength") == 100 and cm["two"].get("accentHue") == "blue" and cm["two"].get("support") == "harmony" and cm["two"].get("supportHue") == "amber", cm)
        check("the panel's accent matcher turns a near-black value into black", cm["absorb"][1] == "black" and cm["absorb"][2] == 100 and "black" in (cm["absorb"][0] or ""), cm["absorb"])
        await pg.close()
        with tempfile.TemporaryDirectory() as tmp:
            el = lambda v, h=False: {"path": "x", "box": [0, 0, 100, 40], "text": "", "v": {**v, **({"height": "36px"} if h else {})}}
            (Path(tmp) / "values.json").write_text(json.dumps({"elements": {"s": [el({"background": "rgb(13, 148, 136)"}, True)] * 5 + [el({"color": "#0f172a"})] * 20}}))
            r = subprocess.run([sys.executable, str(root / "migrate.py"), "colours", tmp], capture_output=True, text=True)
            first_line = r.stdout.splitlines()[0] if r.stdout else ""
            try:
                got = json.loads(first_line)
            except ValueError:
                got = {}
            check("migrate.py colours prints Stylist colour settings for the setup", r.returncode == 0 and got.get("accentHue") == "teal" and got.get("support") == "neutrals" and "accent: teal" in r.stdout, r.stdout[-300:] + r.stderr[-200:])

        # 6j. Send to agent has nothing to send on a loaded app with no changes (a new app always sends)
        pg, errors = await open_page(browser)
        files = [[f.name, f.read_text(encoding="utf-8")] for f in sorted((root / "tests" / "sample-app").iterdir())]
        sd = await pg.evaluate("""async(files)=>{const st=()=>({idle:$('copy').getAttribute('aria-disabled')==='true',title:$('copy').title,open:!$('sendmod').hidden});
            localStorage.clear();APP=appDefault();S={...DEFAULTS};apply();await openFiles(files.map(([n,t])=>new File([t],n)));const o={loaded:st()};
            $('copy').click();o.click={...st(),toast:$('toast').textContent};
            const r0=S.radius;S={...S,radius:r0+4};apply();o.edited=st();S={...S,radius:r0};apply();o.back=st();
            APP.brand={...(APP.brand||{}),main:{...((APP.brand||{}).main||{}),light:{svg:'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10"><rect width="10" height="10"/></svg>',name:'x.svg'}}};apply();o.brand=st().idle;brResetAll();apply();
            S={...S,radius:r0+2};apply();markSent();apply();o.sent=st().idle;
            startNew('Fresh','css');o.fresh=st();return o}""", files)
        check("Send to agent: idle on a loaded app with no changes (hover and click say why)", sd["loaded"]["idle"] and sd["loaded"]["title"] == "No changes since you loaded it"
              and not sd["click"]["open"] and "No changes since you loaded it" in sd["click"]["toast"], sd)
        check("Send to agent: enabled after an edit, idle again once it's undone, enabled after sending and for a brand change",
              not sd["edited"]["idle"] and sd["back"]["idle"] and not sd["sent"] and not sd["brand"], sd)
        check("Send to agent: always enabled for a new app", not sd["fresh"]["idle"] and sd["fresh"]["title"] == "" and not errors, (sd["fresh"], errors[:2]))
        await pg.close()

        # 7. The export dialog keeps its download button in view, even in small windows
        for w, h in [(1440, 900), (820, 650), (560, 800)]:
            pg, errors = await open_page(browser, w, h)
            d = await pg.evaluate("""()=>{openPkg();const c=document.querySelector('.xcard.pkg').getBoundingClientRect(),a=$('pAll').getBoundingClientRect();
                return {fits:c.right<=innerWidth&&c.bottom<=innerHeight,button:a.right<=c.right&&a.bottom<=c.bottom,files:document.querySelectorAll('#pfiles button').length}}""")
            if w == 1440:
                # Outside Claude (e.g. GitHub Pages) the package downloads as a plain browser download
                async with pg.expect_download() as dl:
                    await pg.click("#pAll")
                d["download"] = (await dl.value).suggested_filename
            check(f"export dialog at {w}x{h}", d["fits"] and d["button"] and d["files"] > 3 and not errors and ("download" not in d or d["download"].endswith("-stylist.zip")), {**d, "errors": errors[:2]})
            await pg.close()

        # 11d. Undo covers the Custom tab: adding, changing or removing a custom token, and resolving a hand edit
        pg, errors = await open_page(browser)
        await pg.evaluate("()=>{showView('cus');renderCustom()}")
        await pg.wait_for_timeout(450)
        await pg.fill("#newTok", "chart-line")
        await pg.click("[data-act=addtok]")
        await pg.wait_for_timeout(450)
        added = await pg.evaluate("'chart-line' in APP.tokens")
        await pg.click("body")
        await pg.keyboard.press("Control+z")
        await pg.wait_for_timeout(100)
        undone = await pg.evaluate("'chart-line' in APP.tokens")
        await pg.keyboard.press("Control+Shift+z")
        await pg.wait_for_timeout(100)
        redone = await pg.evaluate("'chart-line' in APP.tokens")
        await pg.evaluate("()=>{APP.review=[{id:'r9',kind:'changed',v:'button-area-main-action-enabled',mode:'light',from:'#2563eb',to:'#1d4ed8'}];saveApp();apply()}")
        await pg.wait_for_timeout(450)
        await pg.click("[data-rv=revert]")
        await pg.wait_for_timeout(450)
        gone = await pg.evaluate("APP.review.length")
        await pg.keyboard.press("Control+z")
        await pg.wait_for_timeout(100)
        back = await pg.evaluate("[APP.review.length,!!document.querySelector('#cusBody [data-rv=revert]')]")
        check("undo: custom tokens and resolved hand edits come back with ⌘Z, and go again with ⇧⌘Z",
              added and not undone and redone and gone == 0 and back == [1, True] and not errors,
              {"added": added, "undone": undone, "redone": redone, "gone": gone, "back": back, "errors": errors[:2]})
        await pg.close()

        # 11c. Hand edits to the core files (Custom tab): Stylist keeps none. A changed colour offers Revert, and Match where a
        # control can make it.
        pg, errors = await open_page(browser)
        he = await pg.evaluate("""()=>{APP.review=[{id:'r1',kind:'changed',v:'button-area-main-action-enabled',mode:'light',from:'#2563eb',to:'#1d4ed8'},{id:'r2',kind:'added',v:'brand-x',mode:'light',from:null,to:'#123456'}];
            showView('cus');renderCustom();const b=[...document.querySelectorAll('#cusBody [data-rv]')].map(x=>x.dataset.rv),all=[...document.querySelectorAll('#cusBody [data-act]')].map(x=>x.dataset.act);
            return {buttons:b,all,derived:roles('light').accent}}""")
        check("hand edits: only match or revert",
              "match" in he["buttons"] and "revert" in he["buttons"] and "move" in he["buttons"] and he["derived"] != "#1d4ed8" and not errors,
              {**he, "errors": errors[:2]})
        await pg.close()

        # 11c. Stylist's own interface follows the light/dark switch: the page's data-theme flips, so the
        # interface's tokens read the theme's dark values; switching back restores light.
        ctx = await browser.new_context(viewport={"width": 1300, "height": 850})
        pg = await ctx.new_page()
        errors = []
        pg.on("pageerror", lambda e: errors.append(str(e)))
        await pg.route(re.compile(r"https://fonts\..*"), lambda r: r.abort())
        await pg.goto(PAGE)
        await pg.wait_for_timeout(300)
        await pg.evaluate("localStorage.clear();sessionStorage.clear();startNew('Website','css',0)")
        await pg.wait_for_timeout(200)
        chrome = "[document.documentElement.dataset.theme,getComputedStyle(document.body).backgroundColor,getComputedStyle($('mode')).color]"
        light = await pg.evaluate(chrome)
        await pg.click("#mode")
        await pg.wait_for_timeout(200)
        dark = await pg.evaluate(chrome)
        await pg.click("#mode")
        await pg.wait_for_timeout(200)
        back = await pg.evaluate(chrome)
        # the start screen has the same switch: dark chosen there is remembered, holds in the editor, and the editor's
        # switch takes it back
        await pg.evaluate("localStorage.clear();sessionStorage.clear()")
        await pg.reload()
        await pg.wait_for_timeout(300)
        th = "[document.documentElement.dataset.theme,$('mode').classList.contains('dark'),$('stMode').classList.contains('dark')]"
        home_btn = await pg.evaluate("getComputedStyle($('stMode')).display!=='none'")
        await pg.click("#stMode")
        await pg.wait_for_timeout(200)
        home_dark = await pg.evaluate(th)
        await pg.reload()
        await pg.wait_for_timeout(300)
        kept = await pg.evaluate(th)
        await pg.evaluate("startNew('Website','css',0)")
        # coming back with an app open: the canvas starts beside the panel, not under it
        await pg.wait_for_timeout(200)
        await pg.reload()
        await pg.wait_for_timeout(500)
        side = await pg.evaluate("[document.querySelector('aside').getBoundingClientRect().right,document.querySelector('#vComp .vh2').getBoundingClientRect().left]")
        check("canvas: with an app already open when the page loads, it starts right beside the panel", 0 < side[1] - side[0] <= 30, side)
        await pg.wait_for_timeout(200)
        editor = await pg.evaluate(th + ".concat(getComputedStyle($('stMode')).display)")
        await pg.click("#mode")
        await pg.wait_for_timeout(200)
        editor_back = await pg.evaluate(th + ".concat(localStorage.getItem('stylist.mode.v1'))")
        # a reset dot appearing never moves its label or the group below it, on every panel tab
        jumps = await pg.evaluate("""()=>{const out=[];const tabs=[...document.querySelectorAll('.ptabs button')];
          for(const tb of tabs){tb.click();document.querySelectorAll('.rdot[data-ri]').forEach(d=>{const el=d.parentElement,g=el.closest('.grp');
            if(!g||g.offsetParent===null)return;const was=d.hidden,m=()=>[el.getBoundingClientRect().height,g.getBoundingClientRect().height].join();
            d.hidden=true;const a=m();d.hidden=false;const b=m();d.hidden=was;if(a!==b)out.push((el.textContent||'').trim().slice(0,20)+': '+a+' → '+b)})}
          tabs[0].click();return out}""")
        check("a reset dot appearing doesn't move its label", not jumps, jumps)
        no_readouts = await pg.evaluate("document.querySelectorAll('aside output').length")
        check("the panel's group titles carry no value readouts", no_readouts == 0, no_readouts)
        # the line under the app's name tells the truth: merged or not comes from GitHub, and isn't said when GitHub doesn't answer
        bl, _e = await open_page(browser)
        async def about(route):
            u = route.request.url
            if "/pulls?" in u:
                return await route.fulfill(json=[{"merged_at": "x", "state": "closed", "head": {"sha": "b"}}] if "squashed" in u else [])
            if "/compare/" in u:
                return await route.fulfill(status=403) if "silent" in u else await route.fulfill(json={"ahead_by": 0 if "done" in u else 2, "commits": [{"sha": "a"}, {"sha": "b"}]})
            await route.fulfill(json={"default_branch": "trunk"})
        await bl.route(re.compile(r"https://api\.github\.com/.*"), about)
        says = {}
        for br in ("HEAD", "trunk", "open-one", "done-one", "squashed-one", "silent-one", "a-branch-with-quite-a-long-name-in-it"):
            says[br] = await bl.evaluate("""async br=>{const g={owner:'you',repo:'app',ref:br,path:''};APP.origin={from:'github:'+ghSpec(g)};await ghAbout(g,null);renderAppBar();
                return [$('appBranchNm').textContent+($('appBranchSt').hidden?'':$('appBranchSt').textContent),$('appBranch').classList.contains('rev'),$('appBtn').getBoundingClientRect().right<=$('panelBtn').getBoundingClientRect().left]}""", br)
        want = {"HEAD": ["trunk", False], "trunk": ["trunk", False], "open-one": ["open-one · not merged", True], "done-one": ["done-one · merged", False], "squashed-one": ["squashed-one · merged", False],
                "silent-one": ["silent-one", False], "a-branch-with-quite-a-long-name-in-it": ["a-branch-with-quite-a-long-name-in-it · not merged", True]}
        check("branch line: the real branch, merged or not as GitHub says, and it stays clear of the panel's button", all(says[k][:2] == v and says[k][2] for k, v in want.items()), says)
        # Custom names what each token points to, whatever its kind; sizes, shadows and fonts have no swatch; "Fixed value" keeps the value
        pts = await bl.evaluate("""()=>{APP.tokens={edge:{ref:'gray-a4'},red:{ref:'red-5'},ring:{ref:'focus'},lift:{ref:'shadow-raised'},round:{ref:'radius-lg'},gap:{ref:'space-4'},face:{ref:'font-ui'},ink:{ref:'copy-neutral-awake'},
                small:{light:'calc(var(--text-base) - 2px)',dark:'calc(var(--text-base) - 2px)'},size:{light:'16px',dark:'16px'},paper:{light:'white',dark:'black'}};showView('cus');apply();
            const rows={};document.querySelectorAll('#vCus select[data-tok]').forEach(s=>rows[s.dataset.tok]=[s.selectedOptions[0].textContent,s.closest('.c-tok').querySelectorAll('.c-chip').length]);
            const px=allTokens().light['radius-lg'],s=document.querySelector('#vCus [data-tok=round]');s.value='@fixed';s.dispatchEvent(new Event('change',{bubbles:true}));return {rows,px,fixed:APP.tokens.round.light}}""")
        check("Custom: 'Points to' names the token for colours, focus, shadows, corners, spacing and fonts, and 'Fixed value' keeps the value",
              pts["rows"] == {"edge": ["gray-a4", 2], "red": ["red-5", 2], "ring": ["focus", 2], "lift": ["shadow-raised", 0], "round": ["radius-lg", 0], "gap": ["space-4", 0], "face": ["font-ui", 0], "ink": ["copy-neutral-awake", 2],
                              "small": ["Calculated", 0], "size": ["Fixed value", 0], "paper": ["Fixed value", 2]} and pts["fixed"] == pts["px"] and pts["px"].endswith("px"), pts)
        # Stylist's interface uses its tokens by their real names: no app token that only renames one, none unused, none missing
        root1 = Path(__file__).resolve().parent.parent
        own = (root1 / "app-tokens.css").read_text()
        css = "".join(f.read_text() for f in sorted((root1 / "src" / "css").glob("*.css")))
        twins = re.findall(r"(--[\w-]+):\s*var\(--(?!gray-a\d)[\w-]+\);", own)  # the see-through edge has no named token
        named, used = set(re.findall(r"(--chrome-[\w-]+):", own)), set(re.findall(r"var\((--chrome-[\w-]+)", css))
        check("Stylist's interface has no second names for tokens, and every token of its own is used", not twins and named == used, [twins, sorted(named ^ used)])
        # Stylist's symbol (heading bar, start screen) is its brand file, built in by build.py
        mark_d = re.search(r'<path d="([^"]+)"', (root / "brand" / "mark.svg").read_text()).group(1)
        marks = await pg.evaluate("[...document.querySelectorAll('.tb-l .logo .brandmark, .st-sym .brandmark')].map(s=>s.querySelector('path').getAttribute('d'))")
        check("Stylist's symbol is its brand file, in the heading bar and on the start screen", len(marks) == 2 and all(m == mark_d for m in marks), marks)
        check("Stylist's interface follows the light/dark switch, from the start screen too, and remembers it",
              light[0] == "light" and dark[0] == "dark" and dark[1] != light[1] and dark[2] != light[2] and back == light
              and home_btn and home_dark == ["dark", True, True] and kept == ["dark", True, True]
              and editor == ["dark", True, True, "none"] and editor_back == ["light", False, False, "light"] and not errors,
              {"light": light, "dark": dark, "back": back, "home": [home_btn, home_dark, kept], "editor": [editor, editor_back], "errors": errors[:2]})
        await ctx.close()

        # every Stylist token reaches every export under its own name: in shadcn and Radix, the library's own name or Stylist's,
        # used by the app or not; nothing in the file points at a token it doesn't define
        pg, errors = await open_page(browser, 1440, 900)
        await pg.evaluate("localStorage.clear();APP=appDefault();S={...DEFAULTS,accent:'hue',fam:'blue',support:'hue'};apply();startNew('Demo','css',0);S={...S,accent:'hue',fam:'blue',support:'hue'};apply()")
        theme = lambda lib: pg.evaluate(f"(()=>{{APP.target='{lib}';return buildPackage('{lib}').files.find(f=>f.name.endsWith('stylist-theme.css')).text}})()")
        names = lambda css: set(re.findall(r'--([\w-]+)\s*:', css))
        core = names(await theme("css"))
        mapped = {"shadcn": {"focus", "font-ui"},
                  "radix": {"focus", "font-mono", "font-ui", "radius-round"}}
        res = {}
        for lib in ("shadcn", "radix"):
            css = await theme(lib); have = names(css)
            taken = (lambda k: lib == "radix" and re.fullmatch(r"space-\d+|(red|amber|green|sky)-a?\d+", k))  # Radix's own scale names keep stylist- there
            miss = {k for k in core if k not in have and not (taken(k) and "stylist-" + k in have) and not re.fullmatch(r"(accent|support)-a?\d+", k)} - mapped[lib]
            miss |= {"--" + k for k in have if k.startswith("stylist-") and not taken(k[8:])}
            undef = {r for r in re.findall(r"var\(--([\w-]+)\)", css) if r not in have and not re.fullmatch(r"(gray|accent|[a-z]+)-a?\d+|[a-z]+-(contrast|surface|indicator|track)|radius-\d|spacing", r)}
            res[lib] = [sorted(miss), sorted(undef)]
        check("every Stylist token is in the shadcn and Radix exports under its own or the library's name, with no reference to an undefined token",
              all(not m and not u for m, u in res.values()) and not errors, {**res, "errors": errors[:2]})
        await pg.close()

        # primitives: every status family has 12 steps, white is there, every scale has 12
        # alpha steps that look like their solid step over gray-1, and the corners go up to 4xl (24px and 32px at lg 8)
        pg, errors = await open_page(browser, 1440, 900)
        prim = await pg.evaluate("""(()=>{S={...DEFAULTS,radius:8};const out={};for(const m of ['light','dark']){const c=derive(m),miss=[],off=[];
          for(const f of ['red','amber','green','sky'])for(let i=1;i<=12;i++)if(!c[f+'-'+i])miss.push(f+'-'+i);
          if(!c.white)miss.push('white');
          const bg=toRGB(c['gray-1']);
          for(const f of ALPHA_FAMS)for(let i=1;i<=12;i++){const a=c[f+'-a'+i];if(!a){miss.push(f+'-a'+i);continue}
            const h=a.slice(1),al=parseInt(h.slice(6,8),16)/255,rgb=[0,2,4].map(j=>parseInt(h.slice(j,j+2),16)/255),seen=rgb.map((v,j)=>v*al+bg[j]*(1-al)),want=toRGB(c[f+'-'+i]);
            if(seen.some((v,j)=>Math.abs(v-want[j])>2.5/255))off.push(f+'-a'+i)}
          out[m]={miss,off}}
          const r=radiusScale();out.radius=[r['3xl'],r['4xl']];return out})()""")
        check("primitives: red, amber, green and sky scales, white, alpha steps that match their solid steps, and 3xl/4xl corners",
              all(not prim[m]["miss"] and not prim[m]["off"] for m in ("light", "dark")) and prim["radius"] == [24, 32] and not errors,
              {**prim, "errors": errors[:2]})
        await pg.close()

        # UI element tokens: element-role-relevance; each points at a step that exists, or is subdued colour copy
        # (step 11 see-through) that still reads at 4.6:1 on the page; coloured copy only for neutral, main-action and destructive
        pg, errors = await open_page(browser, 1440, 900)
        ui = await pg.evaluate("""(()=>{const out={};for(const m of ['light','dark']){S={...DEFAULTS,accent:'hue',fam:'blue',support:'hue'};const c=derive(m),ks=Object.keys(c).filter(k=>/^(copy|icon|area|border)-/.test(k)),bad=[],low=[];
          const lum=h=>{const x=toRGB(h).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4);return .2126*x[0]+.7152*x[1]+.0722*x[2]};
          for(const k of ks){if(k==='area-surface'||k.endsWith('-contrasted'))continue;const v=c[k],r=v.match(/^var\\(--([\\w-]+)\\)$/);if(r){if(!(r[1] in c))bad.push(k);continue}
            const h=v.slice(1),a=parseInt(h.slice(6,8),16)/255,t=toRGB(v.slice(0,7)),b=toRGB(valueOf(c,'area-page')),mix=t.map((x,i)=>x*a+b[i]*(1-a));
            const y=lum(hx(mix)),yb=lum(valueOf(c,'area-page')),cr=(Math.max(y,yb)+.05)/(Math.min(y,yb)+.05);if(cr<4.59)low.push(k+' '+cr.toFixed(2))}
          out[m]={n:ks.length,bad,low,extra:ks.filter(k=>/^copy-(warning|success|info|secondary-action)-/.test(k)||/^icon-secondary-action-/.test(k)),page:c['area-page'],card:c['area-surface']}}return out})()""")
        check("UI element tokens: every one points at a step that exists or is subdued copy at 4.6:1, and coloured copy only where decided",
              all(ui[m]["n"] == 92 and not ui[m]["bad"] and not ui[m]["low"] and not ui[m]["extra"] and ui[m]["page"] == {"light": "var(--gray-2)", "dark": "var(--gray-1)"}[m] and (ui[m]["card"] == "var(--white)" if m == "light" else True) for m in ("light", "dark")) and not errors,
              {**ui, "errors": errors[:2]})
        await pg.close()

        # component tokens: every reference exists; white labels read at 4.5:1 on every solid button state of every
        # Tailwind family (at full and low intensity) and on destructive; scrim is black 70% and disabled is 45%
        pg, errors = await open_page(browser, 1440, 900)
        cmp = await pg.evaluate("""(()=>{const lum=h=>{const x=toRGB(h).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4);return .2126*x[0]+.7152*x[1]+.0722*x[2]},cr=(a,b)=>{const x=lum(a),y=lum(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05)};
          const out={bad:[],low:[],n:0};const st=['enabled','hovered','selected','selected-hover'];
          for(const f of Object.keys(TW))for(const sat of [100,40])for(const m of ['light','dark']){S={...DEFAULTS,accent:'hue',fam:f,sat};const c=derive(m);
            for(const r of ['main-action','destructive'])for(const s of st){const lb=c[`button-copy-${r}-enabled`],x=cr(c[`button-area-${r}-${s}`],lb==='var(--white)'?'#ffffff':lb);if(x<4.5)out.low.push(`${f}@${sat} ${m} ${r} ${s} ${x.toFixed(2)}`)}
            if(sat===100&&m==='light')(out.bright=out.bright||{})[f]=c['button-copy-main-action-enabled']!=='var(--white)'}
          S={...DEFAULTS,accent:'hue',fam:'blue'};const c=derive('light'),ks=Object.keys(c).filter(k=>/^(button|ghost|outlined|menu-item|field|overlay|snackbar|scrim)-/.test(k));out.n=ks.length;
          for(const k of ks){const r=String(c[k]).match(/^var\\(--([\\w-]+)\\)$/);if(r&&!(r[1] in c))out.bad.push(k)}
          out.scrim=c['scrim-area-neutral-enabled'];{const t=tokens('light'),b=base({light:t.light||{},...t});out.corners=['button','field','menu-item','checkbox','badge','card','dialog'].map(k=>b['radius-'+k]);out.icons=Object.keys(c).filter(k=>/^snackbar-icon-/.test(k)).length;out.popover=(coreCSS('shadcn').match(/--popover: ([^;]+)/)||[])[1]}out.op=c['opacity-disabled'];S={...DEFAULTS};out.black=derive('dark')['button-area-main-action-enabled'];return out})()""")
        check("component tokens: references exist, labels read at 4.5:1 on every solid button state of every family (bright amber, yellow, lime: dark labels on 400–600), scrim 70%, disabled 45%",
              cmp["n"] == 50 and not cmp["bad"] and not cmp["low"] and sorted(k for k, v in cmp["bright"].items() if v) == ["amber", "lime", "yellow"] and cmp["scrim"] == "oklch(0 0 0 / 0.7)" and cmp["op"] == "0.45" and cmp["black"] == "var(--accent-9)" and cmp["icons"] == 5 and cmp["popover"] == "var(--overlay-area-neutral-enabled)"
              and cmp["corners"] == ["var(--radius-lg)", "var(--radius-lg)", "var(--radius-md)", "var(--radius-xs)", "var(--radius-pill)", "var(--radius-xl)", "var(--radius-2xl)"] and not errors,
              {**cmp, "errors": errors[:2]})
        await pg.close()

        # Plain CSS: every var() in it points at a name it defines
        pg, errors = await open_page(browser, 1440, 900)
        pc = await pg.evaluate("""(()=>{const out={};for(const set of [{accent:'hue',fam:'blue'},{accent:'black'},{accent:'hue',fam:'amber',support:'harmony'}]){S={...DEFAULTS,...set};const css=coreCSS('css'),def=new Set([...css.matchAll(/(--[\\w-]+)\\s*:/g)].map(m=>m[1])),
          refs=[...new Set([...css.matchAll(/var\\((--[\\w-]+)/g)].map(m=>m[1]))].filter(n=>!def.has(n));out[set.fam||set.accent]={refs}}return out})()""")
        check("Plain CSS: no var() points at a name it doesn't define",
              all(not v["refs"] for v in pc.values()) and not errors, {**pc, "errors": errors[:2]})
        await pg.close()

        await browser.close()

    # 11b. Nothing unused or unreachable (CLAUDE.md, "Before building anything"): every function in src/js is called somewhere,
    # and every export format in FMT is offered by the Export view or is a package target.
    js = "".join(p.read_text() for p in sorted((root / "src" / "js").glob("*.js")))
    page = js + (root / "src" / "index.html").read_text()
    defined = set(re.findall(r"(?:^|[;\s{])function\s+([A-Za-z_$][\w$]*)\s*\(", js)) | set(re.findall(r"(?:^|[;\s{])const\s+([A-Za-z_$][\w$]*)\s*=\s*(?:\([^)]*\)|[A-Za-z_$][\w$]*)\s*=>", js))
    outside = "".join((root / f).read_text() for f in ("export.py", "migrate.py", "tests/run.py"))
    unused = sorted(n for n in defined if len(re.findall(r"(?<![\w$])" + re.escape(n) + r"(?![\w$])", page)) <= 1 and n not in outside)
    check("no unused functions in src/js", not unused, unused)
    fmts = set(re.findall(r"^  (\w+):\{note:", js, re.M))
    offered = set(re.findall(r'data-f="(\w+)"', page)) | set(re.findall(r'data-t="(\w+)"', page))
    check("every export format is offered by the Export view or is a package target", fmts and fmts <= offered, sorted(fmts - offered))

    # 12. Saved packages (tests/fixtures, one per library) open and upgrade with export.py: no token value, setting or app
    # token may change (CLAUDE.md, "Rules that keep apps safe").
    import shutil, subprocess, tempfile
    def tokens_of(css):
        return dict(re.findall(r"^\s*(--[\w-]+):\s*(.+?);\s*$", css, re.M))
    def hexof(v):
        """one colour as #rrggbb (oklch or hex), so the same colour written two ways compares equal"""
        import math
        mo = re.fullmatch(r"oklch\(([\d.]+) ([\d.]+) ([\d.]+)\)", v.strip())
        if re.fullmatch(r"#[0-9a-fA-F]{6}", v.strip()):
            return v.strip().lower()
        if not mo:
            return v
        L, C, H = map(float, mo.groups()); a, b = C * math.cos(math.radians(H)), C * math.sin(math.radians(H))
        l, m_, s_ = (L + .3963377774 * a + .2158037573 * b) ** 3, (L - .1055613458 * a - .0638541728 * b) ** 3, (L - .0894841775 * a - 1.291485548 * b) ** 3
        g = lambda x: 0 if x <= 0 else 1 if x >= 1 else (12.92 * x if x <= .0031308 else 1.055 * x ** (1 / 2.4) - .055)
        rgb = [g(4.0767416621 * l - 3.3077115913 * m_ + .2309699292 * s_), g(-1.2684380046 * l + 2.6097574011 * m_ - .3413193965 * s_), g(-.0041960863 * l - .7034186147 * m_ + 1.707614701 * s_)]
        return "#" + "".join(f"{round(x * 255):02x}" for x in rgb)
    def values_of(css):
        """--name → value per mode, every var(--x) worked out (dark falls back to light), merged as 'light'/'dark' keys."""
        css = re.sub(r"/\*.*?\*/", "", css, flags=re.S)
        mode = {"light": {}, "dark": {}}
        for sel, body in re.findall(r"([^{}]+)\{([^{}]*)\}", css):
            sel = sel.split(";")[-1]  # a line such as @custom-variant before the block isn't part of its selector
            m = "dark" if ("dark" in sel or 'not([data-theme="light"])' in sel) else "light"
            for k, v in re.findall(r"(--[\w-]+)\s*:\s*([^;]+);", body):
                mode[m][k] = v.strip()
        def get(m, k, d=0):
            x = mode[m].get(k, mode["light"].get(k))
            if x is None or d > 8:
                return x
            y = re.sub(r"var\((--[\w-]+)\)", lambda w: get(m, w.group(1), d + 1) or w.group(0), x)
            return hexof(y)
        return {f"{m} {k}": get(m, k) for m in ("light", "dark") for k in set(mode["light"]) | set(mode[m])}
    fixtures = sorted((root / "tests" / "fixtures").glob("*"))
    check("fixtures: a saved package for Plain CSS, shadcn and Radix", [f.name for f in fixtures] == ["css", "radix", "shadcn"], [f.name for f in fixtures])
    for fx in fixtures:
        with tempfile.TemporaryDirectory() as tmp:
            app = Path(tmp) / fx.name
            shutil.copytree(fx, app)
            r = subprocess.run([sys.executable, str(root / "export.py"), str(app)], capture_output=True, text=True)
            before, after = values_of((fx / "stylist-theme.css").read_text()), values_of((app / "stylist-theme.css").read_text())
            changed = sorted(k for k in before if after.get(k) != before[k])
            sj0, sj1 = json.loads((fx / "stylist.json").read_text()), json.loads((app / "stylist.json").read_text())
            set_changed = sorted(k for k in sj0["settings"] if sj1["settings"].get(k) != sj0["settings"][k])
            # values, not text: headers name the version and may be reworded
            same_app = tokens_of((fx / "app-tokens.css").read_text()) == tokens_of((app / "app-tokens.css").read_text())
            check(f"fixture {fx.name}: opens and upgrades with no value changed", r.returncode == 0 and len(before) > 50 and len(sj0["settings"]) > 10 and not changed and not set_changed and same_app,
                  {"exit": r.returncode, "tokens": changed[:5], "settings": set_changed, "app tokens same": same_app, "out": r.stdout[-200:] if r.returncode else ""})

    failed = [n for n, ok, _ in RESULTS if not ok]
    print(f"\n{len(RESULTS) - len(failed)}/{len(RESULTS)} passed")
    sys.exit(1 if failed else 0)


if __name__ == "__main__":
    asyncio.run(main())
