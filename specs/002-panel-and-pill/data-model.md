# Data Model: Panel and pill

Where these values are stored, how the file is read and how bad values are repaired is specified in
[009-settings-and-setup](../009-settings-and-setup/data-model.md). This file covers what they mean
for the panel.

## PanelState (shared, not stored)

Owned by the main process (`Panel` in `src/main/panel.ts`), sent to the panel renderer and to the
settings window (for the pill preview) on every change.

| Field | Type | Meaning |
| --- | --- | --- |
| `orientation` | `'vertical' \| 'horizontal'` | Shape of the full panel: column or strip. The pill follows it too. |
| `edges` | `('top' \| 'bottom' \| 'left' \| 'right')[]` | Edges the panel is snapped to: none, one, or two for a corner. |
| `maxWidth`, `maxHeight` | px | The snap area's size minus twice the gap; the window never grows past it. |
| `forceExpanded` | boolean | The full panel was forced open: set by the panel shortcut (a toggle; it also shows a hidden panel) and by a second launch. The menu's Show/Hide panel does not touch it. |
| `dockSize` | px or `null` | The Dock's thickness on the panel's display; `null` when the inset is under 16 px or there is no Dock. |

Initial value: `orientation` from the forced layout, else the saved one, else `vertical`; `edges` from
the saved position, else `['top', 'right']`; `forceExpanded` false.

### Orientation transitions

| Event | Layout setting | Result |
| --- | --- | --- |
| Drop with exactly one edge, `left` or `right` | Auto | `vertical` |
| Drop with exactly one edge, `top` or `bottom` | Auto | `horizontal` |
| Drop in a corner or away from every edge | Auto | unchanged |
| Any drop, or layout changed | Vertical / Horizontal | the forced value |
| Layout set back to Auto | Auto | derived from the current edges as above |

## SavedPosition (stored in `settings.json` as `position`)

| Field | Type | Meaning |
| --- | --- | --- |
| `displayId` | number | The display the panel was dropped on. |
| `x`, `y` | px | Top-left corner after the snap. |
| `edges` | Edge[] | As in PanelState. |
| `orientation` | Orientation | As in PanelState. |

Written after every drag. Validation at launch: used only if `(x, y)` lies inside the snap area of the
saved display (or of the main display when the saved one is gone); otherwise the panel starts at the
top-right of the main display. The saved edges and orientation are kept either way.

## Panel settings (stored in `settings.json` under `settings`)

| Setting | Default | Allowed values | Where it is set |
| --- | --- | --- | --- |
| `theme` | `glass` | `glass`, `terminal` | Settings › Panel; welcome guide |
| `layout` | `auto` | `auto`, `vertical`, `horizontal` | Settings › Panel; header buttons |
| `horizontalStyle` | `chips` | `chips`, `segments`, `ticker` | Settings › Panel ("Strip style") |
| `density` | `comfortable` | `comfortable`, `compact` | Settings › Panel ("Rows") |
| `collapseToPill` | `true` | boolean | Settings › Panel; pin button; menu |
| `hoverDelayMs` | `300` | 0–1000, step 50 (clamped on load) | Settings › Panel |
| `alwaysOnTop` | `true` | boolean | Settings › Panel; menu |
| `snapGap` | `0` | 0, 4, 8 | Settings › Panel |
| `snapOverDock` | `true` | boolean | Settings › Panel |
| `squareCorners` | `false` | boolean | Settings › Panel |
| `compactMatchDock` | `true` | boolean | Settings › Panel |
| `compactScale` | `1` | 0.6–1.8 (clamped on load) | Settings › Panel slider |

## Expand / collapse states (renderer)

```text
pill ──pointer rests hoverDelayMs (≤5 px movement)──▶ expanded
pill ──click──────────────────────────────────────────▶ expanded
pill ──press + move > 4 px─────────────────────────────▶ dragging (shown expanded)
expanded ──pointer leaves──▶ closing ──600 ms──▶ pill
closing ──pointer returns──▶ expanded
dragging ──release──▶ snapped; then pill or expanded by hover
any ──collapseToPill off or forceExpanded──▶ expanded (stays)
```

The pill's own sizing: thickness = `dockSize` when `compactMatchDock` and a Dock is present, otherwise
`base × compactScale`, with base 44/32 px (Glass vertical/horizontal) or 40/26 px (Terminal).
