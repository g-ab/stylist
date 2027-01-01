# Moving an app onto Stylist

For AI coding assistants (Claude Code on the web or desktop first). The user pasted
"Move github.com/<owner>/<repo> onto Stylist: follow …/MIGRATE.md" from Stylist's **Move onto Stylist** screen.
Their Stylist tab stays open and reads the app's `stylist-review` branch every 15 seconds, so they see your progress there.

**The goal:** the app has its own CSS and no Stylist files. Afterwards it reads Stylist's tokens, looks the same (its values
translated onto Stylist's steps, which become the app's own Style), and opens in Stylist like any app. Stylist's review shows
where those steps differ from the app. The user can switch to one of Stylist's Styles later, in the editor.

**Rules**
- Work only on a branch named `stylist-review`. **Never push to the default branch**: the move reaches it through a pull
  request that the user merges when they're ready (step 12).
- Push after every step below: that's how the user's tab knows where you are.
- Don't change layout, content or behaviour: only where style values come from.
- When you need the user (how to start the app, a login), ask in the chat **and** say it in the progress note,
  so it shows in their Stylist tab: `migrate.py progress … --note "Waiting for you in Claude Code: how do I start the app?"`.

`<stylist>` below is your clone of Stylist; `$REVIEW` is `.stylist/review` in the app (in the Stylist folder, if the
app keeps its Stylist files in a sub-folder).

## Steps
1. **Get Stylist:** clone https://github.com/g-ab/stylist and run `python3 build.py` in it. Needs Python 3 and
   Playwright (`pip install playwright`). Claude Code's cloud sessions come with Chrome installed, which
   Playwright uses; elsewhere, `python3 -m playwright install chromium`.
2. **Start the branch:** you need to push to this repo. If you can't, stop and tell the user: the move can't happen
   without it. `git checkout -b stylist-review`, then
   `python3 <stylist>/migrate.py progress $REVIEW started`, commit ("Stylist review: started") and push.
3. **Run the app** the way its README or `package.json` says (`npm install`, `npm run dev`…), in the background,
   and note its local URL. If it needs a login, environment keys or data to show its screens, ask the user for a test
   login or demo data. Without them, capture what's reachable and say so in the note.
4. **List the screens** that show the app's look in `$REVIEW/screens.json`: usually 3–12. The main screens at desktop
   size (1440×900), the one or two most used also at phone size (390×844), and dialogs or states that only appear
   after a click (`steps`). Format: `python3 <stylist>/migrate.py --help`.
5. **Capture the app as it is:** `python3 <stylist>/migrate.py capture <app url> $REVIEW/screens.json $REVIEW`.
   Look at the screenshots in `$REVIEW/screens/`: fix `screens.json` and capture again if a screen is wrong or blank.
   Then `migrate.py progress $REVIEW captured --screens <n>`, commit and push.
   The browser can't load web fonts or other outside sites: screenshots use stand-in fonts. That's expected.
6. **Choose Stylist settings that reproduce the look** (the user's line says "matching its look"):
   - **Style controls:** from `$REVIEW/values.json`, find the app's most used corner radius, shadows, fonts, control
     heights, spacing unit and base text size. Settings: `"style": "app"`, those controls (`radius`, `pill`, `ui`, `mono`,
     `unit`, `heights` in units of `unit`, `tracking`, `shadow`, `focus`, `icons`) and `"appStyle": {"fs": <base text size in px>,
     "inset": <px>, "pad": <card padding in units>}`. Stylist makes the app's own Style from them, named after the app.
   - **Colour:** `python3 <stylist>/migrate.py colours $REVIEW` prints colour settings worked out by Stylist: `neutrals`
     (0 cool, 50 grey, 100 warm), `accent` (`"black"`, or `"hue"` with its family `accentHue`) with its Muted–Vivid
     `accentStrength`, and `support` (`"neutrals"`, or `"harmony"` with `"harmony": "custom"` and `"supportHue"` for a
     second brand colour). Use them unless the app clearly says otherwise; set `containers` (0–100) if its cards and
     panels are tinted, not white.

   Write a setup file, `Apply this Stylist setup to <app>` followed by a JSON block
   `{"app": "<name>", "target": "css" | "shadcn" | "radix", "settings": {…}}`. The settings keys are those of
   `stylist.json` (example: `tests/sample-app/stylist.json` in Stylist; defaults in `DEFAULTS`, `src/js/01-setup.js`, under the code's short names, which `SETTING_NAMES` in
   `src/js/02-app-layer.js` maps to these); keys
   you leave out take Stylist's defaults. Run `python3 <stylist>/export.py <app> <setup file>`:
   the first time it writes every Stylist file and a Stylist section in the app's `AGENTS.md`.
7. **Connect the app to the tokens**, as in APPLY.md, "First time: connecting the app": load the files, then switch the
   app's styles to the tokens one area per commit, each hard-coded value to the nearest token. A value no token
   should replace (a one-off brand colour) goes in `app-tokens.css` with its exact value, so it doesn't change. A
   part that's dark on a light page gets no colours of its own: mark it as an inverse section (APPLY.md). Fill
   `components.json`. Then `migrate.py progress $REVIEW mapped`, commit and push.
8. **Capture with the changes and write the review:**
   `python3 <stylist>/migrate.py capture <app url> $REVIEW/screens.json $REVIEW --after`, then
   `python3 <stylist>/migrate.py review $REVIEW --app <owner>/<repo>`. Every value that differs between the two
   captures becomes a change in `review.json`, with its places. The review is awareness only: the user sees where
   Stylist's steps differ from the app; every change uses the token. Read its summary and the list: each change should
   be a small, deliberate move to a token. If anything else changed (layout, a value for no reason), fix the code and
   capture `--after` again. Don't commit `values.json` or `values-after.json` (they're large; add them to the
   app's `.gitignore`). Then
   `migrate.py progress $REVIEW ready --screens <n> --changes <n> --places <n>`, commit ("Stylist review: ready")
   and push. Tell the user the review is ready in their Stylist tab.
9. **Wait for the user's line**, from Stylist's Done:
   `Apply the Stylist review on stylist-review (made <time>).`
   Apply it only if `<time>` is the `made` in `review.json`.
10. **Apply:** right away, `migrate.py progress $REVIEW applying --note "Got your line: applying it"`, commit and push,
    so the user's tab shows the line arrived. Every change already uses its token. Remove the review's screenshots and
    `review.json` (keep `progress.json`), commit and push.
11. **Open a draft pull request** from `stylist-review` into the default branch, titled "Move <app> onto Stylist", with
    the commits by area and the changes applied. Then
    `migrate.py progress $REVIEW applied --pr <its link>`, commit and push: the user's Stylist tab opens the app in the
    editor from `stylist-review`, with a link to the pull request. **Don't merge it.** Tell the user they can restyle
    it as much as they like and merge when they're ready.
    If you can't open a pull request (no permission, no tool for it), don't push anywhere else: give the user this
    link to open it themselves, `https://github.com/<owner>/<repo>/compare/<default branch>...stylist-review?expand=1`,
    and run `migrate.py progress $REVIEW applied --note "Open the pull request: <that link>"`.
12. **While it isn't merged:** setups the user sends from Stylist say "on its stylist-review branch": apply them on that
    branch and push (the pull request updates by itself). `export.py` stops if the app folder is on another branch.
    When the user says they're ready: delete `.stylist/review` on the branch (commit "Stylist review: done"), push,
    and mark the pull request ready for review. The user merges it (or asks you to). After the merge, delete the
    branch. Stylist then reads the default branch (Reload from GitHub switches by itself).

## If the app changes before the review is done
Run steps 5–8 again (capture as is from the default branch's code, connect, capture `--after`, `review`): the new
`made` time starts a fresh review in Stylist.

## Files Stylist reads (on `stylist-review`, in `$REVIEW`)
- `progress.json`: `{"step": "started" | "captured" | "mapped" | "ready" | "applying" | "applied", "at", "screens"?, "changes"?, "places"?, "note"?, "pr"?}`.
  `pr`: the pull request's link, once it's open; Stylist links to it from the editor.
  `note` shows in the user's tab as "From your assistant: …". Write it at every step: after 10 minutes with no new
  step or note, the tab tells the user you may be waiting for them.
- `review.json`: `{"format": 1, "app", "made", "fonts": [...], "screens": [{"id", "name", "w", "h", "before", "after"}],
  "changes": [{"id", "category": "colours" | "corners" | "shadows" | "type" | "sizes", "from", "to", "label", "note"?, "places",
  "where": {"<screen id>": [[x, y, w, h], …]}, "swatch"?, "sample"?}], "matched": [{"category", "places"}]}`. Boxes are in pixels
  of that screen's capture: a text change (colour, font, size, weight) is outlined on the text itself, any other change on
  the element. `migrate.py capture` measures and takes the picture once the page has settled (no smooth scrolling, fonts
  loaded, animations finished, reduced motion), so the outlines land on the picture. `migrate.py review` writes it; edit `label` or `note` to make a change clearer if needed.
- `screens/<id>.png` and `screens/<id>-after.png`: the captures.
