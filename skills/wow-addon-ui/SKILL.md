---
name: wow-addon-ui
description: Build or refine SoaringLabs World of Warcraft addon interfaces with SoaringUI, including RallyCall and LootBook. Use for Lua frames, widgets, addon design tokens, interaction previews, and UI consistency checks.
---

# SoaringUI

Find the SoaringUI checkout beside the addon repo or in ~/Desktop/Personal/SoaringUI. Check the version header of the consumer's DesignSystem.lua or SoaringUI.lua. Use website/lib/catalog.js for executable examples, README.zh-CN.md for integration, and src/tokens/theme.json for color, typography, spacing and motion. The deployed consumer may be pinned to a different version.

- Reuse ns.SoaringUI controls before drawing raw frames. Existing RallyCall and LootBook code can continue using ns.DS. Call constructors with a dot and instance methods with a colon. x and y are offsets from the top left, positive down for y. Use the API of the pinned version.
- Keep translations, persistence, fetching, filtering, combat-sensitive actions and product branding in the host. Supply localized labels and allow longer strings. Use semantic tokens and check hover, disabled, focus, keyboard dismissal, clipping and reopening.
- Instantiate once, update in place. A recycled row must point to its current record. Reset stale hover, tooltip and selection. Stop updates when idle and avoid assigning protected behavior in combat.
- For library changes edit src/lua/ and src/tokens/, then run python3 scripts/build.py. Keep examples and Gallery in sync. Run Lua 5.1 tests/lua/run.lua, node tests/integration/examples.cjs, and the applicable host suites. scripts/vendor.py reports drift without writing until the reviewed SHA is supplied. Preserve unrelated working changes. Avoid pushing an upgrade into unrelated plugins.
- Check rendered controls in the static site and compare with /sui when game access is safe and authorized. Separate mock tests, browser evidence, installation and actual client acceptance. Never use a simulated screenshot as an in-game baseline.
