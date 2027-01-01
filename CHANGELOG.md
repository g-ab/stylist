# Changelog

## 1 Jan 2027 · A canvas you move through
- **Theme and Brand are each a canvas.** Components, Tokens, Motion and Custom sit side by side. Hold Space and drag, scroll with two fingers or drag an empty spot to move; pinch, or ⌘ with the wheel, to zoom; ⇧1 shows everything, ⌘0 is 100%. Each canvas keeps its place. Samples still respond to clicks.
- **The panel floats over it,** with the app menu as its first row and a button (⌘\) that folds it down to that row. The background, light/dark, a zoom menu that also jumps to each part, and Send to agent float on the right.
- **Under the app's name:** the branch it was read from, in amber while it isn't merged. The pull request link is in the menu, and so is Stylist's version.
- **New token `--shadow-control`:** a smaller shadow than `--shadow-raised`, for selected tabs and switches. Apps get it at their next upgrade; no existing value changes.

## 1.0 · 1 Jan 2027
The first official version.
- **Tokens with one naming convention:** primitives (12-step scales), UI element tokens (`--copy-main-action-awake`) and component tokens (`--button-area-main-action-hovered`). One name each, the same in every export.
- **Three destinations:** Plain CSS, shadcn and Radix Themes.
- **Samples drawn only with those tokens**, so Components shows what an app gets.
- **Theme and Brand** on one flat canvas each, light and dark.
- **Send to agent:** a setup the app's AI applies, and Move onto Stylist for an app with its own CSS.
