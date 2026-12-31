# Moving Cast onto Stylist 3.x

For Cast's assistant. Cast adopted Stylist on 25 Nov 2026, before the first release (2.0), and never moved onto 2.0.
Files from before 2.0 aren't translated by an upgrade, so Cast goes straight to 3.0 by **loading its style in Stylist
and sending it again**. Its app tokens and components stay Cast's own.

## What changes for Cast

**Values that change on purpose** (CHANGELOG, "3.0 · Upgrading"; export.py lists them under "Changed on purpose"):
- **Hover** is gray step 4 in light mode too (it was 3). Cast's hovered rows, tool buttons and menu items get slightly
  darker in light mode.
- **Primary and destructive buttons** use the Tailwind 700 shade with white labels, in light and dark. In dark mode
  they used to be a lighter shade with a dark label. Cast's accent is blue: `--accent` becomes blue-700 in both modes.
- **Focus ring** is the main-action colour at step 11 (blue-700 in light, blue-300 in dark).
- **Scrim** behind dialogs and side panels is black at 70% in both modes (was 40% and 60%).
- **Dark cards** at the default Containers tint sit on gray-2, with the neutrals' warmth.
- **The smallest corner (`--radius-xs`)** is a quarter of `lg` (2px at 8px), not three eighths.

**What doesn't change:**
- Cast's app tokens (`--grid`, `--grid-major`, `--axis`, `--pencil`, `--fill`, `--cut`, `--clay`) and its
  `components.json`. `grid`, `grid-major`, `axis`, `pencil` and `fill` are reserved for Cast: Stylist never makes core
  tokens with those names.
- Cast's code: it uses the older names (`--background`, `--surface`, `--text`, `--text-subdued`, `--border`,
  `--hover`, `--accent`, `--accent-hover`, `--on-accent`, `--accent-soft`, `--destructive`). **Since 3.2 these are
  no longer written**, so Cast's code has to switch to the new names in the same version as the move (table below).
  export.py lists every place they're still used.
- **Since 4.0** the 2.x roles and repeats are gone too (`--warning`, `--success-text`, `--support`, `--accent-border`,
  `--control`, `--tracking`, `--inset`, `--gap`…): the same switch, with the table in `docs/colour-system.md`.

## Steps

1. **Get Stylist.** Clone https://github.com/g-ab/stylist (or pull `main`), run `python3 build.py`, and have Python 3,
   `pip install playwright` and `python3 -m playwright install chromium`.
2. **Put Cast's Stylist files in a folder** as they are in the artifact: `stylist.json`, `stylist-theme.css`,
   `app-tokens.css`, `components.json`, and `brand/` if there is one. Keep a copy of the originals.
3. **Load them in Stylist** (https://g-ab.github.io/stylist/ → Open app style → choose those files). Check light and
   dark mode in the Components and Custom tabs: this is Cast's look on 3.0, the changes above included. Change
   nothing else.
4. **Send to agent** in Stylist, and save the setup it gives you to a file, as it is.
5. **Apply it:** `python3 <stylist>/export.py <cast folder> <setup file>`. It writes Cast's files for 3.x and lists
   the values that changed. Expect the ones above; ask gab about anything else before going on.
6. **Switch Cast's code to the new names** using the table below, for every place export.py lists under "Older token
   names in the app's code". Search the code too (`--background`, `--surface`, `--text`…): every one must go, or those
   styles lose their colour.
7. **Put the files back** into the Cast artifact, replacing the old ones. The load order stays the same:
   `stylist-theme.css` → `app-tokens.css` → `stylist-icons.css` → `brand/brand.css`, before Cast's own styles.
8. **Check Cast** in light and dark mode: hover in lists and tool buttons, the primary button and dialogs (scrim),
   focus with the keyboard, the canvas (grid, axis, pencil: unchanged). Save as one version, "Move to Stylist 3.0".
9. **Later:** from now on, `python3 <stylist>/export.py <cast folder>` upgrades Cast (no setup). It also
   lists any older names that crept back into Cast's code.

## The new names (step 6)

Each older name and its new one:

| Older name | 3.0 name |
|---|---|
| `--background` | `--area-page` |
| `--surface` | `--area-surface` |
| `--text` | `--copy-neutral-awake` |
| `--text-subdued` | `--copy-neutral-subdued` |
| `--border` | `--border-neutral-soft` |
| `--hover` | `--area-neutral-subdued` |
| `--accent` | `--button-area-main-action-enabled` |
| `--accent-hover` | `--button-area-main-action-hovered` |
| `--on-accent` | `--button-copy-main-action-enabled` |
| `--accent-soft` | `--area-main-action-soft` |
| `--accent-text` | `--copy-main-action-awake` |
| `--destructive` | `--button-area-destructive-enabled` |
| `--destructive-hover` | `--button-area-destructive-hovered` |
| `--on-destructive` | `--button-copy-destructive-enabled` |
| `--destructive-soft` | `--area-destructive-soft` |
| `--destructive-text` | `--copy-destructive-awake` |
| `--scrim` | `--scrim-area-neutral-enabled` |

Use the button tokens only on buttons. Elsewhere, reach for the semantic tokens by role and relevance: text
`--copy-neutral-awake`, a link or selected text `--copy-main-action-awake`, a pale selected fill
`--area-main-action-soft`, a divider `--border-neutral-soft`. Ghost buttons, outlined buttons and menu items have
their own see-through states (`--ghost-area-neutral-hovered`, `--menu-item-area-neutral-selected`…).
The full list is in [colour-system.md](colour-system.md).
