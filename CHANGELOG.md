# Changelog

## 1 Jan 2027 · Theme and Brand, on one canvas (in 4.0)
- **Theme | Brand** sit at the top of the panel, and the tabs over the canvas are gone. Theme is one page: Components, Tokens, Motion, Custom. Brand has its own page: Brand assets and In app.
- **A flat canvas:** no cards or shadows around the sections, only on the component samples. Titles are the same on both pages.
- **Heading bar:** the background, Light / Dark, and one Send to agent button, with Export tokens and Export package behind its arrow. The background is your app's page colour or one you pick.
- **Tokens** shows the mode you're in, in a new order. Sizes is now Density.
- **Motion's controls** are at the end of the Style tab. **Focus** is in the Colour tab, under Containers.
- **Fewer words:** most explanations under titles are gone. Brand and Motion speeds keep theirs behind a question mark.
- **Colour tab:** the Neutrals colours are inside the slider, Muted and Vivid sit under theirs, and the selected support colour has the same ring as the accent.
- **Focus ring, changed on purpose in 4.0:** it's the main action button's shade at 50% strength (was a full-strength shade of the accent, or a grey with black). Files from before 4.0 with the old 100% strength take 50%; in a file already on 4.0, set Strength to 50% yourself. In shadcn, `--ring` is written at twice the strength, since its components draw it at half. Stylist's own ring is 2px away from the edge again.
- **Faster:** only the parts on screen redraw when you change something.

## 1 Jan 2027 · Lighter outlines (in 4.0)
- **Secondary and outlined buttons, fields and dropdowns** have a softer edge: gray-6, like a card's, instead of gray-8. A field you point at goes to gray-9 (was gray-11). Stylist's own panel too. Apps get these values (`--button-border-neutral-enabled`, `--outlined-border-neutral-enabled`, `--field-border-neutral-enabled`, `--field-border-neutral-hovered`); export.py lists them under **Changed on purpose in 4.0**.
- **Checkboxes, radios and switches** keep gray-8, through a token of their own: `--checkbox-border-neutral-enabled`. At gray-6 an empty one fades. An app's own checkboxes move to it from `--field-border-neutral-enabled`.

## 1 Jan 2027 · Inverse sections (optional)
- **One part of a page can be in the opposite mode**, like a highlighted card that's dark on a light page and light on a dark one. Only the section an app marks changes: cards, dialogs and menus follow the page as before.
- **No new tokens:** mark the section (`data-theme="inverse"`, shadcn `class="inverse"`, Radix a nested `<Theme>`) and every token in it takes the other mode's value: text, buttons, fields, badges, the app's own tokens, the brand files.
- **shadcn:** the theme replaces the app's `@custom-variant dark` line, so `dark:` classes follow such a section.
- **Fixed in Radix:** a light `<Theme>` inside a dark page took the dark values.
- **Components** has a sample. No existing value changes.

## 1 Jan 2027 · Samples follow Spacing everywhere
- **Gaps and paddings inside the samples** (fields, menus, tables, tabs, lists, badges, the Motion and Brand demos) follow the Spacing unit. About 70 were fixed. At 4px they look the same as before. Only the 2 and 4px insets that nested corners are worked out from stay fixed.
- **List rows** stay in line with their card at any unit, and labels in small switches are no longer cut off.
- **Custom:** token rows are centred between their lines, and the New token field is as tall as its button.
- Apps receive the same values as before.

## 1 Jan 2027 · Stylist's interface is built from its own components
- **Buttons, fields, menus, dialogs, tiles and switches** each have one definition (`src/css/00-components.css`) on the component tokens every app gets. They had separate styles in about 90 places. What you'll notice: fields and buttons have the same darker edge as in the samples, buttons react to hover and press, one focus ring everywhere, and red buttons have a hover.
- **No size typed by hand:** spacing, text sizes, corners, icons and controls come from tokens (about 1,000 were typed). Text comes in six sizes instead of twelve. Two checks keep it that way.
- **Fixed on the way:** the grey avatar in Components is round again (leftover styles had stretched it), the "To review" branch label has a proper edge in dark, and Typography's "Point at a font" line is at the end of its card.
- **The workspace background** is Stylist's own in dark mode too. It followed your Neutrals. The second swatch still shows your app's page background.
- Apps receive the same values as before.

## 1 Jan 2027 · Leftover styles removed
- About 10 KB of the interface's CSS is gone: rules nothing uses any more, and older values a later rule replaced. Nothing looks different (every element on every screen compared, light and dark).

## 1 Jan 2027 · White fields in light mode (in 4.0)
- **`--field-area-neutral-enabled`** is white in light mode, like the neutral button, with the same darker edge. It was the page's light grey, which looked disabled on a white card. Dark mode doesn't change. Apps get this value; export.py lists it under **Changed on purpose in 4.0**.

## 1 Jan 2027 · Text on the accent readable in dark (in 4.0)
- **`--copy-main-action-contrasted` and `--icon-main-action-contrasted`** take the button label's colour: white, or dark on yellow, amber and lime. In dark mode they were a dark shade of the accent on the accent (2.0 to 3.0:1 with 14 accents). Black doesn't change. Apps get this value; export.py lists it under **Changed on purpose in 4.0**.

## 1 Jan 2027 · Components show every component token
- **The samples use the component tokens** (button, outlined, ghost, menu item, field, overlay, snackbar): 40 of the 50 weren't used by any sample, so Components didn't show what an app gets. Fields and neutral buttons have a darker edge.
- **New samples:** snackbars with each status icon, and a Buttons card with every kind off and on. The menu has a selected item. Click them to switch.
- These samples change no token: apps receive the same values.

## 1 Jan 2027 · Red labels readable in dark, samples on named tokens (in 4.0)
- **`--copy-destructive-contrasted` and `--icon-destructive-contrasted`** are white in dark mode too, like the red button's label: they were dark red on red (2.5:1). Apps get this value; export.py lists it under **Changed on purpose in 4.0** (no app was on 4.0 yet).
- **Components:** the samples use named tokens only, as apps are asked to. 16 spots read a colour step directly. What you'll notice: status badges have neutral text with a coloured dot (no status text since 4.0), fields use their own error and hover borders, a switch that's off is lighter with an edge, and support colours in the chart, glazes and tags are softer.

## 1 Jan 2027 · Tokens: each colour once
- **"Colours in use" is gone** from the Tokens view: it showed the same tokens as the grids above it, with their names cut off. Page and surface moved to the UI element tokens, white to the scales.
- **Field, hovered** names its own token when you point at it (it said the enabled one).
- **Your app's tokens** have their own card there, shown only when the app has some.

## 1 Jan 2027 · Your style only in the samples, in every view
- **Tokens, Brand, Custom and Heights:** the containers, titles, captions and fields no longer follow Radius, Shadows, Colour, Typeface or Spacing while you edit. Only the samples do: components, type and shadow examples, your app's own components. As in Motion since 16 Dec; its dialog stage stays put now too.
- **Custom:** its own icons stay Stylist's when you pick another icon set.
- **Tokens:** a tall bar no longer runs over its label, and a big shadow stays in its tray.

## 1 Jan 2027 · Stylist's interface is compact again
- **Proportions:** back on its own compact Style (2px spacing unit, 30px controls, 8px corners, 13px text). The Soft Style, applied on 12 Dec, had doubled every gap and padding. The colours stay.
- **Number fields** show their whole value again (Motion's 80 ms read "8(") and look editable: white with a thin border.
- **One height:** buttons, fields, switches and dropdowns are 30px everywhere, dialogs included (they went from 30 to 56px).
- **Alignment:** the panel's icon tabs, the views and the Move steps line up with what's around them. Start new fits a laptop screen.
- **Text:** captions read at 4.5:1 in light mode, whole-pixel sizes, section titles in sentence case.
- **Shape grow** in the Components view fills its card.

## 1 Jan 2027 · Dark mode repaired in Stylist's own interface
- **Readable again in dark:** the selected view tab, the light/dark button, the selected Background swatch's ring and the review's "Today" label were dark on dark. The views' top row now follows the preview background you pick, in either mode.
- **Visible again in dark:** slider knobs, and the spacing unit's sample in the Style tab. The selected tab in a switch is lighter than its tray, as in light mode.
- **No white fields in dark:** the font search, the GitHub token field and native checkboxes go dark.
- **Close anyway** is the same red in both modes (it was pink in dark).

## 31 Dec 2026 · Tailwind palette off, see-through steps fixed (in 4.0)
- **shadcn:** the `@theme inline` block switches off Tailwind's own palette (`--color-*: initial`), then declares shadcn's colour names again, with white and black for shadcn's components. `bg-red-500` and the rest draw nothing: apps write Stylist's tokens as classes, `bg-(--area-neutral-soft)`.
- **shadcn's sidebar** names (`--sidebar`, `--sidebar-primary`…) are written now, pointing at Stylist's tokens. Stylist's `:root` replaced them before, so a sidebar lost its colours.
- **export.py** lists Tailwind palette classes in a shadcn app's code, and primitives (`--gray-3`, `--amber-a4`, `--white`) used straight in any app's code: those go through an app token in app-tokens.css. It now also lists the names 4.0 removed in shadcn and Radix apps' code.
- **See-through steps** (`--red-a4`, `--amber-a2`…): bright colours on a warm white came out solid. Each step is now the most see-through colour that lands within 2/255 of its solid step. Changed on purpose in 4.0 (no app was on 4.0 yet).
- **Hues** are written to 2 decimals (`82.7`, not `82.69999999999999`).

## 4.0 · 31 Dec 2026 · Upgrading
- **No repeated names, no 2.x roles.** Removed: `--support` and its set, `--accent-border`, `--destructive-border`, the solid status colours (`--warning`, `--success`, `--info` with `-hover`, `on-`, `-text`, `-border`), and the repeats `--control` (= `--control-md`) and `--tracking` (= `--tracking-normal`). There's no status text: only neutral and destructive copy.
- **Renamed:** `--inset` → `--bar-inset`, `--gap` → `--bar-gap`.
- **Upgrading:** an app token that pointed at a removed name now points at its step or the 3.x token with the same value (table in `docs/colour-system.md`). export.py lists them under **Changed on purpose in 4.0**, and lists any use left in the app's code. shadcn's `--secondary-foreground` points at `--support-11` (same value).
- **Stylist's own interface** is on 4.0 and looks the same, checked view by view in light and dark. export.py lists each new token once.

## 31 Dec 2026 · Custom tokens on 3.x names
- **Custom view:** an app token pointing at a 3.x name (`area-page`, `button-area-main-action-enabled`…) showed "Fixed value" in its menu, and its dark swatch took the light colour. The menu now lists UI element and component tokens (older names left out), and swatches follow each reference to the mode's value. Exports were right all along.

## 31 Dec 2026 · Stylist's own interface on 3.2
- **Stylist's own style** (`stylist-theme.css`, `app-tokens.css`) is regenerated with 3.2, and the interface's CSS uses the 3.x names. It looks the same, checked screen by screen in light and dark.
- **The preview** no longer gets the older names on the side: it gets the same names as the exports.
- **Tokens view:** "Colours in use" shows the current names (`--area-page`, `--button-area-main-action-enabled`…), and "Used by" finds their components again.
- **Panel caption** for containers: `--area-surface`, and `bg-(--area-surface)` in Tailwind.

## 3.2 · 31 Dec 2026 · Upgrading
- **Older names removed:** `--background`, `--surface`, `--text`, `--text-subdued`, `--border`, `--hover`, `--accent`, `--accent-hover`, `--on-accent`, `--accent-soft`, `--accent-text`, `--support-soft`, `--destructive`, `--destructive-hover`, `--on-destructive`, `--destructive-soft`, `--destructive-text`, `--warning-soft`, `--success-soft`, `--info-soft` and `--scrim` are no longer written, not even as Plain CSS aliases: every token has one name. export.py lists each place an app's code still uses one, with its new name; switch them in the same commit as the upgrade. App tokens that pointed at one now point at its new name.

## 3.1 · 31 Dec 2026 · Upgrading
- **shadcn's `--popover`** now takes the overlay colour (`--overlay-area-neutral-enabled`: white, gray-2 in dark), as decided for 3.0, instead of the card colour. They only differ when the Containers tint is moved. export.py lists it under **Changed on purpose in 3.1**.
- **Corner tokens per component:** `--radius-button` and `--radius-field` (lg), `--radius-menu-item` (md), `--radius-checkbox` (xs), `--radius-badge` (pill), `--radius-card` (xl), `--radius-dialog` (2xl), each pointing at a step.
- **Snackbar icons:** `--snackbar-icon-neutral-enabled` and one per status (`-destructive-`, `-warning-`, `-success-`, `-info-enabled`), the colour's step 11 from the other mode, since the strip is the reverse of the page.

## 31 Dec 2026 · bright colours keep their bright buttons
- **Yellow, amber and lime** as the main colour are bright again: buttons use the 400 shade with a dark label, as in 2.0 (hover 300, selected 500, selected-hover 600). 3.0 had moved them to the 700 shade with white labels, which turned amber into a burnt orange. Every other colour keeps 700 with white labels.

## 3.0 · Upgrading
When an app's files move to 3.0, these values change on purpose; export.py lists them under **Changed on purpose in 3.0**, apart from anything else (`CHANGED_IN` in `02-app-layer.js`):
- **Hover** is step 4 in light mode too (was 3), as in dark and Radix's step jobs.
- **Solid buttons:** `--accent` and `--destructive` use the Tailwind 700 shade (hover halfway to 800) with white labels, in light and dark (yellow, amber and lime keep their bright 400 with a dark label, since 31 Dec). In dark mode they used to be a lighter shade with a dark label. shadcn's `--primary` and Radix's accent steps 9 and 10 follow. The black accent doesn't change.
- **Focus ring:** main-action step 11 (blue-700 in light, blue-300 in dark for blue). Black keeps its palest 3:1 grey.
- **Scrim:** black at 70% in light and dark (was 40% and 60%).
- **Dark-mode cards** at the default Containers tint sit on gray-2, with your neutrals' warmth (they were the same lightness with no warmth).
- **Smallest corner (`xs`)** is 2px at the default (was 3px), Tailwind's size.
- **New names, older ones kept (until 3.2):** `--text`, `--accent`, `--surface`, `--hover`, `--scrim` and the other role names now point at the new semantic and component tokens (`--copy-neutral-awake`, `--button-area-main-action-enabled`, `--area-surface`…). In Plain CSS they keep working as aliases at the end of the theme file; export.py lists where your code still uses them, so you can switch when convenient.
- **shadcn and Radix:** their names now point at Stylist's tokens (`--primary: var(--button-area-main-action-enabled)`), and every Stylist token is written under its own name: the `--stylist-` prefix is gone. If your code uses a `--stylist-…` name, export.py lists it with its new name. In Radix, Stylist tokens named like Radix's own scales (`--space-1…9`, red, amber, green, sky) keep the prefix, so Radix's own spacing and status colours don't change.
- **Docs:** [docs/colour-system.md](docs/colour-system.md) describes the whole colour system; [docs/cast-3.0.md](docs/cast-3.0.md) is how Cast moves onto 3.0. APPLY.md and the app's AI instructions now point new styles at the semantic and component tokens.
- **Version:** Stylist 3.0, framework 9. Packages from 2.0 open and upgrade with only the changes above.

## 30 Dec 2026 · new primitives for 3.0
- **Info colour:** `--info`, from Tailwind's sky, with `-hover`, `on-info`, `-soft`, `-text` and `-border`, like the other status colours.
- **Status scales:** red, amber, green and sky now export all 12 steps (`--red-1` … `--sky-12`), and the Tokens view shows them under Scales.
- **White and see-through steps:** `--white`, and 12 alpha steps for every scale (`--gray-a1` … `--sky-a12`) that look like their solid step over the page. The Tokens view shows Gray alpha.
- **Bigger corners:** `--radius-3xl` and `--radius-4xl` (24 and 32px at the default), with Tailwind's names.
- Nothing points at these yet, and no existing value changes: they're the building blocks for the 3.0 semantic tokens.
- **UI element tokens:** the new semantic names, `--copy-…`, `--icon-…`, `--area-…` and `--border-…` by role and relevance (e.g. `--copy-main-action-awake`), each pointing at a step. The Tokens view has a new **UI element tokens** card with one grid per element. Your current tokens keep working as before.
- **Component tokens:** buttons (main-action, destructive, neutral, ghost, outlined), field, menu item, overlay, snackbar and scrim, by state (e.g. `--button-area-main-action-hovered`), plus `--opacity-disabled`. Solid buttons use your colour's Tailwind 700–900 with white labels in light and dark. The Tokens view has a new **Component tokens** card. Nothing you use today changes yet.

## 16 Dec 2026 · every token in every export
- **shadcn and Radix exports now carry every Stylist token**, used by your app or not: the library's own names where it has them, and `--stylist-<name>` for the rest (status colours, scrim, control heights, spacing, insets, text size, focus details, the colour scales shadcn has no name for…), in `stylist-theme.css`. Before, those were only written when your app's own tokens used them. No existing value changes.

## 16 Dec 2026 · Stylist's own parts stay Stylist's
- **Motion:** your settings now change only the demos (hover list, tabs and switch, dropdown, dialog). The view's titles, captions, curve charts, Replay and the checkboxes stay in Stylist's own look, whatever you set. The view is flat: no cards, shadows or corners around sections and demos. The demos now follow your spacing too.
- **Motion's tabs demo:** the white indicator sits exactly on the selected tab again, at any spacing (it was 2px off since the restyle, and stayed put when the spacing changed).
- **Motion's Dialog demo** has its own full-width row with a taller stage, and the dialog is centred whatever its size (it used to be cut off at the bottom).

## 14 Dec 2026 · review screen
- **Show changes outlines land on the picture:** `migrate.py capture` now waits for the page to settle (smooth scrolling, fonts, animations) before measuring and taking the screenshot, back to back. Before, a screen reached by a link that smooth-scrolls (like "Home: buy") was measured after the picture, so every outline sat 15–20px off. Text changes are outlined on the text itself, not the whole element. Reviews captured before this need capturing again (MIGRATE.md steps 5–8).
- **Segments open their screen again:** each segment of the progress bar opens its screen, like the cards. The bar is centred at 60% width.
- **Overlay no longer squeezes the capture:** the slider's row is always kept, so Now and Overlay show the screen at the same size and shape, sized to fit the window.
- **Flatter review:** the heading bar and the changes panel sit on the page ground with no shadow, corners or extra spacing; only the screen's container stays white. ← Back is the same link as on the Move screen; Done is now **Finish review**.
- **Progress under the screens:** the segments and "N of 12 screens seen" moved from the heading bar to below the screen cards. The "3 of 12" next to the screen's name is gone.
- **Changes panel:** Next screen sits at the top; the changes scroll inside the panel, and each card is tighter.
- **Screen cards** are plain rounded cards again (they had turned into circles).

## 14 Dec 2026
- **Paste the line as a step:** on the Move onto Stylist screen, the line for your coding assistant is no longer a card of its own. It's step 2 of Progress, **Paste this to your agent**, marked **Your turn** (a person mark, no spinner): the line in a box with Copy at its bottom right, and **What to expect** closed until you open it. Once your assistant pushes `stylist-review` the step is done and closes, and the line stays one click away. After your review, **Paste this back to your agent** works the same way, with the review's summary. Progress is the only column now, centred. If nothing happens for 10 minutes on your turn, the step says **Still waiting** and asks whether you've pasted the line yet.
- **Start screen:** the page is the grey ground instead of white, and the three choices are columns split by thin lines instead of floating cards. Lighter titles, a shorter text for Open app style, and a small drop area that reads into Choose files…. What is Stylist? and the light/dark switch sit further in from the corner.
- **Token dialog:** shorter: it says the repository wasn't found and why a token is needed, links to Make a token on GitHub, and says the token is read only and expires in 7 days.
- **Move onto Stylist:** a shorter lead ("…matches all tokens with changes available for review") and closing line, lighter title.

## 13 Dec 2026
- **Progress shows task rows:** on the Move onto Stylist screen, both before and after your review, each step is now a row of its own: a green check and Done when it's finished, a spinning ring with its number while it runs, a plain ring while it waits. Counts sit on the right (4 screens, 37 changes); click a row for its details. The step in progress opens by itself and says when your assistant last gave news. When GitHub can't be read, that step turns red and says so while Stylist keeps trying; when the assistant has gone quiet, it says No news. The Progress card is now as wide as the card next to it.
- **The App preview tab is gone.** It showed the same components as the Custom tab's Custom components card, which also says whether each follows the control heights and flags tokens the library doesn't define. The app's components now live in Custom only; APPLY.md, the app's AGENTS.md section and export.py's reminder point there.
- **Panel titles without readouts:** the grey value at the right of each group title ("black · 100%", "or drop a file", "0em", "80 · 160 · 240 ms"…) is gone; the controls show the values.
- **Reset dots don't move anything:** when a value changes and its reset dot appears, the label keeps its place: no line gets taller and no label wraps.
- **No dividers around the panel:** the line under the heading bar and the one between the side panel and the workspace are gone.
- **Dark mode for Stylist itself:** the light/dark switch next to the views now turns Stylist's own panel, heading bar, menus and dialogs dark too, not just the preview. The start screen has the same switch, next to What is Stylist?: what you pick there carries into the editor, the editor's switch changes it, and Stylist remembers it next time.
- **Stylist's symbol is its brand file:** the start screen and the heading bar now show `brand/mark.svg`, the symbol handed over from Stylist's Brand tab, instead of a hand-copied drawing, in its own colour in light mode. In dark mode it's drawn in the interface's grey, until a dark symbol is added.
- **Start screen:** What is Stylist? is a plain button, without the floating surface behind it. Each card now ends the same way: its field (or drop area) on its own row, then a full-width button, so Open from GitHub's repository field has room. The intro under the title is 16px.
- **Start new:** the name field is now **Style name**, and the two explanatory lines (under the title and under Style) are gone.

## 12 Dec 2026 · after 2.0
- **Stylist is styled with Stylist** (on `stylist-review`, not merged yet): its own panel, heading bar, menus and start screen now read Stylist tokens, from a package at the repo root, so you can open `?app=g-ab/stylist` and restyle Stylist like any app. It looks the same, with small moves onto Stylist's steps: text a touch lighter (#1a1a1a → gray 12), secondary text on one grey, control corners 7px → 8px, cards 14px → 16px, shadows from the shadow tokens. The preview is unaffected, and the panel stays light.
- **Stylist in the Soft Style** (on `stylist-review`): Stylist's own interface now uses Soft, sent from Stylist: rounder corners, taller controls (36px), more room, 14px text and warm-grey neutrals; focus outlines sit 2px out (the chrome draws outlines whatever focus shape is chosen). It also gets a favicon (its brand mark), and loads Inter from its theme instead of its own font link. The start screen's cards now shrink to fit a phone.
- **Start screen:** the footer line "Opening a link like ?app=g-ab/cast skips this screen" is gone. It wasn't accurate (such a link can open the Move screen or the token dialog), and an app you already have open reopens in the editor anyway.
- **Undo covers the Custom tab:** ⌘Z / Ctrl+Z now takes back adding, changing or removing a custom token, and resolving a hand edit (the row comes back). ⇧⌘Z / Ctrl+Y redoes it.
- **Pins are gone.** Stylist no longer keeps a hand edit to its own tokens: its palettes are what guarantee contrast, so a value edited outside Stylist is matched to the closest step or reverted (a value the app added can still move to its own tokens). The Custom tab loses Pin, Pin all and the pinned list; the Tokens view no longer marks values as pinned; custom tokens' "Pinned value" is now "Fixed value". Known exception to 2.0's promise: an app with a pinned value would get Stylist's value back on its next export. No app had one (none was on 2.0 yet). Files with a `pins` entry open and drop it.
- **The Changelog card is gone** from the Custom tab, along with the "Why?" field under each change and the log it kept. Pins stay. Matching a value still tells you it's the closest step. New packages no longer carry `changelog` in stylist.json; a 2.0 file that has one opens as before and drops it on its next export (no style value changes).

## 2.0 · 12 Dec 2026 · the first release
Stylist's foundations are settled: from here on, an app's files keep working with every later 2.x version, and upgrading
never changes a value the app already has.
- **What 2.0 brings together** (built 5–10 Dec): Neutrals, Accent (black or a hue) and Support as three colour controls;
  Styles holding every control but colour; status colours (destructive, warning, success) and a scrim; plainer token
  names (`--background`, `--surface`, `--text`, `--text-subdued`, `--border`, `--accent-soft`, `-hover`, `-border`…)
  and setting names (`style`, `neutrals`, `containers`, `accentHue`…).
- **Version numbers:** Stylist 2.0, framework 8, stylist.json format 2.

- **Removed:** leftover code from the Tailwind-only export, dropped on 6 Dec (nothing in Stylist used it), and two unused helpers. New checks fail on unused functions and on export formats nothing offers; the repo rules now ask where a change is seen before it's built.

### Upgrading
- **Apps made before 2.0** (Stylist 1.x): their files aren't translated. Open the app in Stylist, check it looks right,
  and Send to agent again; the assistant applies the setup and updates the app's code to the new token names
  (`--paper` → `--background`, `--sheet` → `--surface`, `--ink` → `--text`, `--muted` → `--text-subdued`,
  `--rule` → `--border`, `--fill-sel` → `--accent-soft`, `--accent-strong` → `--accent-hover`,
  `--accent-line` → `--accent-border`, `--danger` → `--destructive`, `--bar` → `--bar-height`).
- **From 2.0 on:** `export.py <app>` upgrades in place and keeps every value.

## 10 Dec 2026
- **Danger is now called destructive:** `--destructive`, `--destructive-hover`, `--on-destructive`, `--destructive-soft`, `--destructive-text` and `--destructive-border`, the same name shadcn uses.
- **Scrim:** a `--scrim` token for the dim behind dialogs and side panels (black at 40% in light, 60% in dark). The preview's dialog and the Motion view use it.
- **Status colours:** danger, warning and success, each with hover, soft, text, border and text-on-top shades, following your neutrals in light and dark. Danger is now a proper red instead of a fixed orange. In the preview, "Too thin" shows as a warning.
- **Plainer token names** (Plain CSS apps; shadcn and Radix keep their own): `--background`, `--surface`, `--text`, `--text-subdued`, `--border`, `--accent-soft` (selected), `--accent-hover`, `--accent-border`, `--support-hover`, `--support-border` and `--bar-height`, replacing `--paper`, `--sheet`, `--ink`, `--muted`, `--rule`, `--fill-sel`, `--accent-strong`, `--accent-line`, `--support-strong`, `--support-line` and `--bar`. Every colour role now has the same set of shades. Done before 2.0, so there are no old names to keep.

## 8 Dec 2026
- **Clearer setting names in files and setups:** stylist.json and Send to agent now say `style`, `neutrals`, `containers`, `accentHue`, `accentStrength`, `harmony`, `supportHue`, `shadow`, `heights` and `tracking` instead of `dens`, `warm`, `tint`, `fam`, `sat`, `sup`, `supFam`, `sh`, `h` and `track`. Files with the old names still open. Part of tidying the format before 2.0.
- **Leftovers removed:** two shadow settings nothing used any more (`shStr`, `shSoft`), and the old Compact and Roomy Styles (a file naming them opens on Stylist).
- **Focus with a black accent is a paler grey:** instead of solid black, the focus ring is a lighter shade of your black (on the same cool, grey or warm hue): the palest that still stands out at 3:1 on the page and cards, so it reads as focus, not as a pressed button. In dark mode it's the matching mid grey. A hue accent keeps its own colour for focus.
- **Colour tab order:** Accent, Neutrals, Support, Containers. Accent comes first as the most visible choice; Support sits right under Neutrals, which it starts from; Containers, a refinement of the neutrals, comes last.

## 6 Dec 2026
- **Send to agent waits for a change:** on an app you loaded, it's greyed until you change something (hover says "No changes since you loaded it"), so you don't send a setup that changes nothing. A new app can always send.
- **The move's review is awareness only:** it shows, screen by screen, where Stylist's steps differ from your app, with nothing to choose per change. The line you paste back is just "Apply the Stylist review on stylist-review (made …)." Adjust anything afterwards in the editor.
- **Moving an app keeps its look as its own Style:** every move matches the app, and the result shows in the Style dropdown under "Your app"; Stylist, Soft and Dense are one click away. The assistant's new `migrate.py colours` works out the app's colours in Stylist's terms (neutrals, black or a hue for the accent, support) with Stylist's own maths.
- **Style is a dropdown,** with Stylist's Styles and, for a moved app, its own Style (named after it). That Style keeps the matched look, colour included: no dots right after the move, and a dot after an edit puts the matched value back ("Reset accent to teal · 60% (Website)").
- **Start new asks for a Style:** Stylist, Soft or Dense, next to Destination. The app starts on that Style; colour starts the same for all.
- **Styles cover every control but colour:** picking Stylist, Soft or Dense now also sets the numbers font, tracking, shadows, focus, icons and motion (for now the same in every Style, until each Style's values are decided); ⌘Z takes a switch back. **Reset dots** compare with the chosen Style, and colour dots with the default colours (black, grey, support from neutrals): hover says which, e.g. "Reset radius to 12px (Soft)".
- **No more colour themes:** the Colour theme picker (and its Current entry) is gone, and so is "Start from" on the start screen. Colour is just Neutrals, Containers, Accent and Support, in that order. **Start new** begins on grey neutrals, a black accent and support from the neutrals.
- **No compatibility before the first release:** no app has been styled with Stylist yet, so files from earlier versions are no longer translated when opened or upgraded: settings they lack just take Stylist's defaults. The saved packages from 1.5 and 1.6 and the upgrade steps for them are gone; from the first release on, upgrades keep every value again.

## 5 Dec 2026
- **Support from neutrals (Stylist 1.7):** the Support group has a switch, **From neutrals | Harmony**. From neutrals takes support from your greys, a step stronger than the page uses, and never too light to read (its text reads at 4.5:1 or more, in light and dark); the four shades it uses show under the switch. Exports: the support tokens in Plain CSS, `--secondary` and `--accent` in shadcn, and the named support scale in Radix (same name, neutral shades). Harmony works exactly as before, and existing apps keep theirs; switching back to Harmony brings your harmony and custom colour back.
- **Black accent (Stylist 1.6):** the Accent row starts with a black swatch, set apart from the hues. It's the darkest of your neutrals, so a warm app gets a warm black, and it flips to near-white in dark mode. Muted–Vivid still works: towards Muted, black lightens to a grey, never past where white text (dark text in dark mode) drops below 4.5:1, and the track shows that range. Exports: the accent tokens in Plain CSS, `--primary` in shadcn, and `accentColor="gray"` in Radix with the black steps on its accent scale (components set to `color="gray"` stay grey). Existing apps keep their hue exactly; picking a hue again after black brings it back.
- **Heading bar is back:** a full-width bar on top holds the app menu and a **branch chip** (amber "stylist-review · Not merged · Pull request #1" while a move isn't merged, a quiet "default branch" otherwise), with Export… and Send to agent on the right. The panel sits flush below it on the left; the yellow branch strip in the panel is gone.

## 4 Dec 2026
- **Undo:** ⌘Z (Ctrl+Z) takes back the last style edit, one step at a time: any panel control, a colour theme or Style switch (a slider drag is one step); ⇧⌘Z (Ctrl+Y) redoes. Opening, starting or closing an app starts afresh.
- **Switching Style applies at once:** no more confirmation dialog listing what changes; the toast says ⌘Z undoes it.
- **Style tab icon:** a small card with a pill and a line inside (like the earlier one), drawn on Phosphor's grid to match the other tabs.
- **Colour theme:** Current's subtitle is now just "Your app's palette".
- **App preview looks like the other tabs:** no more solid background and outline around everything; its components sit in one card on the workspace, like Custom, and the Background picker shows behind it.
- **Motion too:** its cards now sit straight on the workspace, without the solid background and outline behind them.
- **Checkboxes, radios and switches show for every app:** their outline and the switch's off track used Cast's own `--axis` token, so apps without it (g-ab/website) got invisible ones. They use the core `--gray-8` now; Cast looks the same.
- **Custom starts with your changes:** the first card (the app's name, Export package… and the area to drop files) is gone. Export package is in Export… at the top, and you open an app from the start screen or the app menu.

## 2 Dec 2026
- **App components no longer overlap:** in App preview and Custom, a component wider than a column (a 733px header bar, say) gets a row of its own at its real width instead of spilling onto its neighbours; small ones share rows as before. Badges or dropdowns that stick out get room, a full-screen overlay stays inside its own box, and a component wider than the whole view scrolls in its own box.
- **Edit before you merge:** after the review, the editor opens with your app straight from the `stylist-review` branch, as soon as your assistant has applied your decisions. Restyle as much as you like; a line under the app's name shows the branch ("Branch stylist-review · not merged yet"), and setups you send name the branch so your assistant applies them there. Your assistant opens a draft pull request instead of touching your default branch, and the branch line links to it (or, if it can't open one, gives you the link to open it yourself). Merge it when you're ready: Stylist then reads your default branch by itself. Connecting the repo again before merging opens it from the branch too.
- **Colour theme shows your app's palette:** with an app loaded, the dropdown says **Current**, "<app>'s palette · Amber accent" (for example), instead of "Default: Stylist's default palette". It's the first theme in the list, so you can come back to it after trying others.
- **After the review, the same screen as before it:** Done takes you back to the Move onto Stylist layout, "Applying your review", with the line to paste back and a step for each thing your assistant does (line received, kept values applied), then "Opening <app> in the editor…" until the editor is up. Reloading the page comes straight back to it.
- **Waiting screens look alive:** "checked 10 s ago", a Check now button, the current step pulses, and after 10 minutes without news a hint says your assistant may be waiting for you in Claude Code.
- **Moving an app onto Stylist:** connecting a repo with no Stylist files now opens Move onto Stylist (no more Start new dialog): a line to paste in Claude Code, and progress that updates as your assistant works on a `stylist-review` branch.
- **Review mode:** go through the assistant's proposal screen by screen: Now or Overlay (with the changes, a divider to drag), Show changes to outline the places, Use token or Keep as is for each change, a strip of all the screens and a progress bar. Done gives one line to paste back; when the Stylist files reach your default branch, the editor opens.

## 30 Nov 2026
- **Connecting a repo tells you what it found:** an app on Stylist opens as before; a repo with no Stylist files says "Your app isn't on Stylist yet" (with Start new for now); a repo GitHub doesn't show says "Repo not found. If it's private, add a token." The same from the start screen, `?app=` links and Reload from GitHub.
- **Private repos:** paste a read-only GitHub token and Stylist reads the repo. The dialog links to GitHub's token page already set up (read-only, 7 days; you pick the repo) and says what the token can and can't do. Kept for the tab unless you tick Remember on this browser; Forget GitHub token is in the app menu.

## 29 Nov 2026
- **Start screen copy:** the title is now "Stylist for your app", and the introduction starts "Edit a global scalable system…".

## 28 Nov 2026
- **Start screen in the editor's look:** white ground, the three choices as floating cards like the panel, 30px buttons and fields, What is Stylist? in a floating card. Stylist's symbol replaces the "Start" label; the title is now "Let's style your app", with a new introduction.
- **Floating panel and actions:** with an app loaded, the top bar is gone. The panel floats as a card, with Stylist's symbol and the app menu (now a grey pill, the size of other controls) at its top; Export… and Send to agent float top right in a matching card. The preview background swatches are the size of the panel's colour swatches.
- **Stylist's symbol in the top bar:** it replaces "Stylist v1.5", in the grey of the inactive panel tabs. The version moved to the bottom left of the panel and stays there on every tab.
- **App button, name only:** where the app came from and when it was loaded are no longer under its name; they're still at the top of its menu.
- **Custom tab, no duplicates:** its App name and "Exports to" fields are gone; rename the app and pick its destination in the app menu (Rename…, Destination).
- **Interface refinements:** the top bar has the panel's background and no divider, with the app button (white, like the selected icon tab) next to Stylist's name; buttons and view tabs are 30px high; the panel's icon tabs are square, with no grey tray; colour swatches are smaller; the Support chips are ghost buttons; every ghost control shares one hover and one active grey; sliders have a plain track and a white knob.
- **Light / Dark is one button:** a sun in light mode, a moon in dark; click to switch.
- **Inter for Stylist's interface:** the free font closest to San Francisco, loaded for everyone so Stylist looks the same on every computer. Its optical sizes are on and its bold and medium sit a step lighter, as San Francisco reads.
- **Phosphor icons in Stylist's interface:** the panel tabs, menus, dialogs and start screen now use Phosphor Regular (Shadows: `circle-half`; GitHub: Phosphor's logo). Phosphor has no rounded-corner icon, so the Corners tab gets one drawn in Phosphor's style.
- **Stylist's own look:** the interface now uses your system's font (SF Pro on a Mac) instead of Instrument Sans and Geist Mono, neutral greys instead of blue-greys, sentence-case labels instead of mono capitals, and finer Lucide icons in the panel tabs, menus and dialogs. The component previews are unchanged.
- **Agent instructions:** APPLY.md now says how a new app fills `components.json` (so App preview shows its components) and to keep it current, and to offer to connect new tokens after an upgrade. The Stylist block in each app's `AGENTS.md` says the same; `export.py` reminds while `components.json` is empty.
- **README** rewritten for a first-time reader: what Stylist is and what you need, up front; the load-first stop and fonts explained.
- **Fix:** with an app loaded, the start screen stayed on screen above the workspace.
- **Close app warns about unsent changes:** if the style changed since it was loaded and was never copied, downloaded or exported, Close app asks first (Cancel, Send to agent first, Close anyway).
- **One place for each action:** opening an app lives on the start screen (and Reload in the app menu), so Open app style / Open from GitHub left the Export menu and the Custom tab, and the Open from GitHub dialog is gone. Copy link to this app moved to the app menu. The empty states in App preview and Custom are gone; App preview says so when a loaded app has no components.
- **Start screen:** with no app loaded, Stylist opens on three choices: Open from GitHub, Open app style (or drop the files anywhere) and Start new (a name, a destination and an optional preset). A `?app=` link skips it; Close app comes back to it.
- **Top bar with the app menu:** the app's name sits in the middle, with where it came from and when it was loaded. Its menu: Reload from GitHub, Revert to loaded style, Rename, Destination (moved from the Stylist title) and Close app. **Export…** and **Send to agent** moved to the right of the bar; Reset to defaults is gone.
- **Fonts come with the theme:** `stylist-theme.css` now loads the Google fonts it uses, so changing a font in Stylist is all it takes. `export.py` points out font links left in the app's own files, to remove.
- **Load the app first, enforced:** a setup now records which style it was made from. `export.py` stops, writing nothing, if it wasn't made from the app's current style (sent without loading the app, or the app changed since). A second setup from the same session still applies. Setups made before today have no record: load the app again and send a new one.
- **Custom tab, no app loaded:** an empty state explains the tab and offers Open from GitHub… / Open app style…, or **Start a new app** for an app with no Stylist files yet.
- **"Used by" moved to the Tokens tab:** point at a colour, scale step, font, shadow, spacing or radius step to see its label, token name, where its value comes from and which components read it (your app's in accent). The Usage card is gone from the Custom tab, and gallery helpers ("hrow", "hlab") no longer show up as components.
- **App preview shows your app's own components**, styled live, once an app is loaded. With no app loaded it says so and offers Open from GitHub… / Open app style….
- **No more Cast inside Stylist:** its tokens, components, cut/clay colours and sample content are gone; a fresh start has no app ("Start over, no app"). Sessions still holding the old built-in setup are cleared once. The Kiln preset is now called Teal.
- **The old Claude artifact copy is retired:** its link now shows a short page pointing to https://g-ab.github.io/stylist/ (artifact version `1795823422-db07`).
- **Library dropdown:** "None" is now **CSS**, and **Reset to defaults** moved there from the Share menu.
- **Send to your agent, simpler:** one line saying what to do, then [Download file] [Copy] when it fits a chat box (under 8,000 characters), or Download file alone when it doesn't.

## 27 Nov 2026
- **Safe upgrades:** Stylist shows its version (v1.5) and writes it into every app's files. An upgrade reads the app's version, translates its files, and reports what's new, which tokens changed (none expected) and where the app's code uses renamed tokens, which keep working through aliases. Tests make sure an upgrade never changes an existing value.
- **Shorter setup:** its first line asks the AI to apply it and links to `APPLY.md` (the steps, kept in this repo); the settings are compact JSON. About 750 characters instead of 4,000, and nothing else to type when pasting.
- **Send to your agent** (was "Copy setup for AI"): a panel shows what's included, with Copy or Download file. Logos you changed in Stylist travel with the setup, only those; the export stops instead of overwriting if one arrived damaged or the app's logo changed since loading. Too-big logos fall back to Download brand files.
- **"Copy setup for AI"** (was "for Claude"): the copied text now explains itself to any AI assistant or agent, with the steps to apply it.
- **The app's AI instructions write themselves:** the first export adds a Stylist section to the app's `AGENTS.md` (and a `CLAUDE.md` pointing to it), and every later run keeps it current. No more pasting the block by hand.
- **Download brand files:** a button in the Brand tab gives just the logos, favicon and light/dark switch as a .zip, without the whole package.
- **Style a new app from a setup:** `export.py` adds all the Stylist files to an app that has none yet.
- Open from GitHub: one field, clearer copy.

## 26 Nov 2026
- **Open from GitHub:** load an app's style straight from its repo (Share menu or Custom view). Remembers the last repo; "Copy link" makes a link that opens Stylist with that app loaded.
- Browser settings are now saved under new names: settings kept in the browser before this update reset once. Re-open the app's files to get a style back.
- **Stylist runs on the web:** https://g-ab.github.io/stylist/, published by GitHub on every push once the checks pass. Downloads work as plain browser downloads there.
- **Restyle an app from a setup.** "Copy setup for Claude" now copies the full recipe (settings and pins), and `export.py` turns it into the app's style files, stopping if the theme was edited by hand.
- **Moved into this repo.** The live page was split into `src/` by feature; `build.py` rebuilds it byte for byte. Tests and real packages added as fixtures.
- Published: version `1795701011-b072` (restyle from a setup).
- Published: version `1795699574-c59a` (the fix above; identical to the first build of this repo).

## 25 Nov 2026
- Export package dialog: files grouped by purpose (Theme, Motion, Icons, Brand, For Stylist), SVG previews, footer always in view.
- Motion tokens and the Motion view (built in another chat).

## 23 Nov 2026
- Letter spacing: one Tracking control; the named steps follow it.
- Click any swatch in the Tokens view to copy its hex.
- Brand: drop all SVGs at once, auto-sorted and fitted (later reworked to slot-by-slot drops).

## 22 Nov 2026 and before
- Framework 1–4: colour, typeface, corners, density; container tint and shadows; control heights and focus; icon sets (Lucide, Tabler, Phosphor). Library lens for shadcn and Radix. Round trip with match, pin or revert.
