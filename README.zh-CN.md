# SoaringUI · 魔兽世界插件组件库

SoaringUI 是内嵌在魔兽世界插件中的 Lua UI 组件库，面向无限服 16001。[官网](https://wow-ui.soaring-labs.com/)仅用于查阅文档、预览控件和复制 Lua 示例，不提供 Web 组件包。

当前为 0.1.0，继承集结号的暖炭黑、古铜金、细边框和短动效。运行时代码使用 Lua 5.1，浏览器版无需联网。每个插件独立持有组件实例、动画和 Tooltip。

## Next.js 网站

安装 Node.js 22.13 或更高版本和 npm。进入 `website/` 目录，执行 `npm ci` 后，使用 `npm run dev` 开发。需要验证生产环境时依次执行以下命令。

```sh
npm run build
npm test
npm start -- --hostname 127.0.0.1 --port 4173
```

浏览器打开 http://127.0.0.1:4173/ 。每个控件有独立路径，例如 /components/button、/components/search-box。设计规范、案例和接入指南分别位于 /foundation、/showcase 和 /start。旧的 /#Button 等链接仍可打开。截图保存在浏览器当前会话中，不上传服务器。

Vercel 部署时导入 SoaringUI 仓库，Root Directory 选 `website`，允许构建时访问目录外的 `VERSION` 和 `src/tokens/theme.json`，Framework Preset 选 Next.js，构建命令为 `npm run build`，输出目录保持框架默认值。站点构建无需 Python、Lua、游戏资源目录或环境变量。不要把 dist 目录作为网站发布目录。离线版使用 `npm run offline` 单独生成，和网站共用 React 组件。下文的 Python 和 Lua 命令均在仓库根目录执行。

## 新插件推荐采用构建时内嵌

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

将锁文件纳入插件版本管理。归档对应的运行库 ZIP 即可在其他目录独立使用打包脚本，例如 `python3 embed.py MyAddon --library SoaringUI-0.1.0.zip --output MyAddon.zip`。锁文件校验版本和文件内容，不自动下载依赖。打包只包含插件目录中的 TOC、Lua、XML、TGA、BLP、OGG、MP3、WAV、TTF、OTF 和许可证。使用单 TOC 的干净插件目录，复杂发布流程可在暂存目录解压运行库并自行配置媒体路径。原有 RallyCall 和 LootBook 使用各自的旧适配流程。

## 手动接入

1. 准备 Python 3.9+，运行 `python3 scripts/build.py --runtime-only`，将 `dist/SoaringUI/` 内的文件复制到插件根目录，保留两个许可证。若将整个目录放在 Libs 下，在加载前用宿主 Lua 设置 `ns.SoaringMediaPath = "Libs\\SoaringUI\\"`，同时在 TOC 使用对应路径。Logo 可用 `ns.SoaringLogo` 设置完整纹理路径。
2. 在宿主 TOC 中先加载 SoaringUI.lua，再加载业务文件。UI 库不单独注册事件入口、保存变量或小地图按钮。无需玩家额外安装依赖。
3. 打开本地 Next.js 网站或 dist/SoaringUI.html，调好组件参数，复制代码到插件里。将示例中的 UIParent 改为实际容器。窗口名称需全局唯一，传入 name 才加入 UISpecialFrames 的 Esc 关闭列表。

```lua
local _, ns = ...
local UI = ns.SoaringUI
local win = UI.createWindow(UIParent, {
    name="DemoBrowseWindow", title="活动列表", w=500, h=320,
})
local toolbar = UI.createToolbar(win.body, { x=0, y=0, w=498, h=44 })
local list = UI.createListView(win.body, { x=12, y=56, w=474, h=196 })
local items = { "黑石深渊", "通灵学院", "斯坦索姆" }
list:SetItems(items)
UI.createSearchBox(toolbar, {
    x=10, y=8, h=28, placeholder="搜索活动…",
    onChange=function(query)
        local matches = {}
        for _,name in ipairs(items) do
            if name:find(query, 1, true) then matches[#matches+1] = name end
        end
        list:SetItems(matches)
    end,
})
```

## 接口约定

- 使用 UI.createX(parent, options) 创建一次，后续调用实例方法。x 向右、y 向下，通常相对父级左上角。窗口以中心定位。使用游戏 UI 单位，物理像素受有效缩放影响。
- Button 用 label、variant、icon、onClick。SetLabel 修改文本，SetState 设视觉状态，SetControlEnabled 控制输入，两者独立。图标按钮使用 iconOnly。关闭单个按钮悬停淡入可设 animate=false。
- Input、SearchBox、Checkbox、Switch、Slider 支持 GetValue、SetValue(value, silent)。silent=true 不回调。TextArea 返回 EditBox，multiline=true 保留换行，默认兼容集结号单条聊天文本。ToggleChip 用 GetChecked / SetChecked。
- Tabs 用 Select(index, snap)，Dropdown 和 Sidebar 用 Select(index, silent)。索引从 1 开始。Dropdown 读取 GetValue，清空用 Select(nil)。基础 createSlidingSegments 需要调用方选择初始项并处理 onSelect。
- ListView 用 SetItems 和 ScrollTo，onSelect(item, index) 接收当前记录。Table 接收二维数组和 columns，同一列应为同类可比较值，Sort(index) 切换方向。表格、列表按行复用。复杂多列布局可直接使用 createScrollArea 的 child 和 SetContentHeight。
- Dialog 用 Open / Close，onConfirm 执行确认动作。Toast 用 Notify(text)。StatusBadge 用 SetStatus(text, tone)。EmptyState 先 SetMessage 再 Show。Tooltip 从 getTooltip() 获取，Begin、AddTitle、AddLine、Finish 后在离开时 HideFor(owner)。
- 魔兽专属项使用正整数物品 ID、英文职业常量、TANK / HEALER / DAMAGER 和铜币整数。ItemIcon 使用客户端物品缓存和原生提示，修饰键点击交给客户端。宿主负责业务动作、语言、事件权限和持久化。
- 默认图标来自 assets，几何图形在 Drawing.lua 绘制。站点展示网页等效控件，职业、物品、职责及小地图图标使用示意，无法执行游戏 API。

## 动效

网页与 Lua 共用 `src/tokens/theme.json` 的时长和曲线。网页在 `website/lib/motion.js` 中生成 CSS 变量。普通控件用 `--m-tr-控件名`，浮层用 `usePresence` 处理反向和退场，连续动画用 `subscribeMotion` 并在卸载时取消订阅。在 `/foundation` 试播曲线。系统偏好减少动态效果时网页关闭过渡。

游戏端通过 src/lua/Motion.lua 统一曲线、时长、打断和结束回调。控件自有帧使用 Motion.tween 或 Motion.cycle。需要保留宿主 OnUpdate 的对象与纹理由 UI.fade、UI.appear、UI.disappear 调度。新增控件请复用现有动效模块。时长从 src/tokens/theme.json 读取，以秒为单位。

宿主可调用 `UI.setReducedMotion(true)` 关闭过渡和持续旋转。消息仍会保留设定的阅读时间。此选项仅作用于当前插件实例。运行 `lua5.1 tests/lua/motion.lua` 验证中途反向、连发消息、隐藏回调、零动效和空闲清理。

### 交互动效

- `createSidebar` 的竖线和底色共用滑块。`Select(i, true)` 静默定位。
- `createToast` 的 `Notify(text)` 重置倒计时。悬停暂停，移出继续，点击或调用 `Dismiss()` 提前关闭。减少动态效果时保留阅读时间并隐藏进度条。
- `createSlider` 拖动时立即跟手，`SetValue(v)` 同步移动填充和滑块。`SetValue(v, true)` 立即定位且不触发回调。
- `createListView` 的 `Select(i, silent)` 保存选中行，传入 nil 清空。`SetItems(items, selected)` 可指定初始行。表格排序时按记录对象保持选择。
- 常规居中按钮默认整体下压 1 个 UI 单位，点击区域固定。传入 `pressFeedback=false` 关闭。自定义按下事件和左对齐按钮可传入 `pressFeedback=true` 开启，刷新图标可传入 `pulseOnClick=true` 试播旋转。实际请求由宿主使用 `SetState("busy")` 和 `SetState("default")` 控制。
- `createRoleIcon` 和 `createClassIcon` 默认返回纹理。传入 `interactive=true` 时返回按钮，原生纹理在 `.icon`。给 `createLoading` 传入同一选项可点击暂停，也可以用 `SetBusy(active, instant)` 控制。
- `tip:Begin(owner, {animate=true})` 开启可反向的提示框动效。参见[逐项对照表](tests/parity.zh-CN.md)了解测试覆盖和客户端差异。

## 维护和升级

- src/tokens/theme.json 维护颜色、透明度、字号、间距、尺寸、按钮状态及以秒为单位的动效。scripts/build.py 生成 Lua 单文件、组件库及图鉴 ZIP、源码 ZIP 与离线页面。src/lua 下各文件在同一局部作用域按顺序拼接。运行时没有 JSON 解析或网络依赖。
- 组件语义、选项和网页代码生成在 website/lib/catalog.js，预览控件在 website/components/Widgets.jsx，调参和截图对照在 website/components/Playground.jsx，样式在 website/styles/global.css。website/app 负责 Next.js 路由与元数据。插件案例只使用示例数据。
- 先在 SoaringUI 根目录执行 README.md 中的测试。集成脚本要求同级存在 RallyCall 和 LootBook，后者 .venv 已安装 lupa。它仅在临时目录执行社区版测试，不读取私人研究数据。
- 集结号与路书在各自 DesignSystem.lua 固定构建产物，保留原 TOC、资源与 ns.DS。执行 `python3 scripts/vendor.py RallyCall` 或 `python3 scripts/vendor.py LootBook` 核对版本和 SHA。差异经审阅后再追加 `--replace-sha256 当前文件的SHA256`。脚本在 .backups 下保留旧文件，再原子替换。切勿把尚未合入源码的宿主修改直接覆盖。两个项目可独立升级。
- 新增通用组件时一起维护 Lua、网页示例和 Gallery，测试快速开关、空值、滚动复用、长文本、中文与英文、战斗和隐藏态。避免在 OnUpdate 中反复创建控件。版本号由 VERSION 统一维护。
- skills/wow-addon-ui 提供 Codex 开发约定。自动化测试使用模拟客户端，不能说明游戏实测性能或渲染一致性。

## 视觉验收

解压独立的 SoaringUIGallery ZIP 至 Interface/AddOns。客户端识别并启用后输入 /sui。此开发插件不随业务插件发布。固定分辨率、字体与 UI Scale，逐项检查按钮、搜索、分段、下拉、Tooltip 和确认框的尺寸、颜色、悬停、焦点、关闭及重开。截图裁切到相同控件范围，通过网页右上角导入，选择并排或叠加对照。叠加模式默认保持截图原始像素尺寸，可调整透明度、缩放、水平和垂直偏移。如果需要调整缩放，请记录倍率，不能将缩放后的视觉接近当作原始像素一致。每个组件独立保存当前页面会话中的截图，刷新清除，不上传。网页不是游戏渲染引擎，未校准的截图不能作为像素等同的证据。


### 单项对照

网页每个控件下方都显示对应命令。游戏中也可打开「单项对照」再逐项切换。支持英文 ID 或中文名称，例如 `/sui 按钮`。构建时 scripts/gallery.cjs 将网页复制按钮使用的 Lua 示例编译进独立 Gallery 的 Samples.lua。宿主插件不携带演示代码。游戏命令对应网页的默认参数，网页有改动时先点重置。单项容器下方是容器尺寸，对话框和菜单等浮层请按实际外框裁切。

| 命令 | 默认验收项 |
| --- | --- |
| `/sui Button` | 112 × 28，主按钮常态、悬停和离开 |
| `/sui SearchBox` | 238 × 26，输入、清空和失焦 |
| `/sui Tabs` | 268 × 28，第三项滑块左边缘位于 178 |
| `/sui Dropdown` | 180 × 28，四项菜单 180 × 112，选择治疗后关闭 |
| `/sui Tooltip` | 悬停显示，默认最小宽 180，离开隐藏 |
| `/sui Toast` | 200 × 36，文字垂直居中，连续提示时重置停留时间 |
| `/sui Dialog` | 卡片 312 × 136，取消、重开、确认 |

这里列出的是默认设计值。Lua 模拟测试检查尺寸和行为，网页检查使用 CSS 像素。真正的游戏物理像素取决于客户端缩放。不要将演示数据或网页测试图用作游戏验收图。

## 组合窗口与独立布局组件

小型提示、浮条或自定义窗口可以直接使用 `createHeader`、`createToolbar`、`createFooter`、`createPanel`、`createSection` 和 `createDivider`。原有 `createWindow` 继续提供标题栏和 `body`。需要自动分配空间时使用 `createAppWindow`，未声明的区域不占位。网页的「仅窗口骨架」可以直接复制当前配置。

```lua
local _, ns = ...
local UI = ns.SoaringUI
local app = UI.createAppWindow(UIParent, {
    name="MyBrowseFrame", w=760, h=430,
    order={"header","footer","sidebar","toolbar","detail"},
    header={logo=true, title="活动手册", leftWidth=144, rightWidth=96},
    sidebar={width=120, items={"活动","收藏"}},
    toolbar={leftWidth=200},
    footer={rightText="v1.0"},
    docks={detail={edge="right", width=160}},
})
UI.createSearchBox(app.toolbar.left, {x=0,y=7,w=192,h=26,placeholder="搜索…"})
UI.createText(app.regions.detail, {x=8,y=8,w=144,h=24,text="队伍详情"})
app.footer:SetLeftText("共 8 项")
app.sidebar:SetOnChange(function(i, label)
    app.footer:SetLeftText(label)
end)
local view = CreateFrame("Frame", nil, app.content)
view:SetAllPoints(app.content)
-- 按需调用 app:SetRegionShown("detail", false)
```

- `order` 按顺序从剩余空间的边缘划出区域。将 toolbar 放到 sidebar 前就能得到通栏工具栏。自定义区域必须写入 order，并指定 edge 和尺寸。左右用 width，上下用 height。业务内容放入 `app.content`。
- 标题栏、工具栏和页脚均暴露 `left`、`center`、`right`。通过 leftWidth、rightWidth 为控件预留宽度，中间区域占用余量。标题栏支持 logo 纹理、subtitle、onSettings、onClose 和 close=false。无标题栏时由宿主提供拖动和关闭入口。
- 隐藏和恢复已创建的区域使用 `SetRegionShown`。窗口尺寸变化后重新分配空间，宿主固定尺寸的子控件需用锚点或 `onLayout(app,w,h)` 适配。为侧栏每项预留 30 高度，避免在过小窗口中堆放过多控件。
- `createPanel`、`createSection` 的内容放在 `content`。独立分隔线用 `createDivider`，垂直线指定 `vertical=true`。贴在已有容器上的分隔线仍可用 `addDivider`。
- 浏览器在 `/components/app-window` 调整布局。游戏内用 `/sui AppWindow`、`/sui StandardWindow`、`/sui SidebarWindow`、`/sui DataWindow`、`/sui SettingsWindow` 查看默认示例。网页里的参数编辑器不会远程修改游戏。
