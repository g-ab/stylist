#!/usr/bin/env python3
"""Helpers for moving an app onto Stylist (MIGRATE.md). Run by the user's coding assistant, never by Stylist.

  python3 migrate.py capture  <app url> <screens.json> <review dir> [--after]
      Opens each screen listed in screens.json in a headless browser, saves a screenshot to
      <review dir>/screens/<id>.png (or <id>-after.png) and every visible element's style values, with its place,
      to <review dir>/values.json (or values-after.json).

  python3 migrate.py review   <review dir> --app owner/repo [--made ISO time]
      Compares values.json with values-after.json element by element. Every style value that changed becomes a
      change (grouped by kind, from and to, with all its places); values that stayed the same are counted as
      matched. Writes <review dir>/review.json, the file Stylist's review mode reads.

  python3 migrate.py colours  <review dir>
      Reads values.json and prints Stylist colour settings that match the app, worked out by Stylist itself
      (dist/index.html, so run build.py first): the neutrals' direction (warm), the accent (black or the nearest hue,
      with its Muted-Vivid "sat") and support (from the neutrals, or a second brand colour). Paste them into the setup's
      "settings" (MIGRATE.md step 6) and adjust if the app says otherwise.

  python3 migrate.py progress <review dir> <started|captured|mapped|ready|applying|applied> [--screens N]
                              [--changes N] [--places N] [--note "text for the user"] [--pr <pull request link>]
      Writes <review dir>/progress.json, which Stylist's Move onto Stylist screen reads every 15 s.

screens.json: [{"id": "start", "name": "Start", "path": "/", "w": 1440, "h": 900,
                "steps": [{"click": "text=New drawing"}, {"wait": 800}]}, ...]
  id: letters, digits and dashes. w×h: the viewport (390×844 for a phone). steps: optional, to reach the screen.
The review dir is normally <app>/.stylist/review, committed on the app's stylist-review branch.
Needs Python 3 and Playwright (pip install playwright); uses the browser Playwright finds, else the installed Chrome.
"""
import asyncio
import json
import re
import sys
from collections import defaultdict
from datetime import datetime, timezone
from pathlib import Path

STEPS = ["started", "captured", "mapped", "ready", "applying", "applied", "merging"]
# style kind → (review category, label)
KINDS = {"color": ("colours", "Text colour"), "background": ("colours", "Background"), "border": ("colours", "Border colour"),
         "radius": ("corners", "Corners"), "shadow": ("shadows", "Shadow"), "font": ("type", "Font"), "size": ("type", "Type size"),
         "weight": ("type", "Weight"), "height": ("sizes", "Control height")}

TEXT_KINDS = {"color", "font", "size", "weight"}

# every visible element: a stable path (to match the same element before and after), its box, and its style values
GRAB = r"""() => {
  const out = [], path = el => { const p = []; for (let e = el; e && e !== document.body; e = e.parentElement) {
      const i = e.parentElement ? [...e.parentElement.children].indexOf(e) : 0; p.unshift(e.tagName.toLowerCase() + ':' + i) } return p.join('/') };
  for (const el of document.querySelectorAll('body *')) {
    const r = el.getBoundingClientRect(); if (r.width < 1 || r.height < 1) continue;
    const s = getComputedStyle(el); if (s.visibility === 'hidden' || s.display === 'none' || +s.opacity === 0) continue;
    const v = {}, set = (k, x) => { if (x && x !== 'none' && x !== 'rgba(0, 0, 0, 0)' && x !== '0px' && x !== 'normal') v[k] = x };
    const text = [...el.childNodes].some(n => n.nodeType === 3 && n.textContent.trim());
    // text changes are outlined on the text itself, not the whole element (padding, fixed heights, flex boxes)
    let tbox = null;
    if (text) { const rs = []; for (const n of el.childNodes) if (n.nodeType === 3 && n.textContent.trim()) {
        const g = document.createRange(); g.selectNodeContents(n); for (const q of g.getClientRects()) if (q.width && q.height) rs.push(q) }
      if (rs.length) { const x = Math.min(...rs.map(q => q.left)), y = Math.min(...rs.map(q => q.top));
        tbox = [x, y, Math.max(...rs.map(q => q.right)) - x, Math.max(...rs.map(q => q.bottom)) - y].map(Math.round) } }
    if (text) { set('color', s.color); set('font', s.fontFamily.split(',')[0].replace(/["']/g, '').trim()); set('size', s.fontSize); set('weight', s.fontWeight) }
    set('background', s.backgroundColor);
    if (parseFloat(s.borderTopWidth) > 0) set('border', s.borderTopColor);
    set('radius', s.borderTopLeftRadius); set('shadow', s.boxShadow);
    if (/^(button|input|select|textarea)$/i.test(el.tagName) || el.getAttribute('role') === 'button') set('height', Math.round(r.height) + 'px');
    if (Object.keys(v).length) out.push({ path: path(el), box: [r.x, r.y, r.width, r.height].map(Math.round), ...(tbox ? { tbox } : {}), text: text ? el.textContent.trim().slice(0, 40) : '', v });
  }
  return out }"""

# before measuring and taking the screenshot: no smooth scrolling (a link to a section of the page scrolls instantly),
# web fonts loaded, running animations and transitions finished, and the scroll position still for a few frames, so
# the outlines drawn from the measured boxes land on the picture
NO_SMOOTH = "html,body,*{scroll-behavior:auto!important}"
SETTLE = r"""async () => {
  try { await document.fonts.ready } catch (e) {}
  for (const a of document.getAnimations()) { try { if (a.effect && a.effect.getTiming().iterations !== Infinity) a.finish() } catch (e) {} }
  const frame = () => new Promise(r => requestAnimationFrame(() => r()));
  let last = '', still = 0;
  for (let i = 0; i < 120 && still < 4; i++) { await frame(); const now = scrollX + ',' + scrollY; still = now === last ? still + 1 : 0; last = now }
  await frame() }"""


def die(msg):
    sys.exit("migrate: " + msg)


async def capture(url, screens_file, review_dir, after):
    from playwright.async_api import async_playwright
    screens = json.loads(Path(screens_file).read_text(encoding="utf-8"))
    out_dir = Path(review_dir)
    (out_dir / "screens").mkdir(parents=True, exist_ok=True)
    values = {"url": url, "captured": datetime.now(timezone.utc).isoformat(timespec="seconds"), "screens": [], "elements": {}}
    async with async_playwright() as p:
        try:
            browser = await p.chromium.launch(args=["--no-sandbox"])
        except Exception:
            browser = await p.chromium.launch(channel="chrome", args=["--no-sandbox"])
        for s in screens:
            if not re.fullmatch(r"[A-Za-z0-9-]+", s.get("id", "")):
                die(f"screen id {s.get('id')!r}: use letters, digits and dashes")
            w, h = int(s.get("w", 1440)), int(s.get("h", 900))
            page = await browser.new_page(viewport={"width": w, "height": h}, reduced_motion="reduce")
            await page.goto(url.rstrip("/") + s.get("path", "/"), wait_until="load")
            await page.add_style_tag(content=NO_SMOOTH)
            await page.wait_for_timeout(800)
            for step in s.get("steps", []):
                if "click" in step:
                    await page.click(step["click"])
                if "fill" in step:
                    await page.fill(step["fill"], step.get("value", ""))
                await page.wait_for_timeout(int(step.get("wait", 400)))
            name = f"{s['id']}{'-after' if after else ''}.png"
            # measure and take the picture back to back, once the page has settled
            await page.evaluate(SETTLE)
            values["elements"][s["id"]] = await page.evaluate(GRAB)
            await page.screenshot(path=str(out_dir / "screens" / name), animations="disabled")
            values["screens"].append({"id": s["id"], "name": s.get("name", s["id"]), "w": w, "h": h, "file": "screens/" + name})
            await page.close()
            print(f"captured {s['id']}: {len(values['elements'][s['id']])} elements")
        await browser.close()
    f = out_dir / ("values-after.json" if after else "values.json")
    f.write_text(json.dumps(values), encoding="utf-8")
    print(f"wrote {f}")


async def colours(review_dir):
    from playwright.async_api import async_playwright
    page_file = Path(__file__).resolve().parent / "dist" / "index.html"
    if not page_file.exists():
        die(f"{page_file} is missing: run python3 build.py in Stylist first")
    values = json.loads((Path(review_dir) / "values.json").read_text(encoding="utf-8"))
    async with async_playwright() as p:
        try:
            browser = await p.chromium.launch(args=["--no-sandbox"])
        except Exception:
            browser = await p.chromium.launch(channel="chrome", args=["--no-sandbox"])
        page = await browser.new_page()
        await page.route(re.compile(r"https://fonts\..*"), lambda r: r.abort())
        await page.goto(page_file.as_uri())
        await page.wait_for_timeout(300)
        out = await page.evaluate("v => suggestColours(v)", values)
        await browser.close()
    print(json.dumps(out["settings"]))
    for line in out["why"]:
        print("  " + line)


def slug(x):
    return re.sub(r"[^a-z0-9]+", "-", str(x).lower()).strip("-")[:24] or "x"


def review(review_dir, app, made):
    d = Path(review_dir)
    try:
        before = json.loads((d / "values.json").read_text(encoding="utf-8"))
        after = json.loads((d / "values-after.json").read_text(encoding="utf-8"))
    except FileNotFoundError as e:
        die(f"{e.filename} is missing: run capture, then capture --after")
    after_shots = {s["id"]: s for s in after["screens"]}
    changes, matched = {}, defaultdict(int)
    fonts = set()
    for s in before["screens"]:
        a_els = {e["path"]: e for e in after["elements"].get(s["id"], [])}
        for e in before["elements"].get(s["id"], []):
            fonts.update(x for x in [e["v"].get("font")] if x)
            ae = a_els.get(e["path"])
            if not ae:
                continue
            for kind, frm in e["v"].items():
                to = ae["v"].get(kind)
                cat, label = KINDS.get(kind, ("other", kind))
                if to is None or to == frm:
                    matched[cat] += 1
                    continue
                cid = f"{cat}-{slug(frm)}-to-{slug(to)}" if kind not in ("font", "weight") else f"{kind}-{slug(frm)}-to-{slug(to)}"
                c = changes.setdefault(cid, {"id": cid, "category": cat, "kind": label, "from": frm, "to": to,
                                             "label": f"{frm} → {to}", "places": 0, "where": {},
                                             **({"note": label} if cat in ("colours", "type") else {})})
                c["places"] += 1
                # a text change is outlined on the text; any other change on the element
                c["where"].setdefault(s["id"], []).append(e.get("tbox") if kind in TEXT_KINDS and e.get("tbox") else e["box"])
                if cat == "colours":
                    c["swatch"] = {"colour": frm}
                elif cat == "corners":
                    c["swatch"] = {"radius": frm}
                elif cat == "shadows":
                    c["swatch"] = {"shadow": frm}
                elif cat == "type" and kind == "size" and "sample" not in c:
                    c["sample"] = {"text": e.get("text") or "Sample text", "font": e["v"].get("font", ""), "from": frm, "to": to}
    screens = [{"id": s["id"], "name": s["name"], "w": s["w"], "h": s["h"], "before": s["file"],
                **({"after": after_shots[s["id"]]["file"]} if s["id"] in after_shots else {})} for s in before["screens"]]
    order = ["colours", "corners", "shadows", "type", "sizes", "other"]
    out = {"format": 1, "app": app, "made": made or datetime.now(timezone.utc).isoformat(timespec="seconds"),
           "fonts": sorted(fonts), "screens": screens,
           "changes": sorted(changes.values(), key=lambda c: (order.index(c["category"]) if c["category"] in order else 9, -c["places"])),
           "matched": [{"category": k, "places": n} for k, n in matched.items()]}
    (d / "review.json").write_text(json.dumps(out, indent=1), encoding="utf-8")
    places = sum(c["places"] for c in out["changes"])
    print(f"wrote {d / 'review.json'}: {len(screens)} screens, {len(out['changes'])} changes in {places} places, "
          f"{sum(matched.values())} values unchanged")
    return out


def progress(review_dir, step, extra):
    if step not in STEPS:
        die(f"step must be one of {', '.join(STEPS)}")
    d = Path(review_dir)
    d.mkdir(parents=True, exist_ok=True)
    p = {"step": step, "at": datetime.now(timezone.utc).isoformat(timespec="seconds"), **extra}
    (d / "progress.json").write_text(json.dumps(p, indent=1), encoding="utf-8")
    print(f"wrote {d / 'progress.json'}: {step}")


def opts(args, names):
    out, rest, i = {}, [], 0
    while i < len(args):
        a = args[i]
        if a.startswith("--") and a[2:] in names:
            kind = names[a[2:]]
            if kind is bool:
                out[a[2:]] = True
                i += 1
                continue
            if i + 1 >= len(args):
                die(f"{a} needs a value")
            out[a[2:]] = kind(args[i + 1])
            i += 2
        else:
            rest.append(a)
            i += 1
    return out, rest


def main():
    if len(sys.argv) < 2 or sys.argv[1] in ("-h", "--help"):
        print(__doc__)
        return
    cmd, args = sys.argv[1], sys.argv[2:]
    if cmd == "capture":
        o, rest = opts(args, {"after": bool})
        if len(rest) != 3:
            die("capture <app url> <screens.json> <review dir> [--after]")
        asyncio.run(capture(rest[0], rest[1], rest[2], o.get("after", False)))
    elif cmd == "review":
        o, rest = opts(args, {"app": str, "made": str})
        if len(rest) != 1 or "app" not in o:
            die("review <review dir> --app owner/repo")
        review(rest[0], o["app"], o.get("made"))
    elif cmd == "colours":
        if len(args) != 1:
            die("colours <review dir>")
        asyncio.run(colours(args[0]))
    elif cmd == "progress":
        o, rest = opts(args, {"screens": int, "changes": int, "places": int, "note": str, "pr": str})
        if len(rest) != 2:
            die("progress <review dir> <step> [--screens N] [--changes N] [--places N] [--note text] [--pr link]")
        if "pr" in o and not re.match(r"https://github\.com/[\w.-]+/[\w.-]+/pull/\d+$", o["pr"]):
            die("--pr must be the pull request's link, like https://github.com/owner/repo/pull/12")
        progress(rest[0], rest[1], o)
    else:
        die(f"unknown command {cmd!r}: capture, colours, review or progress")


if __name__ == "__main__":
    main()
