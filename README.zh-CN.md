# SoaringUI · 魔兽世界插件组件库

SoaringUI 是内嵌在魔兽世界插件中的 Lua UI 组件库，面向无限服 16001。[官网](https://wow-ui.soaring-labs.com/)仅用于查阅文档、预览控件和复制 Lua 示例，不提供 Web 组件包。

[1.2.0](CHANGELOG.md) 沿用集结号的暖炭黑、古铜金和细边框，统一了悬停、按压和切换动效。运行时代码使用 Lua 5.1，每个插件独立持有组件实例、动画和 Tooltip。

## 1.x 的兼容范围

1.x 保留文档中公开的构造器、参数、实例方法、回调约定、语义化设计参数名、组件选择方式和锁文件校验。次版本可以添加可选能力，删除或改变已有公开接口的约定需要升级主版本。下划线字段、内部模块、生成文件中的代码顺序、颜色值和内部帧结构可以调整。[公开接口测试](tests/lua/api.lua)列出了基础导出项。

新插件使用 `ns.SoaringUI`，集结号和路书继续保留 `ns.DS`。每个插件只加载自己的运行库一次。版本相同但组件选择不同的包可以有不同的文件哈希。业务数据、翻译、战斗相关动作和偏好保存由插件负责。

## 与 TOC 同目录接入

从 SoaringUI 仓库根目录执行以下命令。需要 Python 3.9+。这套流程兼容[集结号的根目录结构](examples/configs/RallyCall.json)和[路书的嵌套目录结构](examples/configs/LootBook.json)。

```sh
# 新建示例插件，安装后以 /myaddon 开关窗口
python3 scripts/soaringui.py init ../MyAddon --starter
python3 scripts/soaringui.py add ../MyAddon Drawer OverlayStack --icons refresh
python3 scripts/soaringui.py build ../MyAddon --dry-run
python3 scripts/soaringui.py build ../MyAddon --pin

# 日常构建和只读检查
python3 scripts/soaringui.py build ../MyAddon
python3 scripts/soaringui.py check ../MyAddon

# 升级前先看差异，确认后再执行最后一行
python3 scripts/soaringui.py upgrade ../MyAddon --dry-run
python3 scripts/soaringui.py upgrade ../MyAddon --pin
```

- 新项目用空目录执行 `init --starter`。已有插件首次接入时省略 `--starter`，自己把 `SoaringUI.lua` 列到 TOC 的首个使用者之前。已有清单的插件跳过初始化。
- 项目路径指向存放 `SoaringUI.json` 和 `SoaringUI.lock` 的仓库根目录。工具在根目录和 `addon/<名称>` 内定位唯一 TOC。其他布局使用 `--addon-dir 仓库内相对目录`。最后仍使用宿主自己的打包流程。
- 将清单和锁文件纳入版本管理。锁文件记录版本、配置摘要和每个产物的 SHA-256。干净的源码仓库会记录 Git 提交，源码压缩包和本地改动使用 `content:` 指纹。`check` 可以检查旧版本的锁和已安装文件，版本一致时还会核对当前构建结果。
- `build` 可以补回缺失的已锁定文件。手改的运行库、冲突的许可证或同名资源会阻止覆盖。升级后不再需要的纹理留在原处供复核。发布包保留两个许可证。
- `upgrade` 默认只预览，传入 `--pin` 才同步清单版本、运行库、依赖文件与锁。回退时一起恢复原清单、锁和对应产物。未纳入仓库的运行库可从原提交重新构建。两个插件可以独立升级。

## 交互范例

网页 `/patterns` 使用模拟数据。游戏图鉴的 `/sui Layers` 与 `/sui Rows` 和网页可复制代码共用同一份 Lua 源码，每份范例都有同名的按需配置。

### 分层关闭与抽屉

参考[招募设置](examples/patterns/Layers.lua)和[组件清单](examples/patterns/Layers.json)。同一窗口创建一个栈，将它传给 Drawer、Dialog、Dropdown、Popover 或 ContextMenu。未传入栈的控件继续使用自己的关闭逻辑。

```lua
local stack = UI.createOverlayStack(window)
local settings = UI.createDrawer(window.body, { stack=stack, w=240, padding=12 })
local confirm = UI.createDialog(window.body, { stack=stack, closeOnBackdrop=true })
UI.createButton(settings.body, { x=0, y=0, w=100, h=28, label="重置",
    onClick=function() confirm:Open() end,
})
settings:Open()
```

- `stack:Top()` 返回最上层，直到退场完成。`stack:Dismiss()` 处理一次 Esc 并返回是否已接管。顶层输入框先失焦。退场中再次按键或顶层设置了 `closeOnEscape=false` 时，底层保持不动。栈为空、焦点在窗口之外或处于战斗锁定时返回 false。宿主已有 Esc 处理逻辑时传 `{keyboard=false}`，由宿主调用 `Dismiss()`。
- 自定义子浮层可调用一次 `stack:Attach(frame, {onDismiss=fn, closeOnOutside=true, anchor=button})`。回调接收浮层，负责将其关闭，省略时使用 `frame:Close()`。点击浮层和锚点之外才触发外部关闭。需要把仍可见的自定义浮层重新置顶时调用 `stack:Raise(frame)`，内置控件在退场中重开时会自动处理。`stack:Clear()` 立即隐藏全部浮层，父窗口隐藏也会清理。
- `UI.createDrawer(parent, opts)` 默认从右侧滑入，`side="left"` 改为左侧。支持 `w`、`h`、`padding`、`bg`、`border`、`closeOnOutside`（默认关）和 `closeOnEscape`。默认滑动整个抽屉宽度。`distance=18` 可在短滑时同步淡入淡出，`distance=0` 只淡入淡出。距离取值为零到抽屉宽度。把内容放入 `.body`。使用 `Open(instant)`、`Close(instant)`、`SetOpen(open, instant)` 和 `IsOpen()`。开关方法返回目标状态是否改变。支持中途反向和减少动态效果。

### 逐行浏览与行复用

参考[掉落浏览](examples/patterns/Rows.lua)和[组件清单](examples/patterns/Rows.json)。

- `UI.createScrollbar(parent, {h=140, visible=5, total=20, step=1, onChange=fn})` 使用从 0 开始的偏移。调用 `Wheel(delta)`、`GetValue()`、`SetValue(value, silent)`。默认取整，`snap=false` 可保留小数。`SetRange(visible, total, offset)` 静默修正并返回偏移。内容放得下时隐藏滚动条。
- `UI.createScrollArea` 保留 `.view`、`.child`、`.track`、`.thumb`、`SetViewportHeight`、`SetContentHeight`、`GetScroll` 和 `ScrollTo`。滚轮与拖动引起的像素偏移变化通过 `onScroll` 通知，程序滚动不触发回调。
- `UI.createRowPool(parent, {count=n, create=fn, bind=fn, reset=fn, key=fn})` 通过 `create(parent, slot)` 一次创建 n 行。`Update(items, first)` 调用 `bind(row, item, index, slot)`。首行、记录索引和行槽都从 1 开始。可选的 `key(item, index)` 提供稳定的记录标识，适用于原地更新的数据。`reset(row, oldItem, oldIndex)` 负责清理旧悬停和提示。`Clear()` 回收并隐藏所有行。
- 按下时保存 `pool:Token(row)`，点击时调用 `pool:Get(row, token)` 获取当前记录和索引。中途换过记录会返回 nil。ListView 已内置这项检查，并接受 `key` 和 `onReset`。业务层仍负责筛选和选择记录。

路书的副本目录、首领列表、部位菜单和套装菜单使用固定行。异步刷新时用稳定的记录标识，关闭菜单时取消未松开的按键，重排头像时先释放所有要移动的头像再绑定第一行。同一条记录也可能改变选中或悬停状态，`bind` 仍需刷新这些样式。

集结号保留 15 行循环复用。在 500 名玩家的模拟中，连续 100 次把满屏列表移动一行，集结号只绘制了 100 个新进入的行。将相同位置交给 RowPool 1.0.0，会调用 1,500 次 `bind`。统计的是调用次数，无法据此推算帧率。单行绘制成本高且只需增量刷新的列表适合保留循环复用。未来若增加增量模式，还需允许宿主在标识不变时主动刷新内容和选中状态。

## Next.js 网站

安装 Node.js 22.13 或更高版本和 npm。进入 `website/` 目录，执行 `npm ci` 后，使用 `npm run dev` 开发。需要验证生产环境时依次执行以下命令。

```sh
npm run build
npm test
npm start -- --hostname 127.0.0.1 --port 4173
```

浏览器打开 http://127.0.0.1:4173/ 。首页 `/` 提供总览与全部分类入口，每个控件有独立路径，例如 /components/button、/components/input。接入指南、设计规范、插件案例和交互范例分别位于 /start、/foundation、/showcase 和 /patterns。旧的 /#Button 等链接仍可打开。

Vercel 部署时导入 SoaringUI 仓库，Root Directory 选 `website`，允许构建时访问目录外的 `VERSION`、`examples/patterns/` 和 `src/tokens/theme.json`，Framework Preset 选 Next.js，构建命令为 `npm run build`，输出目录保持框架默认值。站点构建无需 Python、Lua、游戏资源目录或环境变量。不要把 dist 目录作为网站发布目录。开发期快速抽样页 `dist/Sampler.html` 可在仓库根目录通过 `python3 scripts/preview.py` 生成。下文的 Python 和 Lua 命令均在仓库根目录执行。

## 仅在 ZIP 中内嵌运行库

如果 TOC 加载 `Libs/SoaringUI/`，使用独立的 `embed.py` 流程。这种锁文件与上面的同目录接入格式不同，请勿交叉使用。

SoaringUI 独立维护 Lua、设计参数和网站。插件仓库只需保留自己的 TOC、业务代码、资源和 SoaringUI.lock。打包工具把运行库放进发布包的 Libs/SoaringUI，玩家无需额外安装依赖。多个插件各自加载一份，所以节约的是重复维护的源码，安装体积与运行时内存仍包含每个插件的库。

在 SoaringUI 根目录运行以下命令。运行库构建和打包只需 Python 3.9+，无需 Node、游戏客户端或其他插件仓库。

```sh
python3 scripts/build.py --runtime-only
python3 scripts/embed.py examples/SoaringStarter
```

把 dist/SoaringStarter.zip 解压到 Interface/AddOns 后可用 /suistart 打开示例。新插件可参考 examples/SoaringStarter。修改目录名和同名 .toc 后，同时替换示例的全局窗口名称、斜杠命令和标识符，避免插件间冲突。TOC 元数据之后以这两行开头。

```text
Libs\SoaringUI\Media.lua
Libs\SoaringUI\SoaringUI.lua
```

```sh
# 首次接入或确认升级，生成或更新插件目录中的锁文件
python3 scripts/embed.py ../MyAddon --pin
# 平时直接打包，版本或文件内容改变时停止
python3 scripts/embed.py ../MyAddon
```

将锁文件纳入插件版本管理。归档对应的运行库 ZIP 即可在其他目录独立使用打包脚本，例如 `python3 embed.py MyAddon --library SoaringUI-1.2.0.zip --output MyAddon.zip`。锁文件校验版本和文件内容，不自动下载依赖。打包只包含插件目录中的 TOC、Lua、XML、TGA、BLP、OGG、MP3、WAV、TTF、OTF 和许可证。使用单 TOC 的干净插件目录，复杂发布流程可在暂存目录解压运行库并自行配置媒体路径。

## 按需引入

把[最小配置](examples/configs/Minimal.json)保存到插件目录的 `SoaringUI.json`。版本必须与当前仓库的 `VERSION` 一致。组件名区分大小写，去掉构造函数的 `create` 前缀即可，使用 `getTooltip()` 时填写 `Tooltip`。

```json
{
  "version": "1.2.0",
  "components": ["Button", "Dialog"],
  "icons": ["refresh"]
}
```

上例会自动补齐 Surface、Text 和 Icon。构建器只读取配置，请显式列出业务代码直接使用的组件，包括动态选择的控件和复制示例中的子控件。基础工具、绘图原语、设计参数和动画引擎始终保留。

```sh
python3 scripts/build.py --config ../MyAddon/SoaringUI.json --output dist/custom/MyAddon.zip
python3 scripts/embed.py ../MyAddon --library dist/custom/MyAddon.zip --pin
```

首次确认后提交配置和 `SoaringUI.lock`。日常重复执行两条命令，去掉 `--pin`，保留 `--library`。升级或调整组件后，先检查产物差异，再重新锁定。省略 `--output` 时，按需包写入 `dist/custom/SoaringUI-1.2.0.zip`。全量库和 Gallery 的输出路径保持不变。

- `icons` 可省略。只需声明实际使用的纹理名，可选 `refresh`、`usersThree`、`gearSix`、`xRegular`、`plus`、`user`。几何图标如 `check`、`close`、`search` 无需声明。Header 自动携带设置图标和默认 Logo，Logo 与 MinimapButton 也会带入默认 Logo。
- [模块表](scripts/components.py)列出了可选组件，下划线开头的是内部模块。[RallyCall 参考配置](examples/configs/RallyCall.json)和 [LootBook 参考配置](examples/configs/LootBook.json)跟踪两个插件直接选用的组件和图标，集结号使用 OverlayStack，路书使用 Scrollbar 和 RowPool。宿主自己的 Logo 仍由插件提供。
- 完成全量运行库构建后，使用 Lua 5.1 运行 `python3 tests/integration/selective.py`，逐个检查组件以及按需打包流程。

## 手动接入

1. 准备 Python 3.9+，运行 `python3 scripts/build.py --runtime-only`，将 `dist/SoaringUI/` 内的文件复制到插件根目录，保留两个许可证。若将整个目录放在 Libs 下，在加载前用宿主 Lua 设置 `ns.SoaringMediaPath = "Libs\\SoaringUI\\"`，同时在 TOC 使用对应路径。Logo 可用 `ns.SoaringLogo` 设置完整纹理路径。
2. 在宿主 TOC 中先加载 SoaringUI.lua，再加载业务文件。UI 库不单独注册事件入口、保存变量或小地图按钮。无需玩家额外安装依赖。
3. 打开本地 Next.js 网站（或线上文档站），调好组件参数，复制代码到插件里。将示例中的 UIParent 改为实际容器。窗口名称需全局唯一，传入 name 才加入 UISpecialFrames 的 Esc 关闭列表。

```lua
local _, ns = ...
local UI = ns.SoaringUI
local win = UI.createWindow(UIParent, {
    name="DemoBrowseWindow", w=500, h=320,
})
local header = UI.createHeader(win.body, {
    title="活动列表", onClose=function() win:Close() end,
})
win:BindDrag(header)
local toolbar = UI.createBar(win.body, { y=header:GetHeight(), h=44, leftWidth=238 })
local list = UI.createListView(win.body, { x=12, y=header:GetHeight()+56, w=474, h=196 })
local items = { "黑石深渊", "通灵学院", "斯坦索姆" }
list:SetItems(items)
UI.createInput(toolbar.left, {
    icon="search", clearable=true, maxLetters=64,
    x=0, y=8, h=28, placeholder="搜索活动…",
    onChange=function(query)
        local matches = {}
        for _,name in ipairs(items) do
            if name:find(query, 1, true) then matches[#matches+1] = name end
        end
        list:SetItems(matches)
    end,
})
```

## 基础控件与迁移

- `/sui Text` 展示文字样式、字号和对齐。`/sui Icon` 展示图标，名称是 `UI.createIcon(parent, "gearSix", opts)` 的第二个参数，网站图标库可直接选取。
- 图标按钮使用 `UI.createButton(parent, {icon="refresh", iconOnly=true, w=28, h=28})`。去掉 iconOnly 并设置 label 即可显示图文按钮。
- 将旧 `createToggleChip` 换成 `createCheckbox` 的 chip 外观。将初始状态放入 value，使用 GetValue 和 SetValue。不要在回调里再次反转选中状态。
- 设置面板与空状态移至「插件案例」，使用 Surface、Switch、Text 和 addDivider 组合。原有 `createSettingsPanel` 调用需自行迁移。
- 仍在使用旧搜索框、筛选标签、状态标记或动态空状态的插件，可以把[临时兼容示例](examples/recipes/LegacyControls.lua)放入插件并在 SoaringUI.lua 之后、业务代码之前加载。它不包含在运行库中。当前集结号与路书无需加载这份兼容示例。

```lua
local _, ns = ...
local UI = ns.SoaringUI
local onlyOpen = true
local filter = UI.createCheckbox(UIParent, {
    x=16, y=16, variant="chip", label="只看未满", value=onlyOpen,
    onChange=function(value) onlyOpen=value end,
})
```

## 输入与选择

- `createSearchBox` 已并入 `createInput`。保留旧搜索框外观和输入限制时传入 `w=238, h=26, icon="search", clearable=true, maxLetters=64`。图标和清除按钮可独立使用。设置 `fontSize` 调整字号，回车触发 `onSubmit(text)`，Esc 失焦后调用 `onEscape(edit)`。
- Input 和 TextArea 都支持 `GetValue()`、`SetValue(text, silent)`、`SetFocus()` 和 `ClearFocus()`。通过 `.edit` 访问原生编辑框。TextArea 仍直接返回 EditBox，兼容原有 `GetText()` 和 `SetText()`。
- Dropdown 在 `items` 单选列表和 `buildContent(content, trigger)` 自定义内容之间二选一。后者需要指定正数 `menuHeight`，可传 `menuWidth`。回调仅执行一次，插件管理选中状态，通过 `trigger:SetValue(text)` 更新文案，用 `trigger.menu:SetOpen(false)` 收起。网站 Dropdown 页面提供多选示例。
- 只需要触发按钮时使用 `UI.createSelectTrigger(parent, opts)`。通过 `onClick` 和 `onClear` 处理点击与清空，自行管理弹层并同步 `SetOpen` 和 `SetOpenProgress`。

## 接口约定

- 使用 UI.createX(parent, options) 创建一次，后续调用实例方法。x 向右、y 向下，通常相对父级左上角。窗口以中心定位。使用游戏 UI 单位，物理像素受有效缩放影响。
- Button 用 label、variant、icon、onClick。SetLabel 修改文本，SetState 设视觉状态，SetControlEnabled 控制输入，两者独立。图标按钮使用 iconOnly。关闭单个按钮悬停淡入可设 animate=false。
- Input、TextArea、Checkbox、Switch、Slider 支持 GetValue、SetValue(value, silent)。silent=true 不回调。TextArea 返回 EditBox，multiline=true 保留换行，默认兼容集结号单条聊天文本。筛选标签使用 Checkbox 的 `variant="chip"`，点击自动切换，直接读取 onChange 返回的布尔值。
- Tabs 用 Select(index, snap)，Dropdown 和 Sidebar 用 Select(index, silent)。索引从 1 开始。单选 Dropdown 读取 GetValue，清空用 Select(nil)。基础 createSlidingSegments 需要调用方选择初始项并处理 onSelect。
- ListView 用 SetItems 和 ScrollTo，onSelect(item, index) 接收当前记录。Table 接收二维数组和 columns，同一列应为同类可比较值，Sort(index) 切换方向。表格、列表按行复用。复杂多列布局可直接使用 createScrollArea 的 child 和 SetContentHeight。
- `UI.createDialog(parent, {w=420, h=280, padding=12})` 的遮罩覆盖父级。把标题、正文和按钮放进 `dialog.body`，调用 `dialog:Open()` 显示。旧版 onConfirm 逻辑移到按钮回调中，仅在 `dialog:Close()` 返回 true 时执行。非战斗状态默认支持 Esc，可传 `closeOnEscape=false` 禁用。点击遮罩关闭需设置 `closeOnBackdrop=true`。
- `UI.createPopover(parent, {anchor=button, w=180, h=80})` 提供基础浮层。可改用 `atCursor=true` 跟随打开时的光标位置，或用 x、y 指定坐标。调用 Open、Close、IsOpen 或 SetOpen(open, instant)。宿主自行控制关闭时可传 `closeOnOutside=false` 或 `closeOnEscape=false`。
- Toast 用 Notify(text)。Tooltip 从 getTooltip() 获取，Begin、AddTitle、AddLine、Finish 后在离开时 HideFor(owner)。原 createStatusBadge 改用纹理和 Text 组合，插件案例页给出了五种配色和空文本隐藏逻辑。
- 魔兽专属项使用正整数物品 ID、英文职业常量、TANK / HEALER / DAMAGER 和铜币整数。ItemIcon 使用客户端物品缓存和原生提示，修饰键点击交给客户端。宿主负责业务动作、语言、事件权限和持久化。
- 默认图标来自 assets，几何图形在 Icon.lua 绘制。站点展示网页等效控件，职业、物品、职责及小地图图标使用示意，无法执行游戏 API。

## 动效

网页与 Lua 共用 `src/tokens/theme.json` 的时长和曲线。网页在 `website/lib/motion.js` 中生成 CSS 变量。普通控件用 `--m-tr-控件名`，浮层用 `usePresence` 处理反向和退场，连续动画用 `subscribeMotion` 并在卸载时取消订阅。在 `/foundation` 试播曲线。系统偏好减少动态效果时网页关闭过渡。

游戏端通过 src/lua/Motion.lua 统一曲线、时长、打断和结束回调。控件自有帧使用 Motion.tween 或 Motion.cycle。需要保留宿主 OnUpdate 的对象与纹理由 UI.fade、UI.appear、UI.disappear 调度。新增控件请复用现有动效模块。时长从 src/tokens/theme.json 读取，以秒为单位。

宿主可调用 `UI.setReducedMotion(true)` 关闭过渡和持续旋转。消息仍会保留设定的阅读时间。此选项仅作用于当前插件实例。运行 `lua5.1 tests/lua/motion.lua` 验证中途反向、连发消息、隐藏回调、零动效和空闲清理。

### 自定义面板过渡（1.1）

`UI.isReducedMotion()` 读取当前插件的动效偏好。`UI.transition(frame, from, to, seconds, paint, complete)` 自动遵循这个偏好。需要独占指定帧的 OnUpdate，若面板已有更新逻辑，可单独创建一个子帧驱动过渡。

```lua
local function showPanel(open)
    local start = panel:IsShown() and panel:GetAlpha() or 0
    if open then panel:Show() end
    UI.transition(panel, start, open and 1 or 0, open and UI.motion.menu or UI.motion.panel,
        function(value) panel:SetAlpha(value) end,
        function() if not open then panel:Hide() end end)
end
```

起止进度取值为 0 到 1，时长按当前方向的全程秒数传入。进度增加时按二次曲线减速，降低时加速。反向时传入上次绘制的进度，组件库按剩余距离缩短时长，并取消上一次未完成的回调。若在最后一次绘制中启动新过渡，旧回调也会取消。抵达终点时先移除更新函数，再绘制终值，最后调用一次可选的完成回调。时长为零、起止相同或已开启减少动态效果时同步完成。中途开启减少动态效果时，下一帧完成过渡。帧隐藏后更新会暂停，若希望下次从头开始，宿主应在隐藏时清除 OnUpdate 并复位状态。

### 交互动效

- `createSidebar` 的竖线和底色共用滑块。`Select(i, true)` 静默定位。
- `createToast` 的 `Notify(text)` 重置倒计时。悬停暂停，移出继续，点击或调用 `Dismiss()` 提前关闭。减少动态效果时保留阅读时间并隐藏进度条。
- `createSlider` 拖动时立即跟手，`SetValue(v)` 同步移动填充和滑块。`SetValue(v, true)` 立即定位且不触发回调。
- `createListView` 的 `Select(i, silent)` 保存选中行，传入 nil 清空。`SetItems(items, selected)` 可指定初始行。表格排序时按记录对象保持选择。
- 常规居中按钮默认整体下压 1 个 UI 单位，点击区域固定。传入 `pressFeedback=false` 关闭。自定义按下事件和左对齐按钮可传入 `pressFeedback=true` 开启，刷新图标可传入 `pulseOnClick=true` 试播旋转。实际请求由宿主使用 `SetState("busy")` 和 `SetState("default")` 控制。
- `createRoleIcon` 和 `createClassIcon` 默认返回纹理。传入 `interactive=true` 时返回按钮，原生纹理在 `.icon`。原 createLoading 改用 `UI.createIcon(parent, "refresh", {size=18, color="accent"})`，调用 `icon:SetBusy(true)` 开始旋转，`icon:SetBusy(false)` 平滑停止。需要点击时用 Button。
- `tip:Begin(owner, {animate=true})` 开启可反向的提示框动效。参见[逐项对照表](tests/parity.zh-CN.md)了解测试覆盖和客户端差异。

### 统一交互动效

以图鉴第一排按钮为基准。以下预设由 Lua 组件和网页预览共用，时长来自 `src/tokens/theme.json`。

| 交互 | 预设 | 完整时长 | 视觉反馈 |
|---|---|---|---|
| 移入、移出和焦点变化 | `control`、`row` | 各 160 ms | 背景、边框、文字和图标同步变色。主按钮使用 `bgPrimaryHover`。 |
| 按下、回位 | `pressDown`、`press` | 80 / 140 ms | 可按压的表面下移 1 个 UI 单位，普通复选框仅轻缩方框。热区固定，快速点按也立即触发回调。 |
| 开关、勾选 | `switch`、`check` | 160 ms | 滑块移动或逐段绘制勾号。已选中时悬停仍有反馈。 |
| 标签和侧栏 | `segment` | 180 ms | 选中指示器跟随选择滑动，悬停只改变当前项的颜色。 |
| 滑杆 | `slider` | 100 ms | 仅程序设值过渡。拖动滑杆、滚动条和移动窗口时直接跟手。 |

基础交互和浮层进场使用二次缓出。颜色按预乘 Alpha 插值，打断时从当前显示色继续。菜单、提示和对话框保留各自的进出时长。隐藏或复用控件时清掉未结束的反馈。开启 `UI.setReducedMotion(true)` 后直接显示终态，消息仍保留阅读时间。

自绘的 `menuItem` 和 `rowAction` 按钮可用 `colorMotion="row"` 开启渐变。独立 `createScrollbar` 默认即时变色，传入 `animate=true` 可启用渐变。组件库内置的菜单行、列表和滚动区域默认启用渐变。

构建后运行 `lua5.1 tests/lua/interactions.lua` 检查快速折返、隐藏复位和行复用。用 `lua5.1 tests/lua/motion_bench.lua [运行时路径] [轮数]` 对照相同环境下预热后的 Lua CPU 时间、临时分配和部分绘制调用次数。结果不代表游戏帧率。

## 维护和升级

- src/tokens/theme.json 维护颜色、透明度、字号、间距、尺寸、按钮状态及以秒为单位的动效。scripts/build.py 生成 Lua 单文件、组件库及图鉴 ZIP 与源码 ZIP；scripts/preview.py 生成六控件开发抽样页 dist/Sampler.html。src/lua 下各文件在同一局部作用域按顺序拼接。运行时没有 JSON 解析或网络依赖。
- 组件语义、选项和网页代码生成在 website/lib/catalog.js，参数文档在 website/lib/docs.js，预览控件在 website/components/Widgets.jsx，标尺调参与代码联动在 website/components/Playground.jsx，游戏样式与文档样式分别隔离在 website/styles/global.css 和 website/styles/doc.css。website/app 负责 Next.js 路由与元数据。插件案例只使用示例数据。
- 在仓库根目录运行 `python3 scripts/verify.py` 检查公开接口、组件行为、独立构建、嵌入、升级和源码包重建。使用 Lua 5.1，必要时设置 `LUA` 指向可执行文件。审阅运行库变更后，用 `python3 scripts/embed.py examples/SoaringStarter --pin` 更新示例锁，再构建一次。
- 运行 `python3 scripts/verify.py --hosts` 可同时验证同级 RallyCall 和 LootBook。联测先检查参考配置和原始锁，再在临时副本中升级、按锁重建，运行宿主功能测试和 RallyCall 性能测试，核对正式包、开发包及 LootBook 数据，并按两种顺序加载包内运行库。有旧版运行库时也会验证混用。测试源码只替换副本中版本断言的版本号。宿主增减组件或图标时，请同时更新参考配置。
- LootBook 需要本地 `output/` 下的 `Data.lua`、`Crafting.lua`、`Reputation.lua`、`PvP.lua`、`evidence.csv`，以及 `data/t1-sets.lua` 和安装了 `lupa.lua51` 的 Python 环境，默认使用数据目录的 `.venv/bin/python`。在 POSIX 系统上缺少独立 Lua 时，联测可复用这个虚拟机。使用独立工作树时可运行 `python3 scripts/verify.py --hosts --lootbook ../LootBook-worktree --lootbook-inputs ../LootBook`，其他路径参数见 `--help`。联测不会修改原仓库、数据文件或已安装的插件。
- `dist/` 包含运行库、图鉴、源码三份 ZIP 和 `SoaringUI-1.2.0-SHA256SUMS.txt`。从源码包解压后可独立重建。原 `scripts/vendor.py` 只保留两个宿主的只读校验入口，版本更新统一走 `scripts/soaringui.py upgrade`。
- 新增通用组件时一起维护 Lua、网页示例和 Gallery，测试快速开关、空值、滚动复用、长文本、中文与英文、战斗和隐藏态。避免在 OnUpdate 中反复创建控件。版本号由 VERSION 统一维护。
- skills/wow-addon-ui 提供 Codex 开发约定。自动化测试使用模拟客户端，不能说明游戏实测性能或渲染一致性。

## 视觉验收

用 `/sui Layers` 检查确认框、抽屉和主窗口逐层关闭，连续按键不穿透，重新打开没有残留。用 `/sui Rows` 拖到底、滚回顶部，检查当前选择仍然正确。两个业务插件一起启用时，分别检查输入焦点、战斗切换、不同 UI 缩放和减少动态效果。网页和 Lua 模拟无法验证客户端渲染、实际事件顺序或受保护操作。

解压独立的 SoaringUIGallery ZIP 至 Interface/AddOns。客户端识别并启用后输入 /sui。此开发插件不随业务插件发布。固定分辨率、字体与 UI Scale，逐项检查按钮、搜索、分段、下拉、Tooltip 和确认框的尺寸、颜色、悬停、焦点、关闭及重开。网页预览仅供参考，实际效果以游戏客户端为准。


### 单项对照

网页每个控件下方都显示对应命令。游戏中也可打开「单项对照」再逐项切换。支持英文 ID 或中文名称，例如 `/sui 按钮`。构建时 scripts/gallery.cjs 将网页复制按钮使用的 Lua 示例编译进独立 Gallery 的 Samples.lua。宿主插件不携带演示代码。游戏命令对应网页的默认参数，网页有改动时先点重置。单项容器下方是容器尺寸，对话框和菜单等浮层请按实际外框裁切。

| 命令 | 默认验收项 |
| --- | --- |
| `/sui Button` | 112 × 28，主按钮常态、悬停和离开 |
| `/sui Input` | 238 × 26，输入、清空和失焦 |
| `/sui Tabs` | 268 × 28，第三项滑块左边缘位于 178 |
| `/sui Dropdown` | 180 × 28，四项菜单 180 × 112，选择治疗后关闭 |
| `/sui Tooltip` | 悬停显示，默认最小宽 180，离开隐藏 |
| `/sui Toast` | 200 × 36，文字垂直居中，连续提示时重置停留时间 |
| `/sui Dialog` | 卡片 312 × 136，检查关闭按钮、遮罩、Esc 和重开。确认框见浮层与提示页 |

这里列出的是默认设计值。Lua 模拟测试检查尺寸和行为，网页检查使用 CSS 像素。真正的游戏物理像素取决于客户端缩放。不要将演示数据或网页测试图用作游戏验收图。

## 自定义布局

`createWindow` 提供窗口层级、屏幕边界限制和显隐动效。`win.body` 默认只留四周 1 个单位的内边距，设置 `padding=0` 可铺满窗口。调用 `win:BindDrag(win.body)` 可拖动空白区域。

升级旧窗口时，将 `title` 移到独立的 `createHeader`，用 `onClose` 调用 `win:Close()`，再用 `win:BindDrag(header)` 绑定拖动。其他控件需要自行留出标题栏高度。可参考[入门插件](examples/SoaringStarter/Main.lua)。

只需要基础容器时，用 `createSurface`。下面的示例把标题栏放在左侧导航的右边，导航占满窗口高度。插件负责定位、显隐和尺寸变化，也可以自行绑定拖动操作。

```lua
local _, ns = ...
local UI = ns.SoaringUI
local frame = UI.createSurface(UIParent, {
    w=480, h=240, bg="bgFrame", border="borderFrame",
})
frame:SetPoint("CENTER", UIParent, "CENTER", 0, 0)
local header = UI.createHeader(frame, {
    x=121, y=1, w=358, title="活动手册", subtitle="活动",
    onClose=function() frame:Hide() end,
})
local sidebar = UI.createSidebar(frame, {
    x=1, y=1, w=120, items={"活动", "收藏"}, value=1,
    onChange=function(i, label) header.subtitle:SetText(label) end,
})
sidebar:SetHeight(frame:GetHeight()-2)
```

布局包含 Surface、Window、Bar 和 Header。Tabs 和 Sidebar 在「导航」分类下。

- 用 `createBar` 代替 `createToolbar` 和 `createFooter`。Bar 和 Header 都提供 `left`、`center`、`right`，两侧宽度由 `leftWidth` 和 `rightWidth` 指定。尺寸变化后调用 `bar:Layout()`。
- 底栏可传 `bg="bgFooter", h=28, padding=12`。用 `createText` 添加文字，再调用文字的 `SetText`，完整示例见[入门插件](examples/SoaringStarter/Main.lua)。
- 原 `createSection` 改为组合 Surface、文字和子控件，见网站「插件案例」的内容分区示例。
- 原 `createDivider` 改用 `UI.addDivider(parent, "HORIZONTAL", {x=8, y=24, length=120})`。竖线传 `"VERTICAL"`。返回值为纹理，省略 `length` 时跟随父级伸缩，详见「设计规范」的基础绘制示例。

`createSurface` 传入 `padding` 后会创建 `content`，传 `0` 时内容区铺满容器。省略该参数时，直接把子控件放在容器上。改变尺寸后调用 `surface:Layout()` 更新已创建的内容区。原有 `createPanel` 调用可这样迁移，保留默认底色、边框和内边距。

```lua
local surface = UI.createSurface(frame, {
    x=130, y=48, w=312, h=68, padding=UI.layout.padding,
    bg="bgToolbar", border="borderSubtle",
})
local label = UI.createText(surface.content, {text="选择一个地下城查看队伍"})
label:SetAllPoints(surface.content)
```

游戏内可用 `/sui Surface`、`/sui Header`、`/sui Sidebar`、`/sui Bar` 分别查看示例。
