# SoaringUI · UI for World of Warcraft Addons

SoaringUI is a Lua 5.1 UI library for World of Warcraft Forever addons. Embed it in your addon to build in-game interfaces with RallyCall’s charcoal and bronze theme.

[Preview components and copy Lua examples](https://wow-ui.soaring-labs.com/) · [中文开发指南](README.zh-CN.md)

The website is an interactive reference for addon developers. The controls run in WoW, and no web component package is distributed.

The Next.js App Router site renders the interactive overview, guides, and individual component pages using the shared React game widgets. See examples under **website/lib/catalog.js** and API docs under **website/lib/docs.js**. Browser rendering approximates the game. The Gallery is a separate development addon.

## What is stable in v1

See the [release notes](CHANGELOG.md) for changes in 1.2.0 and earlier releases. The 1.x compatibility contract includes documented constructors, options and instance methods, the host namespace, semantic token names, callback conventions, manifest selection and lock verification. New optional features can land in minor releases. Removing a public entry point or changing its contract requires a major version. Internal modules, underscore fields, generated Lua ordering, exact colors and private frame trees may change. [The API test](tests/lua/api.lua) checks the minimum export set.

Use `ns.SoaringUI` in every addon. The two existing hosts retain `ns.DS`. Constructors use a dot and instance methods use a colon. Coordinates start at the top left, with positive y pointing down. The host owns game data, actions, localization and saved variables. Load the runtime once per addon. A version number identifies the source API. Different selections from that version have different file hashes.

## Direct embedding and upgrades

Use Python 3.9+ in the SoaringUI checkout. This workflow places the runtime next to a TOC that lists `SoaringUI.lua` once before the first consumer. It works with both [RallyCall](examples/configs/RallyCall.json) and [LootBook](examples/configs/LootBook.json).

```sh
# Start a new addon in an empty directory. Its command will be /myaddon.
python3 scripts/soaringui.py init ../MyAddon --starter
python3 scripts/soaringui.py add ../MyAddon Drawer OverlayStack --icons refresh
python3 scripts/soaringui.py build ../MyAddon --dry-run
python3 scripts/soaringui.py build ../MyAddon --pin

# Reproduce and verify a pinned build.
python3 scripts/soaringui.py build ../MyAddon
python3 scripts/soaringui.py check ../MyAddon

# Review an upgrade from the new checkout. Only the last command applies it.
python3 scripts/soaringui.py upgrade ../MyAddon --dry-run
python3 scripts/soaringui.py upgrade ../MyAddon --pin
```

For an existing addon without a manifest, omit `--starter` and add the TOC line yourself. Skip initialization when a manifest already exists. The project path contains `SoaringUI.json` and `SoaringUI.lock`. The CLI finds a single TOC in that directory or under `addon/<name>`. For other layouts pass `--addon-dir path/inside/project` to build, check or upgrade. Run the host's existing packaging command afterwards.

Commit the manifest and lock. Keep both license files in the package. A normal build can restore missing pinned files. A changed local runtime, conflicting license or unrelated texture blocks overwriting. Removed icons stay on disk for review. With a clean checkout the lock records its Git revision. Source archives and edited checkouts use a `content:` fingerprint. File hashes are always checked. `check` also compares a fresh render when the source version matches the pin. `upgrade` defaults to preview. The CLI leaves host Lua, TOC entries and the game's AddOns folder alone.

## Interaction recipes

The [settings example](examples/patterns/Layers.lua) and [loot example](examples/patterns/Rows.lua) run in the Gallery as `/sui Layers` and `/sui Rows`. Each has a matching JSON selection. The website at `/patterns` displays their source and uses synthetic data for the interactive previews.

### Layers

Create one `UI.createOverlayStack(owner)` for a window. Pass it as `stack` to Drawer, Dialog, Dropdown, Popover or ContextMenu. Opt-in leaves the existing host dismissal path intact for other controls.

```lua
local stack = UI.createOverlayStack(window)
local settings = UI.createDrawer(window.body, { stack=stack, w=240, padding=12 })
local confirm = UI.createDialog(window.body, { stack=stack, closeOnBackdrop=true })
UI.createButton(settings.body, { x=0, y=0, w=100, h=28, label="Reset",
    onClick=function() confirm:Open() end,
})
settings:Open()
```

- `stack:Top()` keeps returning a closing frame until it hides. `stack:Dismiss()` consumes one Escape, including repeats during an exit. It returns false for an empty stack, external edit focus or combat lockdown. Focus inside the top layer clears first. A layer with `closeOnEscape=false` protects layers below it. Set `keyboard=false` on the stack when your host already routes Escape.
- `stack:Attach(frame, {onDismiss=fn, closeOnOutside=true, anchor=button})` binds a custom child once. The callback receives the frame and should close it. Omit the callback to use its `Close` method. Outside clicks ignore the top layer and its anchor. Call `stack:Raise(frame)` to bring an already visible custom layer back to the front. Built-in controls do this automatically when reversing an exit. `stack:Clear()` immediately hides all layers. Hiding the owner clears them too.
- `UI.createDrawer(parent, opts)` supports `side="left"` or `"right"` (default), `w`, `h`, `padding`, `bg`, `border`, `closeOnOutside` (off by default) and `closeOnEscape`. Put content in `.body`. Use `Open(instant)`, `Close(instant)`, `SetOpen(open, instant)` and `IsOpen()`. Open and close return whether the target state changed. By default the face travels its full width. Set `distance=18` to fade in while travelling 18 units, or `distance=0` for a fade alone. The distance must be between zero and the width. A drawer clips its face to the panel bounds and respects reduced motion.

### Rows

- `UI.createScrollbar(parent, {h=140, visible=5, total=20, step=1, onChange=fn})` uses zero-based offsets. Call `Wheel(delta)`, `GetValue()` or `SetValue(value, silent)`. The default snaps to whole units. Use `snap=false` for fractions. `SetRange(visible, total, offset)` silently clamps and returns the new offset. The thumb hides when everything fits.
- `UI.createScrollArea` continues to expose `.view`, `.child`, `.track`, `.thumb`, `SetViewportHeight`, `SetContentHeight`, `GetScroll` and `ScrollTo`. Wheel and drag report changed pixel offsets through `onScroll`. Programmatic scrolling remains silent.
- `UI.createRowPool(parent, {count=n, create=fn, bind=fn, reset=fn, key=fn})` creates n frames once via `create(parent, slot)`. `Update(items, first)` calls `bind(row, item, index, slot)` for visible items. First, index and slot start at one. The optional `key(item, index)` supplies stable identity for in-place edits. `reset(row, oldItem, oldIndex)` releases stale presentation and owned tooltips. `Clear()` releases and hides rows.
- Store `pool:Token(row)` on mouse-down and call `pool:Get(row, token)` on click to retrieve the current item and index. A recycled binding returns nil. ListView performs this check internally and accepts `key` and `onReset`. Keep record selection and filtering in the host.

LootBook uses fixed slots for its dungeon and boss lists and the slot and tier menus. Use stable keys for rebuilt entries, cancel a pending press when a menu closes, and release all moving portraits before binding the first row. If a host keeps selection or hover state outside the item, refresh it in `bind` even when the key stays the same.

RallyCall keeps a ring of 15 rows. In its 500-player simulation, 100 one-row shifts of a full viewport painted 100 entering rows. Replaying the same positions through RowPool 1.0.0 invoked `bind` 1,500 times. The comparison counts calls. Frame time depends on how expensive each row is to draw. Keep the ring for expensive incremental updates. An incremental mode would need an explicit way to repaint unchanged keys after a data or selection change.

## Website

Use Node.js 22.13+ and npm in the `website/` directory. Install with `npm ci`, then run `npm run dev`. For a local production build, run `npm run build` and `npm start -- --hostname 127.0.0.1 --port 4173`. Pages include `/` (overview), `/components/button`, `/foundation`, `/showcase`, `/patterns` and `/start`.

For Vercel import the SoaringUI repository with the root directory set to **website** and the Next.js preset. Include files outside the root directory so the build can read `VERSION`, `examples/patterns/` and `src/tokens/theme.json`. The build command is `npm run build`. Leave the output directory at its framework default. No Python, Lua, secrets or external services are needed to build the site. Only public assets belong in website/public/. From the repository root, `python3 scripts/preview.py` builds the compact six-control `dist/Sampler.html` preview locally.

## ZIP-only embedding

Choose this separate workflow for a clean addon whose TOC loads `Libs/SoaringUI/`. Its lock has a different format. Python 3.9+ is sufficient. The library builds independently of the website and other addon repositories. The example keeps only its TOC, Main.lua and dependency lock in source.

```sh
python3 scripts/build.py --runtime-only
python3 scripts/embed.py examples/SoaringStarter
```

Extract dist/SoaringStarter.zip into Interface/AddOns and open it with /suistart. Use the TOC in [the starter](examples/SoaringStarter/SoaringStarter.toc) as a template. Rename the folder, TOC, global frame and slash command for a new host. Run `python3 scripts/embed.py ../MyAddon --pin` once to record the reviewed version and file hashes in SoaringUI.lock. Commit that lock with the host. Omit --pin for normal builds. Keep the corresponding runtime archive for later builds. A standalone copy of embed.py can take `--library SoaringUI-1.2.0.zip --output MyAddon.zip`.

The packager targets a clean, single-TOC addon directory. It includes TOC, Lua, XML, supported game media and licenses. It adds Libs/SoaringUI only inside the output ZIP. Each addon ships its own private copy. This reduces duplicated source maintenance, not installed size. Existing custom release pipelines can instead use manual embedding.

## Build only the components you use

Save [this example](examples/configs/Minimal.json) as `SoaringUI.json` in the addon. Match the checkout's `VERSION` exactly. Use case-sensitive constructor names without `create`. For `getTooltip()`, request `Tooltip`.

```json
{
  "version": "1.2.0",
  "components": ["Button", "Dialog"],
  "icons": ["refresh"]
}
```

This adds Surface, Text and Icon automatically. List everything your own code uses, including dynamic choices and controls inside copied examples. The builder reads the manifest only. It always includes core helpers, drawing primitives, tokens and motion.

```sh
python3 scripts/build.py --config ../MyAddon/SoaringUI.json --output dist/custom/MyAddon.zip
python3 scripts/embed.py ../MyAddon --library dist/custom/MyAddon.zip --pin
```

Commit the manifest and `SoaringUI.lock`. Repeat both commands without `--pin` for normal builds. Review changed files before pinning again. Keep passing `--library` to select the custom runtime. Without `--output`, custom builds write `dist/custom/SoaringUI-1.2.0.zip`. Full builds and Gallery keep their existing paths.

- `icons` is optional. List external textures by key — `refresh`, `usersThree`, `gearSix`, `xRegular`, `plus`, `user`. Geometric icons such as `check`, `close` and `search` need no file. Header includes settings and logo textures. Logo and MinimapButton include the default logo.
- [The module registry](scripts/components.py) lists all components. Names starting with an underscore are private. The [RallyCall](examples/configs/RallyCall.json) and [LootBook](examples/configs/LootBook.json) examples track the hosts’ direct component and icon selections, including OverlayStack in RallyCall and Scrollbar and RowPool in LootBook. Hosts supply their own artwork.
- Run `python3 tests/integration/selective.py` after a full runtime build to check every constructor and the custom ZIP workflow with Lua 5.1.

## Manual embedding

Copy the contents of dist/SoaringUI into the addon root. List SoaringUI.lua before the first consumer in the addon's TOC. Keep both license files. All runtime state belongs to the host namespace. No extra player dependency.

```lua
local _, ns = ...
local UI = ns.SoaringUI
local win = UI.createWindow(UIParent, { w=480, h=320 })
local header = UI.createHeader(win.body, {
    title="My addon", onClose=function() win:Close() end,
})
win:BindDrag(header)
UI.createInput(win.body, {
    x=16, y=header:GetHeight()+16, w=238, h=26,
    icon="search", clearable=true, maxLetters=64, placeholder="Search",
})
```

## Basic controls

Use `UI.createText(parent, opts)` for text and `UI.createIcon(parent, "gearSix", opts)` for an icon. The Icon page lists all supported names. Use `iconOnly=true` with Button for an icon button. For a filter chip use Checkbox with `variant="chip"`, `value` and `onChange(value)`. Clicks toggle the value automatically.

The Showcase guide builds settings panels, empty views and status labels from basic controls. For older addons still using search boxes, controlled chips, status badges or resizable empty views, load the optional [compatibility example](examples/recipes/LegacyControls.lua) after SoaringUI.lua and before consumer code. It is excluded from the runtime. Current RallyCall and LootBook integrations do not require these wrappers.

## Input and selection

Use `createInput` for plain text and search. The optional `icon` and `clearable` settings work independently. Input and TextArea both expose `GetValue()`, `SetValue(text, silent)`, `SetFocus()`, `ClearFocus()` and `.edit`. TextArea still returns the native EditBox. Set `multiline=true` to keep newlines.

Pass either `items` or `buildContent(content, trigger)` to `createDropdown`. A custom menu requires a positive `menuHeight`. The builder runs once. Put controls in `content`, store selections in the addon, update the caption with `trigger:SetValue(text)` and close with `trigger.menu:SetOpen(false)`. See the Dropdown page for a multi-select example. Use `createSelectTrigger` alone when the addon owns the popup.

## Feedback and overlays

- Replace `createLoading` with `UI.createIcon(parent, "refresh", {size=18, color="accent"})` and call `icon:SetBusy(true)` or `icon:SetBusy(false)`. Use Button for a clickable refresh action.
- Replace `createStatusBadge` with a texture and Text. The Showcase example includes five tones and hides the group when the message is empty.
- `UI.createDialog(parent, {w=420, h=280, padding=12})` covers its parent. Add your own title, text and buttons to `dialog.body` and call `dialog:Open()`. Move the former `onConfirm` action into the button handler and run it only if `dialog:Close()` returns true. Escape closes outside combat by default. Set `closeOnBackdrop=true` to allow dismissal by clicking the shade.
- `UI.createPopover(parent, {anchor=button, w=180, h=80})` provides a floating surface. Use `atCursor=true` for cursor placement or `x` and `y` for explicit coordinates. Use `Open()`, `Close()`, `IsOpen()` or `SetOpen(open, instant)`. Set `closeOnOutside=false` or `closeOnEscape=false` when the host handles dismissal.

## Motion

The site and Lua runtime share durations and easing curves from `src/tokens/theme.json`. Preview the curves at `/foundation`. For web controls use the `--m-tr-*` CSS variables generated by `website/lib/motion.js`. Use `usePresence` for reversible overlays and `subscribeMotion` for continuous work, unsubscribing on unmount. The site respects reduced motion preferences.

The addon uses src/lua/Motion.lua for eased transitions, looping indicators and timed dismissal. Durations in src/tokens/theme.json are seconds. Call `UI.setReducedMotion(true)` to skip visual movement without shortening the time a notification stays readable. Changes are scoped to this addon. Use `DS.fade` for arbitrary frames or textures so an existing OnUpdate handler remains untouched.

### Custom panels in 1.1

Use `UI.isReducedMotion()` to read this addon's preference. `UI.transition(frame, from, to, seconds, paint, complete)` applies it automatically. Reserve the frame's OnUpdate slot for this transition. Use a separate child frame if the panel already has an update loop.

```lua
local function showPanel(open)
    local start = panel:IsShown() and panel:GetAlpha() or 0
    if open then panel:Show() end
    UI.transition(panel, start, open and 1 or 0, open and UI.motion.menu or UI.motion.panel,
        function(value) panel:SetAlpha(value) end,
        function() if not open then panel:Hide() end end)
end
```

Pass progress in [0, 1] and the full duration for the chosen direction. Increasing values ease out and decreasing values ease in, both quadratically. A reversal starts at the last painted value supplied by the host. Remaining distance scales the duration. Replacing a transition, even from its final paint, discards its pending completion. At the end the handler detaches, paints the destination and calls the optional completion once. Zero seconds, equal endpoints or reduced motion finish immediately. Enabling reduced motion during a transition finishes it on the next update. A hidden frame pauses updates. Clear its OnUpdate and reset the host state on hide if a hidden panel should forget its progress.

### Interaction options

- Sidebar selection moves the accent and fill together. Use `Select(i, true)` to snap silently.
- Toast notifications restart on `Notify(text)`, pause on hover and close on click or `Dismiss()`. Reduced motion hides the progress bar without shortening the reading time.
- Sliders follow native dragging directly. Programmatic `SetValue(v)` animates the thumb and fill together. Pass true as the second argument for an immediate, silent update.
- List views retain selection while scrolling. Use `Select(index, silent)` or `SetItems(items, selected)`. Tables preserve selection by record identity when sorting.
- Standard centered buttons move down one UI unit on press while their hit area stays fixed. Use `pressFeedback=false` to opt out or `pressFeedback=true` to opt in for custom mouse handlers or left-aligned controls. Refresh icons support `pulseOnClick=true`. For real requests use `SetState("busy")` and `SetState("default")`.
- Pass `interactive=true` to `createRoleIcon` or `createClassIcon` for a button with a native texture in `.icon`. The default remains a texture.
- Use `tip:Begin(owner, {animate=true})` for reversible tooltip transitions. See the [component comparison](tests/parity.zh-CN.md) for test coverage and client differences.

### Shared interaction motion

Use the first row of `/sui` as a reference. The Lua components and web preview share the presets in `src/tokens/theme.json`.

| Interaction | Presets | Full duration | Feedback |
|---|---|---|---|
| Hover in, hover out and focus | `control`, `row` | 160 ms each way | Fill, border, label and icon change together. The primary button uses `bgPrimaryHover`. |
| Press and return | `pressDown`, `press` | 80 / 140 ms | The face moves down one UI unit. A plain checkbox compresses only its box. Hit areas stay fixed and quick taps dispatch immediately. |
| Toggle and check | `switch`, `check` | 160 ms | The thumb slides or the check draws in two strokes. Checked controls still respond to hover. |
| Tabs and sidebar | `segment` | 180 ms | The indicator follows selection. Hover only tints the item under the pointer. |
| Slider | `slider` | 100 ms | Only programmatic values interpolate. Direct dragging, scrolling and moving windows follow the pointer. |

Controls and overlay entrances use quadratic ease-out. Color changes interpolate with premultiplied alpha and reverse from the current color. Menus, tooltips and dialogs retain individual entrance and exit durations. Hide and recycling settle interaction feedback. `UI.setReducedMotion(true)` applies the target state immediately and preserves message dwell time.

Custom-painted `menuItem` and `rowAction` buttons can opt in with `colorMotion="row"`. Standalone scrollbars provide immediate grip feedback by default and support `animate=true` for tinting. Built-in menus, lists and scroll areas already opt in.

After building, run `lua5.1 tests/lua/interactions.lua` for interrupted transitions, hiding and recycling. Run `lua5.1 tests/lua/motion_bench.lua [runtime.lua] [runs]` under identical conditions to compare warmed-up Lua CPU time, temporary allocations and selected drawing calls. This simulation does not measure game FPS.

## Build and verify

Use Python 3.9+, Node.js 22.13+ and Lua 5.1. Node generates Samples.lua from the same catalog function that powers the copy button. Only the development Gallery includes it. Use `/sui Button` or any other catalog ID for a single sample.

```sh
cd website
npm ci
npm run build
npm test
npm run test:addon
```

Run `python3 scripts/verify.py` from the repository root with Lua 5.1. Set `LUA` to select an executable. Run `python3 scripts/verify.py --hosts` for the same suite plus both sibling addons. It checks the examples and existing locks before upgrading scratch copies, rebuilds without repinning, runs the hosts’ own tests and the RallyCall performance suite, checks the release and development packages, and loads both packaged runtimes in either order. Mixed-version coverage runs when a previous runtime is available. Only the version literal in each scratch test is adjusted.

LootBook needs its existing offline inputs `Data.lua`, `Crafting.lua`, `Reputation.lua`, `PvP.lua` and `evidence.csv` under `output/`, plus `data/t1-sets.lua`, plus a Python environment with `lupa.lua51` (default `.venv/bin/python` in the data root). On POSIX the host run can also use that VM if no Lua executable is installed. For a separate worktree use `python3 scripts/verify.py --hosts --lootbook ../LootBook-worktree --lootbook-inputs ../LootBook`. See `--help` for path overrides. No host checkout, data file or installed addon is modified. Keep the reference selection in sync when adding or dropping components in either addon.

The build emits runtime, Gallery and source ZIPs under `dist/`, plus `SoaringUI-1.2.0-SHA256SUMS.txt`. Tests rebuild the ZIPs from the source archive in an empty directory. Edit the ordered fragments in `src/lua/` and rebuild. Do not load them individually. After a reviewed runtime change, refresh the starter lock with `python3 scripts/embed.py examples/SoaringStarter --pin` and rebuild the source package.

For in-game acceptance use the separate Gallery. Test both recipes with normal and reduced motion, varied UI scales, rapid Escape, reopening, combat changes and both addons enabled. Browser previews and mock frames cannot verify real client rendering, event order or protected input.

MIT. Includes RallyCall code by SoaringLabs and icon assets covered by Phosphor-LICENSE.txt. Game-native assets are referenced through client APIs.

## Composing a window

`UI.createWindow` provides a screen-clamped frame with show and close animations. Its `win.body` fills the window except for the inset given by `padding` (default 1). For a draggable window without a title bar, call `win:BindDrag(win.body)`. Supply a unique `name` for Esc dismissal.

To migrate an existing window, move `title` to a separate Header, connect `onClose` to `win:Close()` and position the remaining controls below the header. The [starter addon](examples/SoaringStarter/Main.lua) shows the complete setup.

Use `UI.createBar` for both toolbars and footers. Place controls in `bar.left`, `bar.center` and `bar.right`. The [starter](examples/SoaringStarter/Main.lua) uses `bg="bgFooter"` and updates the status label with `SetText`. Tabs and Sidebar are grouped under Navigation.

The Showcase guide composes sections from Surface, text and controls. For a fixed divider, use `UI.addDivider(parent, "HORIZONTAL", {x=8, y=24, length=120})`. It returns a texture. Omit `length` to stretch with the parent. See Foundation for vertical lines and insets.

To migrate from `UI.createPanel`, use `UI.createSurface` with explicit dimensions and offsets, `bg="bgToolbar"`, `border="borderSubtle"` and `padding=UI.layout.padding`. Any numeric padding, including zero, creates `surface.content`. Call `surface:Layout()` after resizing it. Omit padding to attach children directly to the surface.

For a custom frame, start with `UI.createSurface` and anchor the header, toolbar, sidebar, content and footer as needed. Your addon controls placement, resizing, dragging and closing. See the [custom layout example](README.zh-CN.md#自定义布局).
