# How Stylist works

What Stylist does, what it writes, and where each part lives in the code. The colour tokens have their own doc:
[colour-system.md](colour-system.md).

## What it is
Stylist sits above any design system, and it is three things:
- **Framework:** the properties that can be styled: colour (accent, neutrals, support, containers), focus, typeface and
  letter spacing, corners, shadows, icons, control heights, spacing and motion. Brand files travel with them but aren't settings.
- **Tool:** previews and edits styles, but only within the framework.
- **Adapter:** writes a style for **Plain CSS**, **shadcn** or **Radix Themes**.

Stylist never edits component code. It owns the core tokens, and edits only where app tokens point and their fixed values.
Tailwind on its own isn't a target: it has no components, and the shadcn export carries the Tailwind parts shadcn needs.

## Token layers
Each reads only from the one above.
1. **Core tokens:** Stylist's, generated into `stylist-theme.css`, never edited by hand.
2. **App tokens:** the app's, in `app-tokens.css`. Each points at a core token (`--grid: var(--gray-3)`, or a strength of one:
   `color-mix(in oklab, var(--copy-neutral-awake) 5%, transparent)`) or holds a fixed value. They can't reuse a core name.
3. **Components:** the library's and the app's own. Tokens only, never raw values.

## The screen
- **Canvas** (`05-canvas.js`): Theme and Brand are each laid out on a ground that fills the window and is moved through, never
  edited. Theme has four parts side by side, each 1040px wide: **Components** (the gallery, then Heights), **Tokens** (in the mode on
  screen: Scales, UI element, Component, Shadows, Spacing and Density beside Radius, Your app's tokens, Typography; point at a token
  to see where it comes from and what uses it, `coreUsage()`), **Motion** and **Custom**. Brand has Brand assets and In app. Flat: no
  cards except the component samples.
  - Move: Space and drag, the middle button, an empty spot, two fingers or the wheel. Zoom: pinch, ⌘ with the wheel, ⌘+ ⌘− ⌘0, ⇧1 to
    fit everything. Space types in a text field, and presses a control reached with Tab.
  - `CV` holds the place and zoom; Theme and Brand keep their own (`cvSwitch()`). Titles keep their size when zoomed out.
  - Only the parts on screen redraw on a change (`waits()`, `V_DRAW`); zoomed out below 60% they redraw when a drag pauses.
- **Panel**, floating on the left. Its first row is the app menu (`16-app-bar.js`): the app's name, and under it the branch it was read
  from (`ghAbout()` asks GitHub for the default branch's name and whether this one is merged: amber while it isn't, nothing said when GitHub doesn't answer), or "From files", "Not exported yet". The menu holds
  where it came from, its pull request, Copy link, Reload, Revert, Rename, Destination, Close and Stylist's version. The button beside it (⌘\) folds
  the panel down to that row. Below: **Theme | Brand** (`showView()`). Theme has icon tabs: Style (the presets, a read-only list of
  what they set, and the Motion controls) · Colour (accent, neutrals, support, containers, focus) · Typeface (families, letter
  spacing) · Radius · Shadows · Icons · Control heights · Spacing. Brand has the symbol, logo and favicon slots. Explanations stay out of
  the panel; where one is needed it sits behind a question mark beside the title (`.hlp`): Brand and Motion speeds.
- **On the right,** also floating: the background (the app's page colour, or one you pick), Light / Dark (`#mode`, which also switches
  Stylist's own interface), the zoom menu (it also goes to each part) and **Send to agent**, whose caret opens Export tokens… and
  Export package….
- **Only samples take the user's style.** The user's tokens are one rule, `.pv,.smp{…}` (`#pvVars`, worked out in `apply()`). A
  view's own parts (titles, captions, fields) carry `.own` and stay on Stylist's theme. Samples use named tokens only, and the
  component tokens wherever there is one, so Components shows what an app gets (checks guard both).
- **Start screen** (`17-start.js`), while no app is loaded: Open from GitHub, Open app style (files from the computer) or Start new.
  Closing an app asks first when its style was never sent (`unsent()`).
- **Undo** (`20-undo.js`): ⌘Z / ⇧⌘Z over style edits, custom tokens and resolved hand edits. A slider drag is one step.
- **Reset dots** (`resetDefs()`, `12-brand.js`): a control that differs from its baseline shows a dot; clicking it puts it back.
  Colour compares with `DEFAULTS`, everything else with the chosen Style, Brand with the app's files.

## Libraries
The app menu's Destination sets `APP.target` (`css`, `shadcn`, `radix`). **Settings are always stored in Stylist's terms**; the
library only changes captions, greyed controls and the export.
- Greyed controls and the samples show what that library really draws (`effHpx()`, `effFocus()`, `effBar()`).
- **Radix** fixes the focus shape, width and offset (2px outline, 2px out) and control heights (`--space-5…8`).
- **shadcn** fixes the focus shape, width and offset (a 3px ring touching the edge), in component code.
- Exports write only each library's documented tokens, never its internal classes.

## Settings
`DEFAULTS` (`01-setup.js`) holds the starting value of each one. Files use plain names, the code short ones; `SETTING_NAMES`
(`02-app-layer.js`) maps them: dens → `style`, warm → `neutrals`, tint → `containers`, fam → `accentHue`, sat → `accentStrength`,
sup → `harmony`, supFam → `supportHue`, sh → `shadow`, h → `heights`, track → `tracking`. `sanitizeS()` keeps every value in range and
fills what a file leaves out.

### Style
A Style (`DENS`, `stOf()`) presets every control except colour: Stylist, Soft, Dense. A Style lists only what makes it different.
A moved app also gets **its own Style** (`appStyle`, `style: "app"`): a snapshot of its matched controls and colour, listed under
"Your app". A setup that names a Style takes that Style's values for the settings it leaves out (`settingsIn()`).

### Colour
- **Accent** (`accent`): `black` or `hue` (a Tailwind family, `fam`, with Muted–Vivid, `sat`). Black is the darkest step of the
  neutrals, near-white in dark mode; towards Muted it runs to the last shade whose label still reads at 4.5:1 (`blackRange()`).
  Radix: `accentColor="gray"`, with the black steps written onto that Theme's accent scale.
- **Neutrals** (`warm`): cool 0, grey 50, warm 100. With a hue they take a faint tint of it.
- **Support** (`support`): `neutrals` (stronger shades of the greys, `neutralSupport()`) or `harmony` (`sup`, `supFam`).
- **Containers** (`tint`): cards and panels, white 0 to tinted 100. The page keeps following Neutrals.
- **Focus** (`focus`): shape ring or outline, width 2, offset 2, strength 50%. The colour is the main-action button's shade at that
  strength. shadcn's components draw `--ring` at half, so `--ring` is written at twice the strength. Radix gets `--focus-8`. A
  focused field keeps its own edge.

### Typeface and letter spacing
One family for the interface, one for numbers and labels, from Google Fonts or an uploaded file. `stylist-theme.css` imports the
Google ones itself (`fontNote()`); an uploaded file isn't included. Letter spacing is one control (`track`, in em) that moves the whole
scale, `--tracking-tighter…widest`. Radix gets `--default-letter-spacing` and `--letter-spacing-1…9`.

### Corners
`radius` is the lg size (0–32px); the steps follow it, and `pill` makes controls pill-shaped (`--radius-round` 9999px). Nested corners
(`--radius-bar`, `-segmented`, `-menu`) run parallel to the items inside them. Steps and component corners: colour-system.md.
shadcn gets `--radius` and exact steps in `@theme inline`; Radix `--radius-factor`, `--radius-full`, `--radius-thumb`.

### Shadows
One shadow is set (colour, opacity, blur, spread, offsets); five levels come from it: `--shadow-inset` (fields), `-control` (selected tabs, switches), `-raised` (cards),
`-floating` (menus), `-overlay` (dialogs). shadcn gets Tailwind's eight sizes, Radix `--shadow-1…6`.

### Control heights and spacing
- **Heights** (`h`: xs, sm, md, lg) are multiples of the spacing unit, so shadcn's `h-N` classes land exactly:
  `--control-xs…lg`. `--bar-height` is md + 2 × `--bar-inset`; `--bar-gap` is 2 × the unit.
- **Spacing unit:** whole px (2–12). `--space-N` is N × unit for 1, 2, 3, 4, 6, 8, 12, 16. shadcn gets `--spacing` in rem, so its
  widths and heights scale with it. Radix gets `--space-1…9`.

### Icons
Lucide, Tabler (stroke 1–3) or Phosphor (six weights). **It applies to the app's whole icon library**, not only the 40 icons
embedded for the preview (`src/data/icons.json`). Written as `stylist-icons.css` (stroked sets: one global rule on `--icon-stroke`) or
`stylist-icons.tsx` (Phosphor: wrap the app once in `<StylistIcons>`), with `icon-setup.md`.

### Motion
Three speeds, each a duration and a bounce: fast (hover, focus), moderate (tabs, switches, dropdowns), slow (dialogs, side panels).
Bigger things move slower. Exits are quicker and plain. Tokens: `--motion-fast|moderate|slow`, `--ease-*`, `--motion-*-exit`,
`--ease-exit`, `--motion-move` (0 when the device asks for less motion). `stylist-motion.ts` holds the same springs for Framer Motion.

## Brand
- **Slots:** Symbol, Logo and Favicon, each light and dark. The symbol fills every spot; an empty dark slot uses the light file.
  Several files dropped at once are sorted by name, then shape and lightness (`addBrandFiles()`).
- Every file is cleaned and fitted (`fitSVG()`): no scripts or outside links, trimmed to its drawn pixels, symbol and favicon centred
  in a square. A file too close to its background, or a nearly square logo, gets a warning (`brandWarns()`).
- **Written** (`brandFiles()`): `brand/logo.svg`, `mark.svg`, their `-dark` versions, `favicon.svg` (switches with the system by itself),
  `brand.css` (swaps light and dark) and `README.md`. **Download brand files** gives just those.

## The package
Export package downloads a .zip; `export.py` writes the same files.
- `stylist.json`: `stylist` (the version that wrote it), `app`, `target`, `exported`, `settings`, `fontFiles`, `brand`, and `snapshot`
  (every core token as exported, for spotting hand edits).
- `stylist-theme.css`: every core token under its own name. In shadcn and Radix, the library's names point at them
  (`--primary: var(--button-area-main-action-enabled)`). Only the names Radix uses for its own scales (`--space-N`, `--red-N`,
  `--amber-N`, `--green-N`, `--sky-N`) keep a `--stylist-` prefix there, so Radix's own stay Radix's (`RX_TAKEN`).
- `app-tokens.css`, the icon files, `stylist-motion.ts`, `brand/`.
- `components.json`: `{app, components: [{name, tokens, html, css}]}`, filled by the app's agent. Custom draws each one in a shadow
  root with exactly the variables the exported files define, and marks it "Follows heights" or "Fixed Npx". `fitComps()` gives wide
  ones their own row; nothing draws over its neighbour.

shadcn's `@theme inline` switches Tailwind's palette off (`TW_COLOURS`) and declares shadcn's colour names again, with white and
black. Use tokens as classes: `bg-(--area-neutral-soft)`.

## Restyling an app
1. Load the app, style it, **Send to agent** (`14-send.js`): a short message that fits a paste, or a file when logos make it long.
   It holds the settings, the logos that changed, and `from`: fingerprints (`styleFp()`) of the style it was made from.
   With nothing changed the button is greyed.
2. The app's agent follows [APPLY.md](../APPLY.md) and runs **`export.py APP_DIR [SETUP]`**, which runs Stylist's own code headless:
   - the first time, it writes every file and the Stylist section of the app's `AGENTS.md` (`templates/agents-block.md`);
   - otherwise it stops (exit 2, nothing written) when the setup wasn't made from the app's current style, the theme file was edited
     by hand, a logo doesn't match, or the folder is on another branch than the setup's;
   - it writes the files the app uses and lists every token value that changed;
   - it lists Tailwind palette classes (shadcn), primitives used straight in the app's code, and leftover Google font links.
3. Without a SETUP it rewrites the app's files with the current Stylist: an upgrade. No value changes.

**Custom tokens** show what they point to, by name, whatever its kind (`allTokens()`, `refOptions()`); one worked out from a token says
Calculated, a typed one Fixed value. Only colours have a swatch and a strength; a size, shadow or font offers its own kind.

**Hand edits** to `stylist-theme.css` show in Custom when the app is loaded. Each can be **matched** with Stylist's controls
(`ABSORB`, the closest step), **reverted**, or, for an added token, **moved** to the app's own. Stylist keeps none in its own tokens:
its palettes are what guarantee contrast.

## Connecting a repo (`13-github.js`)
Open from GitHub takes `owner/repo`, a folder or a github.com link. Three outcomes: Stylist files found → the editor; none → Move onto
Stylist; repo not found → a read-only token is asked for. The token goes only to api.github.com and is kept for the tab, or in the
browser with Remember. `?app=owner/repo` opens Stylist with that app loaded.

## Moving an app onto Stylist
For an app with its own CSS. Stylist only reads; the app's agent works on a `stylist-review` branch, following
[MIGRATE.md](../MIGRATE.md), which also defines the files below.
- **Progress** (`18-move.js`) reads `.stylist/review/progress.json` every 15 seconds and shows each step as a task row; a step that
  waits on the person holds the line to paste. After 10 minutes without news it says the agent may be waiting.
- **Review** (`19-review.js`): screen by screen, Now and Overlay, with outlines on what changed. Nothing to choose: every change uses
  the token.
- **After it:** the editor opens the app from `stylist-review`, and the line under the app's name says it isn't merged; the app menu
  links to the pull request. Setups sent from there name the branch.
- **Colours** come from `migrate.py colours` (`suggestColours()`): neutrals from the app's greys, the accent from the colour its filled
  controls and links use most, support from a second colour used at least a quarter as much.
- **Task rows** (`15-task-rows.js`): `taskRows(ol, rows)` draws steps and updates them in place by `key`. Statuses: done, running,
  turn (waits on the person), waiting, failed.

## Inverse sections
One marked part of a page in the opposite mode, with the same tokens: colour-system.md. Written by `inverseCSS()`, `appCSS()` and
`invBrand()`; the selectors are in `INV`.

## Stylist's own interface
Stylist is styled with Stylist. Its package sits at the repo root, and `build.py` puts `stylist-theme.css` and `app-tokens.css` first in
the page. Its look: a 2px unit, 30px controls, 8px corners, 13px Inter, warm-grey neutrals, the black accent. Corners, spacing, heights and the base text
size come from core tokens, each control's look from the component tokens (`00-components.css`), colours, shadows and focus from
the UI element tokens, like any app. The app's own style is set on the samples only (`.pv`, `.smp`), so it can't reach the interface; the ground
under a sample uses `--stage`, `--stage-edge` and `--stage-card`, worked out at `:root`. Its app tokens (`--chrome-*`) hold only what Stylist has
no token for yet: text sizes, weights, icon sizes, the swatch, the code font, the
see-through edge and the lighter scrim. Its icons are Phosphor Regular. Restyle it like any app:
`?app=g-ab/stylist`.
