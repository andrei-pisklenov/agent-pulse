# Research: Quick Switcher and Shortcuts

Decisions recorded in code comments (`src/main/index.ts`, `src/renderer/src/Switcher.tsx`,
`src/renderer/src/settings/ui.tsx`, `src/shared/types.ts`), commit "Settings: a settings window, a slim menu and a
setup guide" (2026-11-10) and the design options in [002-panel-and-pill/research.md](../002-panel-and-pill/research.md) (formerly `docs/design-options.md`).

## A Spotlight-like window that closes when it loses focus

- **Decision**: Show the switcher as a frameless window "centred on the display under the cursor; closes when it
  loses focus", and start fresh each time it is shown.
- **Rationale**: "A Spotlight-like window" (`index.ts`) that appears on the display the user is working on and
  takes the keyboard. "Each time the window is shown it gets focus: start fresh."
- **Alternatives considered**: None recorded.

## The switcher is optional; the main shortcut falls back to the panel

- **Decision**: A `quickSwitcher` feature switch, on by default; when off, the main shortcut toggles the panel.
- **Rationale**: Optional behaviours are "each switchable in Settings"; the design options in [002-panel-and-pill/research.md](../002-panel-and-pill/research.md) (formerly `docs/design-options.md`) lists the quick
  switcher among features that are "All on by default; switch any off to compare."
- **Alternatives considered**: None recorded.

## Recording a shortcut pauses the global shortcuts

- **Decision**: While a shortcut field records, all of Agent Pulse's global shortcuts are unregistered and
  registered again afterwards.
- **Rationale**: "Global shortcuts are paused meanwhile, so pressing the current one records it instead of firing
  it."
- **Alternatives considered**: None recorded.

## Keys recorded by position, with a required modifier

- **Decision**: Build the shortcut from the physical key code and require ⌃, ⌥ or ⌘.
- **Rationale**: "The key itself, by position, so ⌥C gives 'C' and not 'ç'." "A shortcut needs ⌃, ⌥ or ⌘"
  (`ui.tsx`); ⇧ alone does not count.
- **Alternatives considered**: Reading the typed character, rejected because ⌥ changes it.

## A failed registration is shown as "taken"

- **Decision**: Treat a shortcut that the operating system refuses to register (or that is not a valid shortcut)
  as taken, report it on the Setup page and under the field, and keep the menu as a way in.
- **Rationale**: "Invalid accelerator in settings.json; the menu still works." Registration success is the only
  signal available about other apps' shortcuts.
- **Alternatives considered**: None recorded.

## Settings moved to a settings window with a shortcut recorder

- **Decision**: Shortcuts are changed in Settings › General with a click-and-press recorder (2026-11-10).
- **Rationale**: "The menu-bar menu had grown into six submenus of options", so settings moved to their own window.
- **Alternatives considered**: Options in the menu-bar menu (the earlier design).
