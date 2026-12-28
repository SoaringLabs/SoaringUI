# SoaringUI · UI for World of Warcraft Addons

SoaringUI is a Lua 5.1 UI library for World of Warcraft Forever addons. Embed it in your addon to build in-game interfaces with RallyCall’s charcoal and bronze theme.

[Preview components and copy Lua examples](https://wow-ui.soaring-labs.com/) · [中文开发指南](README.zh-CN.md)

The website is an interactive reference for addon developers. The controls run in WoW, and no web component package is distributed.

The Next.js App Router site renders the interactive overview, guides, and individual component pages using the shared React game widgets. See examples under **website/lib/catalog.js** and API docs under **website/lib/docs.js**. Browser rendering approximates the game. The Gallery is a separate development addon.

## Website

Use Node.js 22.13+ and npm in the `website/` directory. Install with `npm ci`, then run `npm run dev`. For a local production build, run `npm run build` and `npm start -- --hostname 127.0.0.1 --port 4173`. Pages include `/` (overview), `/components/button`, `/foundation`, `/showcase` and `/start`.

For Vercel import the SoaringUI repository with the root directory set to **website** and the Next.js preset. Include files outside the root directory so the build can read `VERSION` and `src/tokens/theme.json`. The build command is `npm run build`. Leave the output directory at its framework default. No Python, Lua, secrets or external services are needed to build the site. Only public assets belong in website/public/. From the repository root, `python3 scripts/preview.py` builds the compact six-control `dist/Sampler.html` preview locally.

## Package a new addon

Python 3.9+ is sufficient. The library builds independently of the website and other addon repositories. The example keeps only its TOC, Main.lua and dependency lock in source.

```sh
python3 scripts/build.py --runtime-only
python3 scripts/embed.py examples/SoaringStarter
```

Extract dist/SoaringStarter.zip into Interface/AddOns and open it with /suistart. Use the TOC in [the starter](examples/SoaringStarter/SoaringStarter.toc) as a template. Rename the folder, TOC, global frame and slash command for a new host. Run `python3 scripts/embed.py ../MyAddon --pin` once to record the reviewed version and file hashes in SoaringUI.lock. Commit that lock with the host. Omit --pin for normal builds. Keep the corresponding runtime archive for later builds. A standalone copy of embed.py can take `--library SoaringUI-0.2.0.zip --output MyAddon.zip`.

The packager targets a clean, single-TOC addon directory. It includes TOC, Lua, XML, supported game media and licenses. It adds Libs/SoaringUI only inside the output ZIP. Each addon ships its own private copy. This reduces duplicated source maintenance, not installed size. Existing custom release pipelines can instead use manual embedding.

## Build only the components you use

Save [this example](examples/configs/Minimal.json) as `SoaringUI.json` in the addon. Match the checkout's `VERSION` exactly. Use case-sensitive constructor names without `create`. For `getTooltip()`, request `Tooltip`.

```json
{
  "version": "0.2.0",
  "components": ["Button", "Dialog"],
  "icons": ["refresh"]
}
```

This adds Surface, Text and Icon automatically. List everything your own code uses, including dynamic choices and controls inside copied examples. The builder reads the manifest only. It always includes core helpers, drawing primitives, tokens and motion.

```sh
python3 scripts/build.py --config ../MyAddon/SoaringUI.json --output dist/custom/MyAddon.zip
python3 scripts/embed.py ../MyAddon --library dist/custom/MyAddon.zip --pin
```

Commit the manifest and `SoaringUI.lock`. Repeat both commands without `--pin` for normal builds. Review changed files before pinning again. Keep passing `--library` to select the custom runtime. Without `--output`, custom builds write `dist/custom/SoaringUI-0.2.0.zip`. Full builds and Gallery keep their existing paths.

- `icons` is optional. List external textures by key — `refresh`, `usersThree`, `gearSix`, `xRegular`, `plus`, `user`. Geometric icons such as `check`, `close` and `search` need no file. Header includes settings and logo textures. Logo and MinimapButton include the default logo.
- [The module registry](scripts/components.py) lists all components. Names starting with an underscore are private. [The RallyCall example](examples/configs/RallyCall.json) includes Dialog and the controls used by the legacy recipes. It leaves host artwork and legacy wrappers to the addon.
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

The Showcase guide builds settings panels, empty views and status labels from basic controls. For older addons still using search boxes, controlled chips, status badges or resizable empty views, load the optional [compatibility example](examples/recipes/LegacyControls.lua) after SoaringUI.lua and before consumer code. It is excluded from the runtime. The isolated RallyCall integration test loads this example for legacy hosts.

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

### Interaction options

- Sidebar selection moves the accent and fill together. Use `Select(i, true)` to snap silently.
- Toast notifications restart on `Notify(text)`, pause on hover and close on click or `Dismiss()`. Reduced motion hides the progress bar without shortening the reading time.
- Sliders follow native dragging directly. Programmatic `SetValue(v)` animates the thumb and fill together. Pass true as the second argument for an immediate, silent update.
- List views retain selection while scrolling. Use `Select(index, silent)` or `SetItems(items, selected)`. Tables preserve selection by record identity when sorting.
- Standard centered buttons move down one UI unit on press while their hit area stays fixed. Use `pressFeedback=false` to opt out or `pressFeedback=true` to opt in for custom mouse handlers or left-aligned controls. Refresh icons support `pulseOnClick=true`. For real requests use `SetState("busy")` and `SetState("default")`.
- Pass `interactive=true` to `createRoleIcon` or `createClassIcon` for a button with a native texture in `.icon`. The default remains a texture.
- Use `tip:Begin(owner, {animate=true})` for reversible tooltip transitions. See the [component comparison](tests/parity.zh-CN.md) for test coverage and client differences.

## Build and verify

Use Python 3.9+, Node.js 22.13+ and Lua 5.1. Node generates Samples.lua from the same catalog function that powers the copy button. Only the development Gallery includes it. Use `/sui Button` or any other catalog ID for a single sample.

```sh
cd website
npm ci
npm run build
npm test
npm run test:addon
```

Use Lua 5.1 as `lua` on PATH. From the repository root, optional host integration tests (`python3 scripts/integration.py`) use disposable copies of sibling RallyCall and LootBook checkouts and LootBook's Python environment with lupa.lua51. No game data or account access is required. The Lua sources are ordered fragments of one file. Edit them and rebuild. Do not load them individually.

MIT. Includes RallyCall code by SoaringLabs and icon assets covered by Phosphor-LICENSE.txt. Game-native assets are referenced through client APIs.

## Composing a window

`UI.createWindow` provides a screen-clamped frame with show and close animations. Its `win.body` fills the window except for the inset given by `padding` (default 1). For a draggable window without a title bar, call `win:BindDrag(win.body)`. Supply a unique `name` for Esc dismissal.

To migrate an existing window, move `title` to a separate Header, connect `onClose` to `win:Close()` and position the remaining controls below the header. The [starter addon](examples/SoaringStarter/Main.lua) shows the complete setup.

Use `UI.createBar` for both toolbars and footers. Place controls in `bar.left`, `bar.center` and `bar.right`. The [starter](examples/SoaringStarter/Main.lua) uses `bg="bgFooter"` and updates the status label with `SetText`. Tabs and Sidebar are grouped under Navigation.

The Showcase guide composes sections from Surface, text and controls. For a fixed divider, use `UI.addDivider(parent, "HORIZONTAL", {x=8, y=24, length=120})`. It returns a texture. Omit `length` to stretch with the parent. See Foundation for vertical lines and insets.

To migrate from `UI.createPanel`, use `UI.createSurface` with explicit dimensions and offsets, `bg="bgToolbar"`, `border="borderSubtle"` and `padding=UI.layout.padding`. Any numeric padding, including zero, creates `surface.content`. Call `surface:Layout()` after resizing it. Omit padding to attach children directly to the surface.

For a custom frame, start with `UI.createSurface` and anchor the header, toolbar, sidebar, content and footer as needed. Your addon controls placement, resizing, dragging and closing. See the [custom layout example](README.zh-CN.md#自定义布局).
