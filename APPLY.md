# Applying a Stylist setup

For AI assistants and agents (and people in a terminal). A **Stylist setup** is a message or a `.md` file that
starts with "Apply this Stylist setup to <app>". It holds the app's style settings as JSON, and sometimes logos
changed in Stylist after it. Applying it means writing the app's Stylist files from it.

## Steps
1. **Get Stylist:** clone https://github.com/g-ab/stylist and run `python3 build.py` in it.
   Needs Python 3, `pip install playwright` and `python3 -m playwright install chromium`
   (or an installed Chrome, with `STYLIST_CHROME=/path/to/chrome`).
2. **Save the setup** to a file exactly as it is (a pasted message: save it verbatim; an attached file: use it as is).
   If it says "on its <branch> branch (not merged yet)", the app was moved onto Stylist on that branch and isn't merged:
   check that branch out first and apply it there. `export.py` stops if the app folder is on another branch.
3. **Run** `python3 <stylist>/export.py <app folder> <setup file>` (the app folder is usually the repo root).
4. **Read what it printed** and act on it:
   - **Exit code 0, app already styled:** it lists every token value that changed and the files it updated.
     Check the app in light and dark mode, show the user the "Changed tokens" list, then commit
     (one restyle per commit, the list in the message).
   - **Exit code 0, first time** (the app had no `stylist.json`): it added the Stylist files and a Stylist
     section to the app's `AGENTS.md`. Then connect the app to them, below.
   - **Exit code 2:** the setup wasn't made from the app's current style (the app wasn't loaded in Stylist first,
     or it changed since), something in the app changed since the setup was made (the theme file edited by hand,
     a logo replaced), or a logo arrived damaged. Show the message to the user and stop. Never overwrite.
     They resolve it in Stylist (load the app again: app menu → Reload from GitHub, or Open from GitHub on the start screen) and send a new setup.
   - **"Removed in Stylist":** those logos were removed in Stylist but are still in the app. Ask before deleting.
   - **"The app loads Google fonts itself":** `stylist-theme.css` loads the fonts it uses. Remove the listed lines
     (the font link and its preconnects) in the same commit, so a font changed in Stylist is the one the app shows.

## First time: connecting the app
1. Load the files before the app's own styles, in this order: `stylist-theme.css`, `app-tokens.css`,
   `stylist-icons.css`, then `brand/brand.css` if there is one.
2. Switch the app's styles to the tokens **one area per commit**, without changing its layout:
   colours, corners (`--radius-*`), shadows (`--shadow-*`), control heights (`--control-*`, `--bar-height`),
   spacing (`--space-*`, `--bar-gap`), focus (`--focus-ring`), letter spacing (`letter-spacing: var(--tracking-normal)` on body),
   motion (`--motion-*`, `--ease-*`), icons, logos.
3. Values the app needs that aren't Stylist's (a brand colour for one feature, say) go in `app-tokens.css`.
   Never edit `stylist-theme.css` by hand: it's regenerated.
4. With shadcn or Radix, the theme file uses the library's own variable names: import it after the library's styles.
5. **Fill `components.json`** so Stylist's Custom tab shows the app's own components, styled live. List the
   components that make the app recognisable and aren't plain controls (a canvas, a card, a toolbar, a title bar…),
   up to about 8. Each entry is `{"name", "html", "css"}`:
   - `html`: a small, static snapshot of the component as the app renders it, with realistic content.
   - `css`: the styles it needs, self-contained, using the tokens (`var(--radius-lg)`, `var(--button-area-main-action-enabled)`, `var(--copy-neutral-awake)`…) wherever
     the app does. No build step, no external images or fonts (inline SVG is fine).
   - `tokens` is optional: Stylist works out which tokens each one uses.
   Keep `"app"` at the top as the app's name. Commit it on its own.

## Other requests
- **"upgrade Stylist":** run `python3 <stylist>/export.py <app folder>` with no setup. It reads which Stylist made
  the app's files and rewrites them for the current one. It prints:
  - "Upgrade: … made with Stylist X, now Y. New since then: …": what the upgrade brings.
  - "No token values changed": expected; the look stays the same. If it lists **changed** tokens instead, show
    them to the user before committing. **New** tokens are fine: they're additions the app doesn't use yet.
    After committing the upgrade, **offer to connect them**: say what each new token styles and where the app
    would use it, and on a yes wire them in, one area per commit, without changing anything else.
  - "Changed on purpose in X" (a major version, e.g. 3.0): values the new version changes deliberately, listed in
    Stylist's CHANGELOG under "Upgrading". Show the list, check the app in light and dark mode, and commit them with
    the upgrade. Anything under "Changed tokens" after it is unexpected: show it and ask before committing.
  - "Older token names in the app's code, no longer written": names Stylist renamed and then removed. Switch each to
    the new name shown, in the same commit as the upgrade, or those styles break.
  - "Older token names in the app's code": names Stylist renamed. They keep working (the theme keeps the old
    name pointing to the new one); offer to switch them, in a separate commit.
  - "--stylist- names in the app's code" (shadcn and Radix, since 3.0): these are no longer written; each token
    goes by its own name now. Switch each to the name shown, in the same commit as the upgrade, or it stops working.
  Commit as "Upgrade Stylist to Y" with what's new.
- **Writing new styles:** use the semantic tokens (`--copy-…`, `--icon-…`, `--area-…`, `--border-…`, by role and
  relevance) and, for buttons, fields, menus, overlays and snackbars, the component tokens (`--button-area-main-action-hovered`…);
  not the scales (`--gray-7`) or the older role names (`--text`, `--accent`). Stylist's `docs/colour-system.md` lists them.
  A primitive the app needs goes in app-tokens.css as an app token, never straight into the code. With Tailwind (shadcn),
  Tailwind's palette is off: write Stylist's tokens as classes, `bg-(--area-neutral-soft)`. export.py lists Tailwind
  palette classes and primitives it finds in the app's code.
- **A section in the opposite mode** (a card, hero or band that's dark on a light page): only when the app's design already has one, or
  the user asks. Cards, dialogs and menus follow the page. Mark the section and use the same tokens inside it, never new colours:
  Plain CSS `data-theme="inverse"`, shadcn `class="inverse"` (and remove the app's own `@custom-variant dark` line, the theme has one),
  Radix a nested `<Theme>` whose `appearance` is the other mode. Give it a background, `--area-page` or `--area-surface`.
- **A brand .zip** (Stylist's "Download brand files"): replace the files in the app's `brand/` with it.
- **The app gets a new component, or one changes a lot:** update its entry in `components.json` in the same
  commit (First time, step 5), so Stylist's Custom tab stays true to the app.
