## Stylist
This app's look comes from Stylist (https://github.com/g-ab/stylist). Its files: stylist.json (the settings),
stylist-theme.css (generated: never edit by hand), app-tokens.css (the app's own tokens), stylist-icons.css,
components.json and brand/. Load order: stylist-theme.css → app-tokens.css → stylist-icons.css → brand/brand.css,
before the app's own styles.

To run Stylist: clone https://github.com/g-ab/stylist, run `python3 build.py` in it, and have Python 3,
`pip install playwright` and `python3 -m playwright install chromium`.

- **A Stylist setup** (a message or .md file starting "Apply this Stylist setup to …"): follow
  https://github.com/g-ab/stylist/blob/main/APPLY.md. In short: save it to a file as it is, then run
  `python3 <stylist>/export.py <this repo> <that file>`. Logos changed in Stylist are inside it.
  If it says "on its <branch> branch (not merged yet)", check that branch out first: export.py stops on another one.
- **"upgrade Stylist"**: run `python3 <stylist>/export.py <this repo>` (no setup), then follow its report
  (APPLY.md, "Other requests"). The look must not change, except for the values listed under "Changed on purpose
  in X" (a major version: show them and check light and dark mode); if it lists other changed tokens, show them
  before committing. Switch any "--stylist-" names, and any older names it says are no longer written, to their new names in the same commit.
  If it lists new tokens, offer to connect them afterwards, in separate commits.
- **New styles** use Stylist's semantic tokens (`--copy-…`, `--icon-…`, `--area-…`, `--border-…`) and component
  tokens (`--button-…`, `--field-…`, `--menu-item-…`), not the scales or older names like `--text` or `--accent`
  (https://github.com/g-ab/stylist/blob/main/docs/colour-system.md). Primitives (`--gray-3`, `--amber-a4`, `--white`)
  never go straight into the code: when no semantic or component token fits, make an app token in app-tokens.css
  that points at the primitive, and use that. With Tailwind, write the token as the class: `bg-(--area-neutral-soft)`,
  `text-(--copy-neutral-awake)`, `border-(--border-neutral-soft)`. Tailwind's own palette (`bg-red-500`…) is off.
  export.py lists any of these it finds.
- **Cards, dialogs and menus follow the page's mode.** Only when the design has a section in the opposite mode (dark on a
  light page) or the user asks for one, mark that section: `data-theme="inverse"` in Plain CSS, `class="inverse"` with
  shadcn, a nested `<Theme appearance>` with Radix. Use the same tokens inside it: no extra colours for it.
- **components.json** lists the app's own components for Stylist's Custom tab (APPLY.md, First time, step 5):
  when a component is added or changes a lot, update its entry in the same commit.
- **New brand files as a .zip** (Stylist's "Download brand files", for logos too big for the setup):
  replace the files in brand/ with it.

If export.py stops (exit code 2), the setup wasn't made from the app's current style (not loaded in Stylist
first, or the app changed since), something in the app changed since the setup was made (the theme file
edited by hand, a logo replaced) or a logo arrived damaged: show the message and stop, never overwrite.
If it lists logos "removed in Stylist", ask before deleting them. If it says the app loads Google fonts itself,
remove those lines in the same commit: stylist-theme.css loads the fonts.
Otherwise show the "Changed tokens" list, check the app in light and dark mode, and commit
(one restyle or upgrade per commit).

This section is kept up to date by Stylist's export.py, between the stylist markers: edit outside them.
