# Stylist's colour system (4.0)

How Stylist's colour tokens are built, named and mapped to shadcn and Radix. The values come from `derive()`
(`src/js/03-colour-and-apply.js`); the Tokens view shows every token live, and "Point at a token" says where it comes
from and what uses it.

## Layers

1. **Primitives:** 12-step scales, plus `--white` and alpha steps. They hold the colours; nothing is named by use.
2. **UI element tokens:** semantic names, `element-role-relevance`, each pointing at a primitive. Designers and
   developers use these.
3. **Component tokens:** `component-element-role-state`, for components with states (buttons, fields, menus…). They
   point straight at a primitive, not through a UI element token, so each component can be tuned on its own.
4. **Library names** (shadcn, Radix): only in the export, pointing at Stylist's tokens.

## Primitives

| Scale | From | Steps |
|---|---|---|
| `--gray-1…12` | Neutrals (Stylist's own family, with a warmth slider) | page 1, cards 2, fills 3–5, borders 6–8, solid 9–10, text 11–12 |
| `--accent-1…12` | the accent: a Tailwind family (or black) | the same jobs, Radix-style |
| `--support-1…12` | support: from the neutrals by default, or a harmony | the same jobs |
| `--red-`, `--amber-`, `--green-`, `--sky-1…12` | Tailwind red, amber, green, sky | status scales |
| `--white` | | |
| `--<scale>-a1…a12` | every scale above | each step as the most see-through colour that looks the same over gray-1 |

A Tailwind family's 11 shades (50–950) map to the 12 steps (light: 1 = 50·white, 2 = 50, 3 = 100, 4 = 100·200,
5 = 200, 6 = 300, 7 = 300·400, 8 = 400, 9 = 600, 10 = 700, 11 = 700–900 by contrast, 12 = 900; bright families use
400 and 300 for 9 and 10; dark runs 950 → 100). Muted–Vivid scales the accent's chroma, with contrast checked again.

## UI element tokens

`element-role-relevance`, e.g. `--copy-main-action-awake`.

- **Elements:** `copy` (text), `icon`, `area` (any filled region), `border`.
- **Roles and their scales:** `neutral` (gray), `main-action` (accent), `secondary-action` (support), `destructive`
  (red), `warning` (amber), `success` (green), `info` (sky). Plus `--area-page` and `--area-surface`.
- **Relevance:** `light`, `soft`, `subdued`, `awake`, `heavy`, `contrasted`.

| Element | light | soft | subdued | awake | heavy | contrasted |
|---|---|---|---|---|---|---|
| `area` (pale fills) | 2 | 3 | 4 | 5 | 6 | |
| `border` (dividers, edges) | 5 | 6 | 7 | 8 | | |
| `copy`, `icon`: neutral | | | 11 | 12 | | gray-1 |
| `copy`, `icon`: colour roles | | | 11, see-through | 11 | | the family's `on-` colour |

- **Subdued colour copy** is step 11 at the most see-through strength that still reads at 4.6:1 on the page (a fixed
  value, not a `var()`).
- **Contrasted** is copy and icons on a component's solid fill.
- **Coloured copy** only for neutral, main-action and destructive. Coloured **icons** for every status too.
- **Page and cards:** `--area-page` and `--area-surface` point at the step their colour is: the page at gray-2 in
  light and gray-1 in dark, cards at `--white` in light (the Containers tint can move them) and gray-2 in dark.
- Borders here are for decoration. A field's outline is a component token (below).

## Inverse sections

A card, hero or band in the opposite mode of its page (dark on a light page, light on a dark one) has no tokens of its own:
it's marked, and every token inside it takes the other mode's value. It's optional and off unless an app marks a section;
cards, dialogs and menus follow the page.

| Export | Mark the section with |
|---|---|
| Plain CSS | `data-theme="inverse"` |
| shadcn | `class="inverse"`; Tailwind's `dark:` classes follow (the theme replaces shadcn's `@custom-variant dark` line) |
| Radix | a nested `<Theme>` with the other `appearance` |

App tokens and the brand's light and dark files follow too. The section sets its text colour; the app gives it a background.

## Component tokens

`component-element-role-state`. States: `enabled`, `hovered`, `selected`, `selected-hover`; `disabled` is the whole
component at `--opacity-disabled` (0.45, not contrast-checked: WCAG exempts inactive components); `pressed` is
optional, for mobile.

| Component | enabled | hovered | selected | selected-hover |
|---|---|---|---|---|
| `button`, main-action and destructive (area) | Tailwind 700 | halfway 700 → 800 | 800 | 900 |
| `button`, main-action with a bright family (yellow, amber, lime) | 400 | 300 | 500 | 600 |
| `button`, neutral (area) | white (gray-2 in dark) | gray-3 | gray-4 | gray-5 |
| `ghost`, `outlined`, `menu-item` (area) | none | gray-a2 | gray-a3 | gray-a5 |

- **Solid buttons** have white labels (`--button-copy-…-enabled`) in light and dark; white reads at 4.5:1 or more on
  every Tailwind family's 700–900 (a check). **Bright families** (yellow, amber, lime: the ones with dark text on 400)
  keep their bright fill with a dark label (their 950 shade): enabled 400, hovered 300, selected 500, selected-hover
  600 (3.0.1; 700 turned amber into burnt orange). Not every rule fits every family. Main-action follows Muted–Vivid. The black accent keeps its own steps
  (9, 10, 10, 11) with its own label colour.
- **Neutral and outlined buttons** have a gray-6 border (`--button-border-neutral-enabled`,
  `--outlined-border-neutral-enabled`), shared with fields.
- **See-through states** (a2, a3, a5) blend over any surface. The fallback, if they feel too quiet: a2, a3, a4.
- **Field:** `--field-border-neutral-enabled` gray-6 (1.5:1 light and dark; gray-8 until 1 Jan 2027: under 3:1 by choice, the label shows
  the field), hovered gray-9, error `--field-border-destructive-enabled` and `--field-copy-destructive-enabled` red-11.
- **Checkboxes, radios and switches:** `--checkbox-border-neutral-enabled` gray-8 (2.2:1 light, 2.6:1 dark), stronger than
  a field's: they're small and often empty.
- **Overlay** (menus, popovers, dialogs): `--overlay-area-neutral-enabled` white (gray-2 in dark),
  `--overlay-border-neutral-enabled` gray-6, with a shadow.
- **Snackbar:** the reverse of the page, `--snackbar-area-neutral-enabled` gray-12 and
  `--snackbar-copy-neutral-enabled` gray-1; the action `--snackbar-copy-main-action-enabled` is accent step 11 of the
  other mode, with a see-through hover. Status shows by the icon colour only: `--snackbar-icon-<status>-enabled`, the
  status colour's step 11 from the other mode (`--snackbar-icon-neutral-enabled` is gray-1).
- **Scrim:** `--scrim-area-neutral-enabled`, black at 70% in both modes.
- **Focus:** `--focus`, a 2px ring with a 2px gap in the see-through step 8 of main-action (`accent-a8`), for the
  black accent too, so the ring is a soft tint of the chosen colour. Used for focus only.

## Corners

One Corners choice sets `lg`; the rest follow: xs ¼ · sm ½ · md ¾ · lg 1 · xl 1½ · 2xl 2 · 3xl 3 · 4xl 4 (2, 4, 6, 8,
12, 16, 24, 32 px at 8), with Tailwind's names. `3xl` and `4xl` have no Radix step. Nested corners (`--radius-bar`,
`-segmented`, `-menu`) are worked out from the step inside them. Component corners (3.1) point at a step:
`--radius-button` and `--radius-field` lg, `--radius-menu-item` md, `--radius-checkbox` xs, `--radius-badge` pill,
`--radius-card` xl, `--radius-dialog` 2xl.

## In each export

- **Plain CSS:** every token under its own name, once.
- **shadcn:** shadcn's names point at Stylist's tokens: `--background: var(--area-page)`,
  `--foreground: var(--copy-neutral-awake)`, `--card: var(--area-surface)`, `--popover: var(--overlay-area-neutral-enabled)` (3.1),
  `--primary: var(--button-area-main-action-enabled)`, `--primary-foreground: var(--button-copy-main-action-enabled)`,
  `--muted-foreground: var(--copy-neutral-subdued)`, `--accent: var(--area-neutral-subdued)`,
  `--destructive: var(--button-area-destructive-enabled)`, `--border` and `--input: var(--border-neutral-soft)`,
  `--ring` the focus colour. Every Stylist token is also written under its own name.
- **Radix:** Stylist rewrites the accent, support and gray scales (the accent's steps 9 and 10 are the button
  shades); `--color-background: var(--area-page)`, `--color-panel-solid: var(--area-surface)`, `--focus-8` the focus
  colour. Radix uses one panel colour for cards and popovers, so its popovers take the card colour. Every Stylist token is also written under its own name, **except** names Radix uses for its own scales
  (`--space-1…9`, `--red-…`, `--amber-…`, `--green-…`, `--sky-…`): those keep the `--stylist-` prefix there, so Radix's
  own spacing and status colours stay Radix's.
- In code, use the semantic and component tokens. The scales are there for them to point at.

## Older names (2.x), removed in 3.2

Not written any more, in any export (one name per token). export.py lists where an app's code still uses them,
with the new name to switch to.

| Older | 3.0 |
|---|---|
| `--background`, `--surface` | `--area-page`, `--area-surface` |
| `--text`, `--text-subdued` | `--copy-neutral-awake`, `--copy-neutral-subdued` |
| `--border`, `--hover` | `--border-neutral-soft`, `--area-neutral-subdued` |
| `--accent`, `--accent-hover`, `--on-accent` | `--button-area-main-action-enabled`, `-hovered`, `--button-copy-main-action-enabled` |
| `--accent-soft`, `--accent-text` | `--area-main-action-soft`, `--copy-main-action-awake` |
| `--support-soft` | `--area-secondary-action-soft` |
| `--destructive`, `--destructive-hover`, `--on-destructive` | `--button-area-destructive-enabled`, `-hovered`, `--button-copy-destructive-enabled` |
| `--destructive-soft`, `--destructive-text` | `--area-destructive-soft`, `--copy-destructive-awake` |
| `--warning-soft`, `--success-soft`, `--info-soft` | `--area-warning-soft`, `--area-success-soft`, `--area-info-soft` |
| `--scrim` | `--scrim-area-neutral-enabled` |

## 2.x roles and repeats, removed in 4.0

No status text: only neutral and destructive copy exist. The solid 2.x roles had no 3.x token; an app token that still
points at one is moved to its step (export.py lists it under "Changed on purpose in 4.0", and any use in the app's code).

| Removed in 4.0 | Now |
|---|---|
| `--support`, `--support-hover`, `--support-text`, `--support-border` | `--support-9`, `--support-10`, `--support-11`, `--support-9` |
| `--on-support` | `--white` |
| `--accent-border` | `--button-area-main-action-enabled` |
| `--destructive-border` | `--red-9` |
| `--warning`, `--warning-hover`, `--warning-text`, `--warning-border` | `--amber-9`, `--amber-10`, `--amber-11`, `--amber-11` |
| `--success`, `--success-hover`, `--success-text`, `--success-border` | `--green-9`, `--green-10`, `--green-11`, `--green-9` |
| `--info`, `--info-hover`, `--info-text`, `--info-border` | `--sky-9`, `--sky-10`, `--sky-11`, `--sky-9` |
| `--on-warning`, `--on-success`, `--on-info` | `--icon-warning-contrasted`, `--icon-success-contrasted`, `--icon-info-contrasted` |
| `--control`, `--tracking` (repeats) | `--control-md`, `--tracking-normal` |
| `--inset`, `--gap` | `--bar-inset`, `--bar-gap` |

`--focus` stays (the focus set is next). shadcn and Radix apps used `--stylist-<name>` before 3.0; export.py lists any left in their code, with the
new name.

## Not yet

The governed Tailwind setup (Stylist's own utility classes such as `text-copy-main-action-awake`, Tailwind's palette
switched off, a check that flags Tailwind steps in app code). Motion in this system, a glow focus ring, typography, more dark-mode tuning, and whether Paper can hide or lock the
primitives for a governed setup.
