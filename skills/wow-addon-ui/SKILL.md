---
name: wow-addon-ui
description: Build, integrate and verify SoaringUI for World of Warcraft Forever addons, including RallyCall and LootBook. Use for Lua controls, in-game UI, private runtime upgrades and interaction previews.
---

# SoaringUI

Find the checkout beside the host project or under `~/Desktop/Personal/SoaringUI`. Read the host's TOC, `SoaringUI.json`, `SoaringUI.lock` and installed Lua header before choosing APIs. Each host pins its own version and selection. Read the matching README and inspect `scripts/components.py`, `src/tokens/theme.json`, `website/lib/catalog.js` and `examples/patterns/`.

## Work in the right layer

- Use `ns.SoaringUI`. RallyCall and LootBook also expose `ns.DS`. Use a dot for constructors and a colon for methods. Coordinates start at the top left with positive y pointing down.
- Keep translations, fetching, filtering, record selection, combat-sensitive actions, branding and persistence in the host. Account for long labels and native tooltip ownership. Prefer semantic tokens and composition.
- In 1.x use one optional `OverlayStack` per owner. A host with its own Escape path can pass `keyboard=false` and call `Dismiss()`. Do not bind a second keyboard handler. Check rapid dismissal, focus, outside clicks, combat transitions and reopening. See `examples/patterns/Layers.lua`.
- From 1.1, use Drawer `distance` for a short slide. For anchored panels or menus that extend past a clipped drawer, keep host geometry and use `UI.transition(frame, from, to, seconds, paint, complete)` on a dedicated OnUpdate slot. Pass current progress on reversal. The helper honors `UI.isReducedMotion()`.
- Use `ScrollArea` for a native pixel viewport or `Scrollbar` for custom offsets. `RowPool:Update(items, first)` starts at one. Use stable record keys, reset stale hover and tooltips, and check a press token before acting on a recycled row. Retain an existing optimized host pool when appropriate. See `examples/patterns/Rows.lua`.

## Build and verify

- For direct embedding run `python3 scripts/soaringui.py check PATH` and `upgrade PATH --dry-run` from the library root. Only use `upgrade PATH --pin` for an authorized, reviewed upgrade. Regular `build PATH` reproduces the lock. Preserve unrelated host edits and do not edit generated Lua. For a TOC loading `Libs/SoaringUI/`, keep using `scripts/embed.py` and its matching ZIP lock.
- For library changes edit `src/lua/` and `src/tokens/`. Maintain selective dependencies, API compatibility, site, Gallery and both READMEs. Run `python3 scripts/build.py`, review the runtime and update the example lock with `python3 scripts/embed.py examples/SoaringStarter --pin` when needed.
- Run `python3 scripts/verify.py` with Lua 5.1 and Node 22.13+. Use `--hosts` for isolated RallyCall and LootBook tests when both checkouts are available. Run `npm run build && npm test` in `website/`.
- Distinguish mock tests, web rendering, package verification, installation and real-client results. In an authorized safe client use `/sui Layers`, `/sui Rows` and `/sui <component>` to check layout, interaction and idle cleanup. Never treat a web preview as in-game evidence.
