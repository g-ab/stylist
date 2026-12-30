# Stylist
A visual editor for your app's look. Set colours, type, corners, shadows, spacing, icons, motion and logos with a live preview, then hand the result to your app's AI agent, which applies it to the code. Works with plain **CSS**, **shadcn** or **Radix Themes**.

Use it at https://g-ab.github.io/stylist/: nothing to install.

## What it does
Stylist doesn't replace your component library: it decides how it looks. It defines what can be styled (colour, type, letter spacing, corners, shadows, focus and control heights, spacing, icons, motion and brand assets) and writes it as design tokens: CSS variables your app reads. Change the style later and only the token values change; your app's code stays as it is.

**What you need:** your app in a Git repo (on GitHub, Stylist opens it directly; a private repo needs a read-only token, which Stylist helps you make), and an AI assistant that can work in that repo and run commands (Claude, Codex, Cursor…). Without one, you can run the same steps yourself (see *Without an AI*).

## Using it with your app
Your app keeps its Stylist files in its own repo: `stylist.json` (your settings), `stylist-theme.css` (the tokens), `app-tokens.css` (the app's own extra tokens), `stylist-icons.css`, `components.json` (the app's components, for Stylist's preview) and `brand/` (logos). The AI keeps them up to date; you never edit them by hand.

### Style a new app
1. Open https://g-ab.github.io/stylist/ and choose **Start new**: the Style's name, its library (CSS, shadcn or Radix) and a Style (Stylist, Soft or Dense: corners, type, spacing and the rest). Colour starts the same in every Style: grey neutrals and a black accent.
2. Design the style, then **Send to agent** (top right), then **Copy** or **Download file**.
3. Paste it in your app's AI chat: nothing else to type. (A downloaded file: attach it and say **"apply this"**.)

The setup's first line asks the AI to apply it and links to [APPLY.md](APPLY.md), the steps any AI follows: it gets Stylist and runs `export.py`, which adds the Stylist files and a Stylist section to the app's `AGENTS.md` (so "restyle the app" and "upgrade Stylist" work later, with any AI). Then it connects the app's styles to the tokens one area at a time (colours, corners, shadows, spacing…) without changing the layout, and lists the app's own components in `components.json` so Stylist's **Custom** tab can show them. Logos you added in the Brand tab travel with it.

### Restyle an app
1. Load its current style: on Stylist's start screen, **Open from GitHub**, type the repo (e.g. `g-ab/cast`) or paste its link, then **Open**. Already loaded earlier? The app menu (its name, top centre) → **Reload from GitHub**.
2. Change the style.
3. **Send to agent**, then paste it in the app's AI chat (or attach the file and say **"apply this"**).

The AI runs `export.py` with your setup, shows which values changed, and commits. It stops without writing anything if the setup wasn't made from the app's current style (load the app first, as in step 1) or if someone edited the theme file by hand. Then load the app in Stylist: its Custom tab lists each hand edit, to match with Stylist's controls or revert. Stylist doesn't keep hand edits to its own tokens, since its palettes are what guarantee contrast; a value the app added can move to its own tokens.

**Fonts:** Google fonts load from the theme file, so changing a font in Stylist is all it takes. A font file you uploaded yourself doesn't travel yet: add it to the app separately.

**Logos:** only the ones you changed in Stylist travel with the setup; the app keeps the others as they are. The panel shows what's included. The export stops instead of overwriting if a logo arrived damaged or changed in the app since you loaded it. Very large logos (over 30 KB in total) don't fit: the panel says so, and you use Brand tab → **Download brand files** instead.

Stylist remembers the app, and the repo you typed. The app menu's **Copy link to this app** gives an address that opens Stylist with the app already loaded (`?app=owner/repo`). Only on the Stylist website.

**Private repos:** when Stylist can't see the repo, it asks for a token. The link it gives opens GitHub's token page already set to read-only and 7 days; pick the repo, generate, paste. Stylist keeps it for that tab unless you tick **Remember on this browser**, sends it only to GitHub, and **Forget GitHub token** in the app menu removes it. A repo with no Stylist files says **Your app isn't on Stylist yet**. No repo? On the start screen, **Open app style** and pick the files, or drop them anywhere. **Close app** in the app menu brings back the start screen.

### Upgrade an app
1. In the app's AI chat, say **"upgrade Stylist"**.

The AI runs `export.py` with no new settings. For apps made with Stylist 2.0 or later (an older app: load it in Stylist and send it again instead), it reads which Stylist version made the app's files (Stylist's own version shows next to its name, top left), rewrites them for the latest one, and tells you what's new. Nothing the app already has changes, except what a major version changes on purpose (3.0: see [CHANGELOG](CHANGELOG.md), "Upgrading"), which the report lists apart: new settings start at values that keep the look, and renamed tokens keep their old names working, with a list of where the app's code still uses them. If the upgrade brings new tokens, the AI offers to connect them, separately.

### Without an AI
Run the same thing yourself from a copy of this repo:
```
python3 build.py
python3 export.py path/to/your-app setup.md   # style a new app, or restyle (setup.md = what you copied or downloaded)
python3 export.py path/to/your-app            # upgrade
```
For a new app, you then connect its styles to the tokens yourself, following [APPLY.md](APPLY.md) (First time).

### Moving an app that has its own CSS
Connect its repo on the start screen. With no Stylist files there, Stylist shows **Move onto Stylist**: copy the line into
a Claude Code session on that repo. Your assistant follows [MIGRATE.md](MIGRATE.md): it runs the app, captures its screens,
connects its styles to Stylist's tokens on a `stylist-review` branch and captures them again. Your Stylist tab shows its
progress, then opens the **review**: screen by screen, compare Now and the Overlay with the changes, to see where Stylist's
steps differ from your app (nothing to choose: every change uses the token). **Done** gives one line to paste back; once the
assistant has applied it, the editor opens with your app from the `stylist-review` branch. Its matched look is its own Style,
under "Your app" in the Style dropdown: try Stylist, Soft or Dense there, and pick your app's Style again to go back. Your assistant opens a draft pull request for it: restyle as much as you like, then merge the pull request when you're ready.

### How your app's AI knows what to do
Requests like "restyle the app" only work because the app's instructions file explains them. `export.py` takes care of it: the first time, it adds a Stylist section to the app's `AGENTS.md` (read by most AI tools) and, if the app has no `CLAUDE.md`, creates one that points to it (Claude reads that name). Every later run refreshes that section, so it follows Stylist's updates. Your own notes in those files are never touched: only the part between the `stylist:start` and `stylist:end` markers. The text it adds: [templates/agents-block.md](templates/agents-block.md).

## Working on it
```
pip install -r requirements-dev.txt && python3 -m playwright install chromium
python3 build.py          # src/ → dist/index.html
python3 tests/run.py      # the checks; all must pass before publishing
python3 export.py APP_DIR [SETUP]   # style, restyle or upgrade an app from "Send to agent"
```
`dist/index.html` is a single self-contained page; open it in a browser to try it locally.

See `CLAUDE.md` for the rules (publishing, compatibility) and `docs/interface.md` for how Stylist works and what it exports.
