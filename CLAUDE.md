# Stylist: rules for working on this repo

Stylist is a UI styling tool.

## Layout
- `src/index.html`: the page shell, with three placeholders (`/*@stylist:css*/`, `/*@stylist:icons*/`, `/*@stylist:js*/`).
- `src/css/NN-*.css`: styles, joined in file-name order.
- `src/js/NN-*.js`: one script, split by feature and joined in file-name order. **All files share one scope**: order matters, and a `const` used at load time must be declared in an earlier file.
- `src/data/icons.json`: the embedded icon paths (Lucide, Tabler, Phosphor). Don't hand-edit; regenerate from npm if the sets change.
- `build.py` → `dist/index.html`, byte-exact concatenation (`stylist-theme.css` and `app-tokens.css` at the root first, then `src/css`). `dist/` is committed because it's what gets published.
- `APPLY.md`: the steps an AI follows to apply a setup; every setup links to it, so keep it current with `export.py`.
- `MIGRATE.md` and `migrate.py`: moving an app with its own CSS onto Stylist (the Move onto Stylist screen links to MIGRATE.md). It defines the files on the app's `stylist-review` branch that Stylist reads (`18-move.js`, `19-review.js`): change both sides together.
- `export.py`: styles, restyles or upgrades an app's folder from a pasted setup, using `dist/index.html` headless (so build first). It also keeps the app's AI instructions current from `templates/agents-block.md`: change that file when the requests or steps change.
- `tests/run.py`: the checks; `tests/sample-app/`: a real package from the current version, the app the tests open, upgrade and send.
- `docs/interface.md`: how Stylist works: the screen, the settings, the package, restyling and moving an app.
- `docs/colour-system.md`: the colour system: primitives, UI element and component tokens, library names.

## Before building anything
1. **Find where gab meets it.** Name the path from the change to something a person sees or an app receives: a control
   or view in Stylist, a file in the package, a line export.py writes, a step in APPLY.md or MIGRATE.md. If there is no
   such path, stop and say so before writing code.
2. **Say it in the plan.** Every proposed change gets one line, "Where you'll see it: …", so gab can catch a wrong
   assumption before it's built.
3. **Check the docs against the code** before relying on them.
4. **Retiring something removes it.** Its code, checks, docs and CHANGELOG line go in the same commit; nothing is left
   in place for later.
5. **The checks guard this:** `tests/run.py` fails on a function nothing calls and on an export format the Export view
   doesn't offer (check 11b).

## Every change
1. Edit `src/`, never `dist/index.html` by hand.
2. `python3 build.py && python3 tests/run.py`: all checks must pass. Add a check when you fix a bug that could come back.
3. Update `docs/interface.md` in the same commit when behaviour, tokens, the package or the framework change, and `CHANGELOG.md` for anything gab would notice.
4. Commit; one feature or fix per commit.

## Publishing
- **GitHub Pages publishes automatically:** every push to `main` runs `.github/workflows/pages.yml`, which checks that `dist/` was rebuilt, runs the tests and deploys `dist/` to https://g-ab.github.io/stylist/. A failing check means nothing gets published.

## Rules that keep apps safe
**Stylist 1.0 is the first version.** There is no earlier one: no code, doc or check translates, renames or lists anything from
before it, and none should be added.

An app upgrades with `export.py <app>` (no setup): it rewrites the app's files with the current Stylist and **must never change a
value the app already has**.
- **`VERSION`** (`02-app-layer.js`, now 1.0) is shown in the panel and written into `stylist.json` and the theme's header. Bump
  the minor when Stylist can style something new.
- **Token names follow the convention in `docs/colour-system.md` and don't change.** One name per token, in every export.
- **Adding a setting:** give it a default in `DEFAULTS` that looks like before, and add it to `RECIPE_KEYS`.
- **Saved packages** in `tests/fixtures/` (one per library) and `tests/sample-app/` must open and upgrade with no value changed
  (check 12). Regenerate them only when gab decides a value changes.
- Stylist knows no app: no app tokens, components or sample content of any app are built in. The Custom tab shows only the components of the app that is loaded.
- Settings are stored in Stylist's own terms; a library (shadcn, Radix) only changes captions, greyed controls and the export.

## Style
- **The interface's components live in `src/css/00-components.css`**, one definition per kind (button, field, ghost, switch, menu, dialog, message) on the component tokens (`--button-*`, `--field-*`, `--menu-item-*`, `--ghost-*`, `--overlay-*`, `--snackbar-*`, `--radius-button`…). Other files only place them: never set a button's, field's or menu's colours, edge, corners or height there. New kinds of controls go in that file. **No typed sizes** in the interface's CSS: spacing `--space-*`, text `--text-base` and `--chrome-size-small|caption|title|heading|display`, weights `--chrome-medium|strong`, icons `--chrome-icon-*`, heights `--control-*`, layout `--bar-h|panel-w|menu-w|label-w|value-w`. Only lines (1 to 2px), focus and selection rings, and widths of dialogs and columns are plain numbers. `tests/run.py` checks both.
- Stylist's own chrome is styled with Stylist: its package is at the repo root and `build.py` loads `stylist-theme.css` and `app-tokens.css` first. Restyle it from Stylist (`?app=g-ab/stylist`) and `export.py .`, never by editing `stylist-theme.css`. Corners, spacing, control heights and the base text size use core tokens (`--radius-*`, `--space-*`, `--control-*`, `--text-base`); colours, shadows, focus, font and tracking use Stylist's UI element and component tokens by their real names (`--copy-neutral-awake`, `--area-surface`, `--border-neutral-soft`…), never hex values. `app-tokens.css` (`--chrome-*`) holds only what Stylist has no token for yet (text sizes, weights, icon sizes, the swatch, the code font, the see-through edge, the lighter scrim): never add a second name for an existing token (a check fails on it). Inside a sample those names carry the user's style, so the ground under a sample uses `--stage`, `--stage-edge`, `--stage-card` (worked out at `:root`). `<html data-theme>` follows the Light / Dark switch (`apply()`; `#mode` in the editor, `#stMode` on the start screen, remembered in localStorage), so the chrome goes dark with the preview. Its look is set in Stylist (`stylist.json`: its own compact Style: 2px unit, 8px corners, 13px text; Inter, warm-grey neutrals, black accent); the page has no font link of its own, `stylist-theme.css` loads the font. The chrome CSS keeps Inter's lighter weights (580 and 480, since Inter runs a touch heavier than San Francisco) and the system mono (`--chrome-mono`) for values; the favicon is `brand/favicon.svg` and the symbol (heading bar, start screen) is `brand/mark.svg`, both built into the page from the Brand tab's files: never hand-copy the drawing. Its own icons are Phosphor Regular (`svg.ph`, fill paths copied from `@phosphor-icons/core`, 256 grid). Phosphor has no rounded-corner icon: the Corners tab uses one drawn for Stylist on Phosphor's grid (16-unit round stroke, 40-unit margins: a corner on a radius, a dot at its centre). The Style tab uses another drawn the same way: a card (corner 24) with a pill and a line inside. The user's style reaches only samples: the loaded app's tokens are one `.pv,.smp{…}` rule (`#pvVars`), and only what the app will get (components, demos, type and shadow examples) carries `.pv` or `.smp`; a view itself carries `.own` (Stylist's sizes), never `.pv`, so the shared `k-` classes draw Stylist's look there; a view's titles, captions, cards, charts and controls are chrome and never use preview tokens (`--copy-neutral-awake`, `--area-surface`, `--r-*`, `--fs`, `--font-ui`, `--shadow-*`). Samples use the user's spacing (`--u`), not `--space-*`. Labels are sentence case, not mono capitals. Controls take their height from `--control-*` (30px: buttons, fields, switches and dialogs alike), the start screen included; never padding alone. **Spacing is on a 2px unit** (`--space-4` is 8px): the CSS is written for it, so restyling Stylist to a Style with another unit (Soft, 4px) doubles every gap and cuts off the fields. Number fields are white with a thin border, like the dropdowns. Text sizes are whole pixels; captions use `--copy-neutral-subdued` (4.5:1), not gray-8 to 10. Ghost controls (chips, icon tabs, icon buttons) use the `--ghost-*` tokens, menu rows `--menu-item-*`; raised ones are white with a soft shadow in light and a lighter grey in dark: the selected tab uses `--raised`, slider knobs `--knob`, all with `--lift-control`'s small shadow, never `--area-surface` (darker than its tray in dark). The canvas is flat and sits on the background the user picks, so text on it uses `--ink` when that background contradicts the mode (`main.odd`), not the mode's own colours. Panel explanations go behind a question mark (`.hlp`), not under titles. With an app loaded, the canvas fills the window (`05-canvas.js`) and two cards float over it on `--float`: the panel (the app menu is its first row) and the actions on the right. Anything measured on the canvas is zoomed: divide by `CV.k`; the start screen uses floating cards (`--float` shadow, `--radius-2xl` corners) (white ground, Stylist's symbol above its title, its choices and What is Stylist? as floating cards).
- Give short, direct answers, whole-pixel values and no odd decimals in controls.
