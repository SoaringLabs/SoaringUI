const { isLayout, layoutOptions, dockStyles } = require('./layout')
const { iconMap, lua, example } = require('./catalog')

// Every parameter, default, callback, and instance method below is verified
// against src/lua/*.lua. "defaultText" documents the real Lua behavior when
// the option is omitted — kept strictly separate from each component's example
// values in catalog.js.

const ICON_CHOICES = ['', ...Object.keys(iconMap)]
const BUTTON_VARIANTS = ['primary', 'secondary', 'ghost', 'danger']
const BUTTON_STATES = ['default', 'hover', 'busy', 'disabled']
const VARIANT_NOTES = {
  primary: '突出当前窗口中最重要的主操作。',
  secondary: '用于辅助动作，例如刷新列表或打开设置。',
  ghost: '弱化不需要强调的轻量操作，例如取消或工具栏图标。',
  danger: '用于移除、清空等有风险的破坏性操作。',
}
const ROLE_CHOICES = ['TANK', 'HEALER', 'DAMAGER']
const CLASS_CHOICES = [
  'MAGE',
  'WARRIOR',
  'PALADIN',
  'HUNTER',
  'ROGUE',
  'PRIEST',
  'SHAMAN',
  'WARLOCK',
  'DRUID',
]
const QUALITY_CHOICES = [0, 1, 2, 3, 4, 5, 6]
const LOADING_COLORS = ['accent', 'accentBright', 'textPrimary', 'textMuted', 'success']

const p = (key, type, defaultText, label, desc, extra = {}) => ({
  key,
  kind: '参数',
  type,
  defaultText,
  label,
  desc,
  ...extra,
})
const cb = (key, type, defaultText, label, desc, extra = {}) => ({
  key,
  kind: '回调',
  type,
  defaultText,
  label,
  desc,
  ...extra,
})
const fn = (key, type, label, usage, desc, extra = {}) => ({
  key,
  kind: '方法',
  type,
  defaultText: '—',
  label,
  usage,
  desc,
  ...extra,
})

const APP_WINDOW_PARAMS = [
  p('w', 'number', '600', '窗口宽度', '游戏 UI 单位（也接受 width）。内部可用宽为 w - 2，需大于侧栏宽度。', {
    defaultValue: 600,
    min: 320,
    max: 620,
    dimension: 'w',
  }),
  p('h', 'number', '420', '窗口高度', '游戏 UI 单位（也接受 height）。内部可用高为 h - 2，需大于顶部与底部停靠区总和。', {
    defaultValue: 420,
    min: 160,
    max: 420,
    dimension: 'h',
  }),
  p('order', 'table', '{"header","footer","toolbar","sidebar"}', '停靠分配顺序', '按顺序从剩余空间边缘切分区域。把 toolbar 放在 sidebar 之前会生成通栏工具栏。'),
  p('header', 'table | boolean', 'nil', '标题栏区域', '可传 { title, logo, subtitle, leftWidth, rightWidth, onSettings, onClose, close }，默认高度 36。', {
    toggleKey: 'header',
  }),
  p('toolbar', 'table | boolean', 'nil', '工具栏区域', '可传 { leftWidth, rightWidth, height } 或 true，默认高度 40，内置 left / center / right 三个子槽。', {
    toggleKey: 'toolbar',
  }),
  p('sidebar', 'table | boolean', 'nil', '侧边导航区域', '可传 { edge = "left"|"right", width, items, onChange }，默认宽度 104。', {
    toggleKey: 'sidebar',
  }),
  p('footer', 'table | boolean', 'nil', '底部状态栏', '可传 { leftText, rightText, height } 或 true，默认高度 28。', {
    toggleKey: 'footer',
  }),
  p('docks', 'table', 'nil', '自定义停靠区', '例如 { detail = { edge = "right", width = 160 } }，键名必须写入 order 且指定正数尺寸。'),
  p('name', 'string', 'nil', '全局帧名称', '传入全局唯一名称后会加入 UISpecialFrames，允许在非战斗态按 Esc 关闭。'),
  p('movable', 'boolean', 'true', '允许拖动', '有标题栏时默认可拖拽移动窗口，传 false 固定位置。', { defaultValue: true }),
  cb('onLayout', 'function', 'nil', '重排回调', '每次 Layout() 完成后触发 onLayout(app, contentW, contentH)，便于宿主适配内容区尺寸。'),
  fn('Layout', '()', '重新分配区域', 'control:Layout()', '窗口尺寸变化时自动调用，也可在修改布局后手动触发。'),
  fn('SetRegionShown', '(key, visible)', '显隐指定区域', 'control:SetRegionShown("sidebar", false)', '动态切换已声明停靠区域的显隐并重新计算 control.content。'),
  fn('Close', '()', '关闭窗口', 'control:Close()', '播放面板退场动效后隐藏窗口。'),
]

const COMPONENT_DOCS = {
  Button: {
    signature: 'UI.createButton(parent, opts)',
    apiName: 'UI.createButton',
    defaultKey: 'variant',
    art: 'button',
    showVariants: true,
    note: 'state = "disabled" 仅改变按钮的视觉外观；若要实际阻止鼠标点击，还需调用 control:SetControlEnabled(false)。',
    editors: [
      { key: 'label', label: '文字', type: 'text', maxLength: 20 },
      { key: 'variant', label: '样式', type: 'select', options: BUTTON_VARIANTS },
      { key: 'w', label: '宽', type: 'number', min: 40, max: 200 },
      { key: 'h', label: '高', type: 'number', min: 20, max: 60 },
      { key: 'state', label: '状态', type: 'select', options: BUTTON_STATES },
    ],
    items: [
      p('label', 'string', '""', '按钮文字', '文字较长时请同时增大 w；按钮宽度不会随文字长度自动扩展。', {
        defaultValue: '',
      }),
      p('variant', 'string', 'secondary', '按钮样式', '主操作用 primary，辅助动作使用 secondary，弱化操作用 ghost，破坏性操作用 danger。', {
        defaultValue: 'secondary',
        choices: BUTTON_VARIANTS,
        choiceCaptions: { primary: '主要操作', secondary: '次要操作', ghost: '轻量操作', danger: '危险操作' },
        choiceNotes: VARIANT_NOTES,
      }),
      p('w', 'number', '60', '按钮宽度', '尺寸以游戏 UI 单位计。Lua 省略该项时固定为 60，不随文字自动拉宽。', {
        defaultValue: 60,
        min: 40,
        max: 200,
        dimension: 'w',
      }),
      p('h', 'number', '24', '按钮高度', '省略时使用主题中的 UI.size.controlSm（24）。', {
        defaultValue: 24,
        min: 20,
        max: 60,
        dimension: 'h',
      }),
      p('state', 'string', 'default', '视觉状态', 'state = "disabled" 只改变外观颜色；若要实际阻止鼠标点击，还需调用 control:SetControlEnabled(false)。busy 样式仅 primary 定义，其余样式回退为 default。', {
        defaultValue: 'default',
        omitWhenDefault: true,
        choices: BUTTON_STATES,
        choiceCaptions: { default: '常态', hover: '悬停', busy: '忙碌', disabled: '禁用' },
      }),
      p('icon', 'string', 'nil', '图标名称', '可搭配内置图标（refresh / plus / user / usersThree / gearSix / xRegular）；只展示图标时同时设置 iconOnly = true。', {
        defaultValue: '',
        omitWhenDefault: true,
        choices: ICON_CHOICES,
        choiceLabels: { '': '无' },
      }),
      p('pressFeedback', 'boolean', '自动', '按压反馈', '标准样式居中对齐且未传 onMouseDown 时默认启用，按下时视觉面下移 1 UI 单位且热区不动；传 false 可关闭。', {
        defaultValue: true,
        boolToggle: true,
      }),
      p('animate', 'boolean', 'true', '过渡动效', '控制悬停渐变与按压位移，传 false 立即切换状态。', {
        defaultValue: true,
        omitWhenDefault: true,
        boolToggle: true,
      }),
      cb('onClick', 'function', 'nil', '点击事件', '点击时调用 onClick(self, ...)，self 指向当前按钮实例。禁用点击后不会触发。'),
      cb('onEnter', 'function', 'nil', '悬停移入', '鼠标进入按钮区域时调用 onEnter(self)，常用于挂载 Tooltip。'),
      cb('onLeave', 'function', 'nil', '悬停移出', '鼠标离开按钮区域时调用 onLeave(self)。'),
      fn('SetLabel', '(text)', '修改文字', 'control:SetLabel("重新组队")', '更新按钮文字；包含图标时会自动重新计算图文居中位置。'),
      fn('SetVariant', '(variant)', '切换样式', 'control:SetVariant("secondary")', '运行时切换按钮配色矩阵（primary / secondary / ghost / danger）。'),
      fn('SetState', '(state, instant)', '切换视觉状态', 'control:SetState("busy")', '更新视觉状态；携带 refresh 图标时设为 "busy" 会自动旋转。传 instant = true 跳过过渡。'),
      fn('SetControlEnabled', '(enabled)', '允许或禁用点击', 'control:SetControlEnabled(false)', '控制按钮实际可点击状态（调用原生 SetEnabled），与视觉 state 相互独立。'),
      fn('SetButtonWidth', '(width, rightPad)', '调整宽度', 'control:SetButtonWidth(140)', '改变按钮宽度并重新排版图标与文字。'),
    ],
  },

  IconButton: {
    signature: 'UI.createButton(parent, { iconOnly = true, ... })',
    apiName: 'UI.createButton',
    defaultKey: 'icon',
    art: 'button',
    showVariants: true,
    note: 'state = "disabled" 仅改变视觉外观，禁用点击需配合 control:SetControlEnabled(false)。真实异步刷新请用 SetState("busy") 与 SetState("default") 控制。',
    editors: [
      { key: 'icon', label: '图标', type: 'select', options: Object.keys(iconMap) },
      { key: 'variant', label: '样式', type: 'select', options: BUTTON_VARIANTS },
      { key: 'w', label: '宽', type: 'number', min: 20, max: 64 },
      { key: 'h', label: '高', type: 'number', min: 20, max: 64 },
      { key: 'state', label: '状态', type: 'select', options: BUTTON_STATES },
    ],
    items: [
      p('icon', 'string', 'nil', '图标名称', '指定要显示的图标，如 refresh、plus、gearSix、xRegular、user、usersThree。', {
        choices: Object.keys(iconMap),
      }),
      p('iconOnly', 'boolean', 'false', '仅图标模式', '隐藏 caption 文字并将图标居中，是图标按钮的核心开关。', {
        defaultValue: false,
      }),
      p('variant', 'string', 'secondary', '按钮样式', '工具栏按钮常用 secondary 或 ghost；移除操作使用 danger。', {
        defaultValue: 'secondary',
        choices: BUTTON_VARIANTS,
        choiceCaptions: { primary: '主要', secondary: '次要', ghost: '轻量', danger: '危险' },
        choiceNotes: VARIANT_NOTES,
      }),
      p('w', 'number', '60', '按钮宽度', 'Lua 省略时默认 60；图标按钮通常设为 26 或 28。', {
        defaultValue: 60,
        min: 20,
        max: 64,
        dimension: 'w',
      }),
      p('h', 'number', '24', '按钮高度', '省略时使用 UI.size.controlSm（24），推荐与宽度保持正方形。', {
        defaultValue: 24,
        min: 20,
        max: 64,
        dimension: 'h',
      }),
      p('iconSize', 'number', '12', '图标边长', '内部图标渲染边长，默认 12 UI 单位。'),
      p('state', 'string', 'default', '视觉状态', 'state = "disabled" 仅改变外观，实际禁点需调用 SetControlEnabled(false)。', {
        defaultValue: 'default',
        omitWhenDefault: true,
        choices: BUTTON_STATES,
        choiceCaptions: { default: '常态', hover: '悬停', busy: '忙碌', disabled: '禁用' },
      }),
      p('pulseOnClick', 'boolean', 'false', '点击旋转', '当 icon = "refresh" 且 animate ~= false 时，点击试播 420 ms 旋转；真实异步请求请用 SetState("busy")。', {
        defaultValue: false,
        boolToggle: true,
      }),
      p('pressFeedback', 'boolean', '自动', '按压反馈', '按下时图标与背景一起下移 1 UI 单位，点击热区不变。', {
        defaultValue: true,
        boolToggle: true,
      }),
      p('animate', 'boolean', 'true', '过渡动效', '传 false 关闭颜色淡入、点击旋转与按压下移。', {
        defaultValue: true,
        omitWhenDefault: true,
        boolToggle: true,
      }),
      cb('onClick', 'function', 'nil', '点击事件', '点击图标按钮时触发 onClick(self, ...)。'),
      fn('SetState', '(state, instant)', '切换视觉状态', 'control:SetState("busy")', '刷新请求开始时设为 "busy" 持续旋转，结束后恢复 "default" 平滑停转。'),
      fn('SetControlEnabled', '(enabled)', '允许或禁用点击', 'control:SetControlEnabled(false)', '真正禁用按钮交互，与视觉状态独立。'),
      fn('SetIconShown', '(shown)', '显示或隐藏图标', 'control:SetIconShown(false)', '控制内部图标显隐并重新布局。'),
    ],
  },

  Tabs: {
    signature: 'UI.createTabs(parent, opts)',
    apiName: 'UI.createTabs',
    defaultKey: 'width',
    art: 'button',
    editors: [
      { key: 'width', label: '单项宽', type: 'number', min: 52, max: 136 },
      { key: 'h', label: '高', type: 'number', min: 22, max: 48 },
      { key: 'value', label: '初始项', type: 'number', min: 1, max: 3 },
    ],
    items: [
      p('items', 'table', '必填', '选项数组', '按顺序排列的字符串列表，每项生成一个分段按钮。'),
      p('width', 'number', '88', '单项宽度', '每个分段的宽度；控件总宽度为 #items * width + 4（左右各留 2 边框内缩）。', {
        defaultValue: 88,
        min: 52,
        max: 136,
        dimension: 'w',
      }),
      p('h', 'number', '28', '整体高度', '滑块高度为 h - 4，上下各内缩 2 UI 单位。', {
        defaultValue: 28,
        min: 22,
        max: 48,
        dimension: 'h',
      }),
      p('value', 'number', '1', '初始选中项', '从 1 开始的索引；第 1 项默认使用中性底色（segmentIdle），其余项使用铜金底色（segmentGold）。', {
        defaultValue: 1,
        min: 1,
        max: 3,
      }),
      p('animate', 'boolean', 'true', '滑动与按压动效', '设为 false 时滑块与文字切换不带过渡，且关闭按压下移。', {
        defaultValue: true,
        omitWhenDefault: true,
        boolToggle: true,
      }),
      cb('onChange', 'function', 'nil', '切换回调', '用户点击选项时触发 onChange(index, label)，索引从 1 开始。'),
      fn('Select', '(index, snap)', '代码切换选项', 'control:Select(2, true)', '以代码切换选中项；snap = true 立即定位滑块。注意 Select 不会触发 onChange。'),
      fn('SetControlEnabled', '(enabled)', '启用或禁用全部', 'control:SetControlEnabled(false)', '批量启用或禁用所有分段按钮。'),
    ],
  },

  ToggleChip: {
    signature: 'UI.createToggleChip(parent, opts)',
    apiName: 'UI.createToggleChip',
    defaultKey: 'label',
    art: 'button',
    note: 'ToggleChip 不会在点击时自动翻转勾选状态，需在 onClick 中调用 control:SetChecked(not control:GetChecked())，便于由宿主统一过滤状态。',
    editors: [
      { key: 'label', label: '文字', type: 'text', maxLength: 18 },
      { key: 'w', label: '宽', type: 'number', min: 80, max: 220 },
      { key: 'h', label: '高', type: 'number', min: 22, max: 48 },
    ],
    items: [
      p('label', 'string', '""', '标签文字', '左留 10 UI 单位，右侧保留 12×12 勾选框，文本宽为 w - 38。', {
        defaultValue: '',
      }),
      p('w', 'number', '112', '标签宽度', '建议按最长文字预留足够宽度。', {
        defaultValue: 112,
        min: 80,
        max: 220,
        dimension: 'w',
      }),
      p('h', 'number', '28', '标签高度', '省略时使用 UI.size.controlMd（28）。', {
        defaultValue: 28,
        min: 22,
        max: 48,
        dimension: 'h',
      }),
      p('animate', 'boolean', 'true', '勾选与按压动效', '勾选时分两段绘制矢量对勾并伴随按压下移，传 false 关闭。', {
        defaultValue: true,
        omitWhenDefault: true,
        boolToggle: true,
      }),
      cb('onClick', 'function', 'nil', '点击事件', '点击筛选标签时触发 onClick()；状态变更由宿主显式调用 SetChecked 控制。'),
      fn('GetChecked', '()', '读取勾选状态', 'local active = control:GetChecked()', '返回当前布尔值（初始为 false）。'),
      fn('SetChecked', '(checked, snap)', '设置勾选状态', 'control:SetChecked(true)', '更新勾选态并触发对勾绘制动画；snap = true 跳过过渡。'),
    ],
  },

  Checkbox: {
    signature: 'UI.createCheckbox(parent, opts)',
    apiName: 'UI.createCheckbox',
    defaultKey: 'value',
    art: 'button',
    editors: [
      { key: 'label', label: '文字', type: 'text', maxLength: 20 },
      { key: 'value', label: '初始勾选', type: 'boolean' },
      { key: 'w', label: '宽', type: 'number', min: 80, max: 260 },
      { key: 'h', label: '高', type: 'number', min: 20, max: 48 },
    ],
    items: [
      p('label', 'string', '""', '选项文字', '位于 14×14 勾选框右侧 8 UI 单位处。', { defaultValue: '' }),
      p('value', 'boolean', 'false', '初始勾选', '初始化以静默方式应用，不会触发 onChange。', {
        defaultValue: false,
        boolToggle: true,
      }),
      p('w', 'number', '150', '热区宽度', '包含方框与右侧文字的整体点击宽度。', {
        defaultValue: 150,
        min: 80,
        max: 260,
        dimension: 'w',
      }),
      p('h', 'number', '28', '控件高度', '省略时使用 UI.size.controlMd（28），方框垂直居中。', {
        defaultValue: 28,
        min: 20,
        max: 48,
        dimension: 'h',
      }),
      p('animate', 'boolean', 'true', '勾选动效', '按下时仅 14×14 方框缩至 94%，勾选时逐段绘制对勾；传 false 关闭。', {
        defaultValue: true,
        omitWhenDefault: true,
        boolToggle: true,
      }),
      cb('onChange', 'function', 'nil', '变更回调', '点击切换或非静默 SetValue 时触发 onChange(checked)。'),
      fn('GetValue', '()', '读取值', 'local checked = control:GetValue()', '返回当前勾选布尔值。'),
      fn('SetValue', '(value, silent)', '写入值', 'control:SetValue(false, true)', '更新勾选状态；silent = true 立即定位且不触发 onChange。'),
    ],
  },

  Switch: {
    signature: 'UI.createSwitch(parent, opts)',
    apiName: 'UI.createSwitch',
    defaultKey: 'value',
    art: 'button',
    editors: [
      { key: 'label', label: '文字', type: 'text', maxLength: 20 },
      { key: 'value', label: '初始开启', type: 'boolean' },
      { key: 'w', label: '宽', type: 'number', min: 90, max: 260 },
      { key: 'h', label: '高', type: 'number', min: 20, max: 48 },
    ],
    items: [
      p('label', 'string', '""', '开关文字', '位于 30×14 轨道右侧 8 UI 单位处。', { defaultValue: '' }),
      p('value', 'boolean', 'false', '初始状态', '初始化静默应用，不触发 onChange。', {
        defaultValue: false,
        boolToggle: true,
      }),
      p('w', 'number', '150', '热区宽度', '包含轨道与标签的整行点击宽度。', {
        defaultValue: 150,
        min: 90,
        max: 260,
        dimension: 'w',
      }),
      p('h', 'number', '28', '控件高度', '省略时使用 UI.size.controlMd（28）。', {
        defaultValue: 28,
        min: 20,
        max: 48,
        dimension: 'h',
      }),
      p('animate', 'boolean', 'true', '滑块过渡', '10×10 滑块在 30×14 轨道内横移 16 单位并变色，传 false 关闭。', {
        defaultValue: true,
        omitWhenDefault: true,
        boolToggle: true,
      }),
      cb('onChange', 'function', 'nil', '变更回调', '开关切换后调用 onChange(enabled)。'),
      fn('GetValue', '()', '读取状态', 'local enabled = control:GetValue()', '返回当前布尔值。'),
      fn('SetValue', '(value, silent)', '写入状态', 'control:SetValue(true, true)', '以代码切换开关；silent = true 不触发 onChange 且跳过滑块动画。'),
    ],
  },

  Slider: {
    signature: 'UI.createSlider(parent, opts)',
    apiName: 'UI.createSlider',
    defaultKey: 'value',
    art: 'button',
    editors: [
      { key: 'value', label: '初始值', type: 'number', min: 0, max: 100 },
      { key: 'w', label: '宽', type: 'number', min: 120, max: 320 },
      { key: 'h', label: '高', type: 'number', min: 20, max: 40 },
    ],
    items: [
      p('min', 'number', '0', '最小值', '滑块下限，必须严格小于 max（否则 Lua 断言失败）。', { defaultValue: 0 }),
      p('max', 'number', '100', '最大值', '滑块上限，必须严格大于 min。', { defaultValue: 100 }),
      p('step', 'number', '1', '步进值', '必须大于 0；原生拖动与 SetValue 都会按步长取整。', { defaultValue: 1 }),
      p('value', 'number', 'min (0)', '初始值', '省略时取 min；按 step 对齐后静默写入。', {
        defaultValue: 0,
        min: 0,
        max: 100,
      }),
      p('w', 'number', '200', '整体宽度', '右侧固定预留 40 UI 单位显示数值，实际轨道宽度为 w - 44。', {
        defaultValue: 200,
        min: 120,
        max: 320,
        dimension: 'w',
      }),
      p('h', 'number', '24', '整体高度', '8×14 滑块与 4px 轨道在高度内垂直居中。', {
        defaultValue: 24,
        min: 20,
        max: 40,
        dimension: 'h',
      }),
      p('animate', 'boolean', 'true', '程序设值过渡', '拖动时始终跟手；通过 SetValue 改值时滑块与填充同步过渡。', {
        defaultValue: true,
        omitWhenDefault: true,
        boolToggle: true,
      }),
      cb('onChange', 'function', 'nil', '数值变更', '拖动或非静默 SetValue 改变数值后触发 onChange(value)。'),
      fn('GetValue', '()', '读取数值', 'local v = control:GetValue()', '返回当前对齐步长后的数值。'),
      fn('SetValue', '(value, silent)', '写入数值', 'control:SetValue(50, true)', '自动裁剪到 [min, max] 并按步长对齐；silent = true 立即定位且不回调。'),
    ],
  },

  SearchBox: {
    signature: 'UI.createSearchBox(parent, opts)',
    apiName: 'UI.createSearchBox',
    defaultKey: 'placeholder',
    art: 'search',
    liveFilterDemo: true,
    editors: [
      { key: 'placeholder', label: '占位文字', type: 'text', maxLength: 24 },
      { key: 'w', label: '宽', type: 'number', min: 140, max: 360 },
      { key: 'h', label: '高', type: 'number', min: 22, max: 40 },
    ],
    items: [
      p('placeholder', 'string', '""', '占位提示', '文本为空时显示在 x = 26 处，输入任意字符自动隐藏。', {
        defaultValue: '',
      }),
      p('w', 'number', '238', '搜索框宽度', '左侧固定留 26 放搜索图标，右侧留 24 放清除按钮，输入区域宽为 w - 50。', {
        defaultValue: 238,
        min: 140,
        max: 360,
        dimension: 'w',
      }),
      p('h', 'number', '26', '搜索框高度', '紧凑工具栏搜索框默认高 26 UI 单位。', {
        defaultValue: 26,
        min: 22,
        max: 40,
        dimension: 'h',
      }),
      p('maxLetters', 'number', '64', '最大字符数', '传给原生 EditBox:SetMaxLetters，限制输入长度。'),
      p('fontSize', 'number', '12', '文字字号', '省略时使用 UI.type.control.size（12）。'),
      p('animate', 'boolean', 'true', '焦点与清空动效', '控制聚焦边框渐变与清除按钮淡入淡出，淡出开始即停止接收点击。', {
        defaultValue: true,
        omitWhenDefault: true,
        boolToggle: true,
      }),
      cb('onChange', 'function', 'nil', '输入回调', '内容变动时触发 onChange(text)；点击清除按钮也会触发 onChange("")。'),
      cb('onEscape', 'function', 'nil', '按 Esc 回调', '按下 Esc 自动取消焦点并保留已输入内容，随后调用 onEscape(edit)。'),
      fn('GetValue', '()', '读取关键词', 'local q = control:GetValue()', '返回当前搜索文本（无内容时返回 ""）。'),
      fn('SetValue', '(text, silent)', '写入关键词', 'control:SetValue("", true)', '更新内容并同步清除按钮；silent = true 不触发 onChange。'),
      fn('ClearFocus', '()', '取消输入焦点', 'control:ClearFocus()', '主动失焦并恢复默认边框色。'),
    ],
  },

  Input: {
    signature: 'UI.createInput(parent, opts)',
    apiName: 'UI.createInput',
    defaultKey: 'placeholder',
    art: 'search',
    editors: [
      { key: 'placeholder', label: '占位文字', type: 'text', maxLength: 24 },
      { key: 'w', label: '宽', type: 'number', min: 120, max: 360 },
      { key: 'h', label: '高', type: 'number', min: 22, max: 44 },
    ],
    items: [
      p('placeholder', 'string', '""', '占位提示', '输入为空时显示，支持左右各 8 UI 单位内边距。', {
        defaultValue: '',
      }),
      p('value', 'string', '""', '初始文本', '初始化时静默写入，不触发 onChange。'),
      p('w', 'number', '200', '宽度', '单行输入框外框宽度。', {
        defaultValue: 200,
        min: 120,
        max: 360,
        dimension: 'w',
      }),
      p('h', 'number', '28', '高度', '标准单行输入框高度。', {
        defaultValue: 28,
        min: 22,
        max: 44,
        dimension: 'h',
      }),
      p('maxLetters', 'number', '128', '最大字符数', '限制原生 EditBox 可输入的字符数量。'),
      p('animate', 'boolean', 'true', '边框过渡', '悬停与聚焦状态从当前边框色平滑过渡。', {
        defaultValue: true,
        omitWhenDefault: true,
        boolToggle: true,
      }),
      cb('onSubmit', 'function', 'nil', '回车提交', '按 Enter 失焦后调用 onSubmit(text)。'),
      cb('onChange', 'function', 'nil', '文本变更', '每次文本变化时触发 onChange(text)。'),
      fn('GetValue', '()', '读取文本', 'local name = control:GetValue()', '获取输入框当前文本。'),
      fn('SetValue', '(text, silent)', '写入文本', 'control:SetValue("黑石深渊", true)', '写入文本；silent = true 不触发 onChange。'),
    ],
  },

  TextArea: {
    signature: 'UI.createTextArea(parent, opts)',
    apiName: 'UI.createTextArea',
    defaultKey: 'multiline',
    art: 'search',
    note: 'createTextArea 直接返回原生 EditBox 实例（非外层容器 Frame）。multiline 省略时默认 false，会将粘贴的换行折叠为空格并在回车时失焦，以兼容单条聊天文本。',
    editors: [
      { key: 'placeholder', label: '占位文字', type: 'text', maxLength: 24 },
      { key: 'w', label: '宽', type: 'number', min: 180, max: 420 },
      { key: 'h', label: '高', type: 'number', min: 56, max: 180 },
    ],
    items: [
      p('placeholder', 'string', 'nil', '占位提示', '支持自动换行，有输入时自动隐藏。', { defaultValue: '' }),
      p('w', 'number', '必填', '容器宽度', '内部 EditBox 宽度为 w - 20（左右各留 10）。', {
        min: 180,
        max: 420,
        dimension: 'w',
      }),
      p('h', 'number', '必填', '容器高度', '内部 EditBox 高度为 h - 18（上下各留 9）。', {
        min: 56,
        max: 180,
        dimension: 'h',
      }),
      p('maxLetters', 'number', '240', '最大字符数', '按 Unicode 字符数上限限制输入。', { defaultValue: 240 }),
      p('maxBytes', 'number', '720', '最大字节数', '按 UTF-8 字节上限限制输入，适合聊天或频道发送场景。', { defaultValue: 720 }),
      p('multiline', 'boolean', 'false', '允许换行', '设为 true 保留回车与粘贴换行；省略或 false 时会将换行替换为空格。', {
        defaultValue: false,
        boolToggle: true,
      }),
      p('animate', 'boolean', 'true', '边框过渡', '复用与 Input 一致的悬停与聚焦边框反馈。', {
        defaultValue: true,
        omitWhenDefault: true,
        boolToggle: true,
      }),
      cb('onChange', 'function', 'nil', '文本变更', '规范化后的文本发生变化时触发 onChange(text)。'),
      cb('onEscape', 'function', 'ClearFocus', '按 Esc 回调', '省略时默认取消焦点，可自定义处理。'),
      fn('GetText', '()', '读取内容', 'local note = control:GetText()', '调用原生 EditBox:GetText() 读取全部文本。'),
      fn('SetText', '(text)', '写入内容', 'control:SetText("晚八点集合")', '设置文本并触发占位提示同步。'),
      fn('ClearFocus', '()', '取消焦点', 'control:ClearFocus()', '退出编辑态并恢复边框颜色。'),
    ],
  },

  Dropdown: {
    signature: 'UI.createDropdown(parent, opts)',
    apiName: 'UI.createDropdown',
    defaultKey: 'value',
    art: 'search',
    editors: [
      { key: 'value', label: '选中项', type: 'number', min: 1, max: 4 },
      { key: 'w', label: '宽', type: 'number', min: 120, max: 320 },
      { key: 'h', label: '高', type: 'number', min: 22, max: 40 },
    ],
    items: [
      p('items', 'table', '必填', '选项数组', '字符串列表；展开菜单每行高 26，总高度为 #items * 26 + 8。'),
      p('value', 'number', 'nil', '初始选中项', '从 1 开始的索引；省略或传 nil 时显示 placeholder。', {
        defaultValue: null,
        min: 1,
        max: 4,
      }),
      p('placeholder', 'string', '""', '空选占位', '未选中项（index 为 nil）时显示的提示文字。'),
      p('w', 'number', '180', '宽度', '触发器与弹出菜单同宽，行项宽为 w - 8。', {
        defaultValue: 180,
        min: 120,
        max: 320,
        dimension: 'w',
      }),
      p('h', 'number', '28', '触发器高度', '下拉框收起时的按钮高度。', {
        defaultValue: 28,
        min: 22,
        max: 40,
        dimension: 'h',
      }),
      p('animate', 'boolean', 'true', '展开动效', '同步驱动触发器边框、箭头翻转与弹层缩放淡入。', {
        defaultValue: true,
        omitWhenDefault: true,
        boolToggle: true,
      }),
      cb('onChange', 'function', 'nil', '选中回调', '选中某一项后调用 onChange(index, label)，索引从 1 开始。'),
      fn('GetValue', '()', '读取选中索引', 'local idx = control:GetValue()', '返回当前选中的 1-based 索引或 nil。'),
      fn('Select', '(index, silent)', '切换或清空选中', 'control:Select(2, true)', '选中指定索引，传 nil 清空；silent = true 不触发 onChange。'),
    ],
  },

  StatusBadge: {
    signature: 'UI.createStatusBadge(parent, opts)',
    apiName: 'UI.createStatusBadge',
    defaultKey: 'w',
    art: 'button',
    statusTones: [
      ['success', '已同步'],
      ['info', '等待中'],
      ['busy', '刷新中'],
      ['warning', '版本提醒'],
      ['danger', '同步失败'],
    ],
    note: '创建后默认处于隐藏状态；调用 control:SetStatus(msg, tone) 传入非空文本时自动显示，传入 "" 或 nil 时自动隐藏。',
    editors: [
      { key: 'w', label: '宽', type: 'number', min: 90, max: 360 },
      { key: 'h', label: '高', type: 'number', min: 20, max: 36 },
    ],
    items: [
      p('w', 'number', '360', '容器宽度', '左侧为 1px 竖线与 5×5 色点，文字从 x = 21 开始，文字宽为 w - 24。', {
        defaultValue: 360,
        min: 90,
        max: 360,
        dimension: 'w',
      }),
      p('h', 'number', '24', '容器高度', '竖分隔线上下各内缩 5 单位，文字使用 11 号字垂直居中。', {
        defaultValue: 24,
        min: 20,
        max: 36,
        dimension: 'h',
      }),
      fn('SetStatus', '(msg, tone)', '更新状态与语义色', 'control:SetStatus("已同步", "success")', 'tone 支持 info（默认）、success、busy、warning、danger；空字符串自动隐藏。'),
    ],
  },

  Tooltip: {
    signature: 'UI.getTooltip() / tip:Begin(owner, opts)',
    apiName: 'UI.getTooltip',
    defaultKey: 'animate',
    art: 'button',
    note: '每个插件共享一个自绘 Tooltip 实例（通过 UI.getTooltip() 获取），渲染在 TOOLTIP 层并自动靠边翻转与钳制在屏幕 12 UI 单位内。网页中悬停或聚焦按钮即可体验，游戏内行高以客户端字体实测为准。',
    items: [
      p('anchor', 'string', '"RIGHT"', '停靠方向（Begin 选项）', '可选 "RIGHT"、"LEFT"、"BOTTOM"。超出屏幕边界时自动翻转到另一侧。'),
      p('minWidth', 'number', '180', '最小宽度（Begin 选项）', '提示框最小整体宽度（含左右各 12 内边距）。'),
      p('maxWidth', 'number', '340', '最大宽度（Begin 选项）', '文本超出最大内容宽度时自动换行。'),
      p('gap', 'number', '8', '偏移间距（Begin 选项）', '提示框与触发宿主之间的距离。'),
      p('animate', 'boolean', 'false', '进出动效（Begin 选项）', '传 true 开启可反向的缩放与位移淡入淡出，淡出中途再次移入可平滑接续。'),
      cb('onEnter', 'function', 'nil', '移入触发（宿主）', '在按钮或行控件的 onEnter 中依次调用 Begin、AddTitle / AddLine、Finish。'),
      cb('onLeave', 'function', 'nil', '离开收起（宿主）', '在 onLeave 中调用 tip:HideFor(self)，确保不会误关其他控件打开的提示。'),
      fn('Begin', '(owner, opts)', '开始构建提示', 'tip:Begin(b, { animate = true })', '清空上一轮池化条目并记录当前宿主与定位选项。'),
      fn('AddTitle', '(text, color)', '添加标题行', 'tip:AddTitle("自动刷新")', '添加 13 号标题文本，默认颜色为 textPrimary，自动换行。'),
      fn('AddLine', '(text, color, opts)', '添加正文行', 'tip:AddLine("每 15 秒更新活动列表")', '默认使用 meta（12 号 textSecondary）；opts 支持 style、size、wrap、padTop。'),
      fn('AddDivider', '(padTop, padBottom)', '添加分隔线', 'tip:AddDivider(6, 6)', '使用池化纹理插入 1px 水平分隔线（tooltipRule）。'),
      fn('AddColumns', '(layout, values, atlas, gap)', '添加多列行', 'tip:AddColumns(cols, vals)', '在提示框垂直流中添加独立对齐的多列明细行。'),
      fn('Finish', '()', '测量并显示', 'tip:Finish()', '按两遍测量计算宽高、相对 UIParent 边界定位并显示提示框。'),
      fn('HideFor', '(owner)', '按宿主隐藏', 'tip:HideFor(b)', '仅当提示框仍属于该 owner 时隐藏或播放退场动效。'),
      fn('IsOwned', '(owner)', '判断归属', 'if tip:IsOwned(b) then ... end', '检查提示框当前是否显示且归属指定宿主。'),
    ],
  },

  ContextMenu: {
    signature: 'UI.createContextMenu(parent, opts)',
    apiName: 'UI.createContextMenu',
    defaultKey: 'colorMotion',
    art: 'search',
    note: '网页中点击或右键按钮模拟打开。游戏内默认读取光标位置（GetCursorPosition）定位并在靠近父容器边缘时自动翻转方向；非战斗态支持按 Esc 关闭，战斗锁定（InCombatLockdown）期间不会拦截键盘输入。',
    items: [
      p('minW', 'number', '176', '最小宽度', '菜单最小外框宽度，短标题和短操作名仍不窄于此值。'),
      p('maxW', 'number', '264', '最大宽度', '长标题（最多 2 行折行）与长选项宽度受此上限约束。'),
      p('rowH', 'number', '28', '行高', '每条菜单操作按钮的高度。'),
      p('padX', 'number', '12', '水平内边距', '标题与操作行的左右留白。'),
      p('padTop', 'number', '8', '顶部内边距', '标题上方留白。'),
      p('padBottom', 'number', '4', '底部内边距', '最后一项下方留白。'),
      p('edge', 'number', '6', '安全边距', '靠边翻转与钳制时相对父容器边缘的最小距离。'),
      p('colorMotion', 'string', 'nil', '行颜色动效', '传 "row" 为所有菜单行开启悬停背景与文字色过渡。'),
      cb('AddItem.onClick', 'function', 'nil', '菜单项点击', '仅在菜单打开且未处于关闭过渡时执行，避免关闭中误触重复操作。'),
      fn('AddItem', '(spec)', '添加操作项', 'control:AddItem({ label = "移除", variant = "menuItemDanger", onClick = ... })', '支持 label、variant（menuItem / menuItemDanger）、icon、hasMeta、onClick。'),
      fn('Open', '(spec)', '打开并定位菜单', 'control:Open({ title = "队伍操作", titleColor = "textPrimary" })', '动态测宽、按光标定位并靠边翻转；设 atCursor = false 时使用 fallbackX / fallbackY。'),
      fn('Close', '()', '关闭菜单', 'control:Close()', '立即禁用行点击并播放 menu 退场动效。'),
      fn('IsOpen', '()', '判断是否打开', 'if control:IsOpen() then control:Close() end', '返回菜单是否显示且未在关闭过渡中。'),
    ],
  },

  Dialog: {
    signature: 'UI.createDialog(parent, opts)',
    apiName: 'UI.createDialog',
    defaultKey: 'title',
    art: 'window',
    note: '创建后默认隐藏，需调用 control:Open() 显示全屏/父容器遮罩与 312×136 居中卡片。关闭过渡期间会锁定确认与取消按钮防止连点；非战斗态支持 Esc 关闭。',
    editors: [
      { key: 'title', label: '标题', type: 'text', maxLength: 20 },
      { key: 'message', label: '说明', type: 'text', maxLength: 48 },
    ],
    items: [
      p('title', 'string', 'nil', '对话框标题', '显示在卡片顶部 y = 12，区域 280×24（accentBright 14 号字）。', {
        defaultValue: '',
      }),
      p('message', 'string', 'nil', '确认说明', '显示在 y = 38，区域 280×44，自动换行。', {
        defaultValue: '',
      }),
      p('confirm', 'string', 'ACCEPT / "OK"', '确认按钮文字', '主按钮（primary，80×28），省略时读取暴雪本地化常量 ACCEPT。'),
      p('cancel', 'string', 'CANCEL / "Cancel"', '取消按钮文字', '次按钮（secondary，80×28），省略时读取 CANCEL。'),
      cb('onConfirm', 'function', 'nil', '确认回调', '点击确认后先调用 Close() 再执行 onConfirm()；取消不触发此回调。'),
      fn('Open', '()', '打开对话框', 'control:Open()', '淡入遮罩与居中卡片，并在非战斗态绑定 Esc 关闭。'),
      fn('Close', '()', '关闭对话框', 'control:Close()', '播放退场动效后隐藏，期间阻止重复点击。'),
    ],
  },

  Toast: {
    signature: 'UI.createToast(parent, opts)',
    apiName: 'UI.createToast',
    defaultKey: 'duration',
    art: 'button',
    note: '创建后默认隐藏，通过 control:Notify(text) 弹出。鼠标悬停暂停倒计时，移出继续，点击卡片或调用 Dismiss() 提前关闭；开启 UI.setReducedMotion(true) 时隐藏进度条但保留完整停留秒数。',
    editors: [
      { key: 'w', label: '宽', type: 'number', min: 140, max: 320 },
      { key: 'h', label: '高', type: 'number', min: 28, max: 56 },
      { key: 'duration', label: '停留(秒)', type: 'number', min: 1, max: 8 },
    ],
    items: [
      p('w', 'number', '200', '提示宽度', '文字区域宽为 w - 24（左右各留 12），底部进度条宽 w - 2。', {
        defaultValue: 200,
        min: 140,
        max: 320,
        dimension: 'w',
      }),
      p('h', 'number', '36', '提示高度', '文字在高度内垂直居中，底部 2px 为倒计时条。', {
        defaultValue: 36,
        min: 28,
        max: 56,
        dimension: 'h',
      }),
      p('duration', 'number', '2', '停留秒数', '每次调用 Notify(text) 都会把倒计时重置为 duration 秒。', {
        defaultValue: 2,
        min: 1,
        max: 8,
      }),
      fn('Notify', '(text)', '弹出或更新提示', 'control:Notify("已保存设置")', '若已显示则直接替换文字并重新计时，不会重复闪烁。'),
      fn('Dismiss', '()', '提前关闭', 'control:Dismiss()', '停止计时器并播放退场动效。'),
    ],
  },

  EmptyState: {
    signature: 'UI.createEmptyState(parent, opts)',
    apiName: 'UI.createEmptyState',
    defaultKey: 'w',
    art: 'window',
    note: '创建后默认隐藏（Hide），用于在列表为空时覆盖展示。先调用 SetMessage(heading, detail) 再 Show()；无副标题时会自动重新计算垂直居中位置。',
    editors: [
      { key: 'w', label: '宽', type: 'number', min: 200, max: 420 },
      { key: 'h', label: '高', type: 'number', min: 90, max: 300 },
    ],
    items: [
      p('w', 'number', '400', '容器宽度', '内容最大宽度为 max(80, w - 2 * padX)。', {
        defaultValue: 400,
        min: 200,
        max: 420,
        dimension: 'w',
      }),
      p('h', 'number', '300', '容器高度', '指示短线、标题和副标题会在高度内自动垂直居中。', {
        defaultValue: 300,
        min: 90,
        max: 300,
        dimension: 'h',
      }),
      p('padX', 'number', '40', '水平内边距', '左右留白，防止空状态文字贴边。'),
      p('wrapSubtitle', 'boolean', 'false', '副标题折行', '设为 true 时副标题支持最多 2 行折行，区域高度增至 36。'),
      fn('SetMessage', '(heading, detail)', '设置文案', 'control:SetMessage("暂无活动", "试试其他筛选条件")', '更新标题与可选说明，detail 为空时自动上移居中。'),
      fn('SetBoxHeight', '(nextH)', '更新容器高度', 'control:SetBoxHeight(180)', '容器缩放后重新垂直居中排版。'),
    ],
  },

  Loading: {
    signature: 'UI.createLoading(parent, opts)',
    apiName: 'UI.createLoading',
    defaultKey: 'size',
    art: 'button',
    note: '默认创建即处于旋转态（busy = true）。开启 interactive = true 时提供 size + 18 的点击热区，可在网页或图鉴中点击测试平滑减速停转；业务插件通常用 SetBusy(active) 控制。',
    editors: [
      { key: 'size', label: '图标边长', type: 'number', min: 12, max: 36 },
      { key: 'color', label: '颜色令牌', type: 'select', options: LOADING_COLORS },
    ],
    items: [
      p('size', 'number', '18', '图标边长', '旋转图标本身边长；交互热区外扩为 size + 18（默认 36×36）。', {
        defaultValue: 18,
        min: 12,
        max: 36,
        dimension: 'size',
      }),
      p('color', 'string', '"accent"', '颜色令牌', '取自 UI.color，例如 accent、accentBright、textMuted、success。', {
        defaultValue: 'accent',
        choices: LOADING_COLORS,
      }),
      p('interactive', 'boolean', 'false', '点击暂停开关', '设为 true 允许鼠标悬停并点击切换旋转/暂停（暂停时透明度降至 72%）。', {
        defaultValue: false,
        boolToggle: true,
      }),
      p('animate', 'boolean', 'true', '热区悬停过渡', '设为 false 关闭交互热区的背景与边框渐变。', {
        defaultValue: true,
        omitWhenDefault: true,
        boolToggle: true,
      }),
      fn('SetBusy', '(active, instant)', '控制旋转状态', 'control:SetBusy(false)', '设为 false 后平滑减速停在最近半圈；instant = true 立即归零复位。'),
    ],
  },

  AppWindow: {
    signature: 'UI.createAppWindow(parent, opts)',
    apiName: 'UI.createAppWindow',
    defaultKey: 'order',
    art: 'window',
    isLayoutPreset: true,
    note: '按 order 从外向内切分边缘，未声明区域不占空间。剩余矩形即 control.content（亦提供别名 control.body）。',
    items: APP_WINDOW_PARAMS,
  },

  StandardWindow: {
    signature: 'UI.createAppWindow(parent, opts)',
    apiName: 'UI.createAppWindow',
    defaultKey: 'header',
    art: 'window',
    isLayoutPreset: true,
    note: '标准单区窗口预设：保留标题栏、底栏与列表主体，适合不需要侧栏和顶部搜索条的轻量插件面板。',
    items: APP_WINDOW_PARAMS,
  },

  SidebarWindow: {
    signature: 'UI.createAppWindow(parent, opts)',
    apiName: 'UI.createAppWindow',
    defaultKey: 'sidebar',
    art: 'window',
    isLayoutPreset: true,
    note: '侧边导航优先切分（order 中 sidebar 位于 toolbar 之前），开启工具栏时仅横跨内容区上方，适合多分区工具。',
    items: APP_WINDOW_PARAMS,
  },

  DataWindow: {
    signature: 'UI.createAppWindow(parent, opts)',
    apiName: 'UI.createAppWindow',
    defaultKey: 'toolbar',
    art: 'window',
    isLayoutPreset: true,
    note: '组合工具栏搜索框、可排序 Table 与底部计数状态栏，适合队伍浏览器、掉落表与清单类插件。',
    items: APP_WINDOW_PARAMS,
  },

  SettingsWindow: {
    signature: 'UI.createAppWindow(parent, opts)',
    apiName: 'UI.createAppWindow',
    defaultKey: 'header',
    art: 'window',
    isLayoutPreset: true,
    note: '用于组织多组开关偏好的设置窗口；开启侧栏时可按分类切换多个 SettingsPanel，示例不写入游戏 SavedVariables。',
    items: APP_WINDOW_PARAMS,
  },

  Header: {
    signature: 'UI.createHeader(parent, opts)',
    apiName: 'UI.createHeader',
    defaultKey: 'title',
    art: 'window',
    editors: [
      { key: 'title', label: '标题', type: 'text', maxLength: 18 },
      { key: 'subtitle', label: '副标题', type: 'text', maxLength: 18 },
      { key: 'w', label: '宽', type: 'number', min: 240, max: 520 },
      { key: 'h', label: '高', type: 'number', min: 28, max: 52 },
    ],
    items: [
      p('title', 'string', '""', '主标题', '位于 header.left，使用 14 号 accentBright 文字。', { defaultValue: '' }),
      p('subtitle', 'string', '""', '副标题', '位于 header.center，使用 11 号 textMuted 文字。', { defaultValue: '' }),
      p('logo', 'boolean | string', 'nil', '品牌图标', '传 true 显示 UI.media.logo（18×18 并着 accentBright 色），也可传入自定义纹理路径。'),
      p('w', 'number', '父级宽度', '标题栏宽度', '省略时自动采用 parent:GetWidth()。', {
        min: 240,
        max: 520,
        dimension: 'w',
      }),
      p('h', 'number', '36', '标题栏高度', '省略时使用 UI.layout.header（36）。', {
        defaultValue: 36,
        min: 28,
        max: 52,
        dimension: 'h',
      }),
      p('leftWidth', 'number', '自动 (~52%)', '左槽宽度', '为 logo 与标题预留的宽度，剩余宽度由 center 占用。'),
      p('rightWidth', 'number', '自动 (~32%)', '右槽宽度', '右侧内容槽预留宽度（独立于设置和关闭按钮）。'),
      cb('onClose', 'function', 'nil', '关闭按钮回调', '传入后才会在最右侧生成 26×26 关闭按钮（header.close）。'),
      cb('onSettings', 'function', 'nil', '设置按钮回调', '传入后会在关闭按钮左侧生成 26×26 齿轮按钮（header.settings）。'),
      fn('Layout', '()', '重算三栏槽位', 'control:Layout()', '尺寸变更后重新计算 left / center / right 区域。'),
    ],
  },

  Panel: {
    signature: 'UI.createPanel(parent, opts)',
    apiName: 'UI.createPanel',
    defaultKey: 'padding',
    art: 'window',
    editors: [
      { key: 'w', label: '宽', type: 'number', min: 180, max: 440 },
      { key: 'h', label: '高', type: 'number', min: 36, max: 140 },
      { key: 'padding', label: '内边距', type: 'number', min: 0, max: 24 },
    ],
    items: [
      p('w', 'number', '父级宽度', '面板宽度', '省略时继承 parent:GetWidth()。', {
        min: 180,
        max: 440,
        dimension: 'w',
      }),
      p('h', 'number', '36', '面板高度', '外框高度；子内容放入 control.content。', {
        defaultValue: 36,
        min: 36,
        max: 140,
        dimension: 'h',
      }),
      p('padding', 'number', '8', '内容内边距', '四周缩进值，省略时使用 UI.layout.padding（8）。', {
        defaultValue: 8,
        min: 0,
        max: 24,
      }),
      p('bg', 'string', '"bgToolbar"', '背景色令牌', '取自 UI.color，默认 bgToolbar 配 borderSubtle 细边框。'),
      fn('Layout', '()', '重算内容区', 'control:Layout()', '面板尺寸改变后按 padding 更新 control.content。'),
    ],
  },

  Section: {
    signature: 'UI.createSection(parent, opts)',
    apiName: 'UI.createSection',
    defaultKey: 'title',
    art: 'window',
    editors: [
      { key: 'title', label: '标题', type: 'text', maxLength: 18 },
      { key: 'description', label: '说明', type: 'text', maxLength: 32 },
      { key: 'w', label: '宽', type: 'number', min: 200, max: 440 },
      { key: 'h', label: '高', type: 'number', min: 84, max: 160 },
    ],
    items: [
      p('title', 'string', '""', '分区标题', '顶部占高 24（UI.layout.sectionTitle），使用 accentBright 13 号字。', {
        defaultValue: '',
      }),
      p('description', 'string', 'nil', '分区说明', '存在时占高 18；省略后 control.content 会自动上移。', {
        defaultValue: '',
      }),
      p('w', 'number', '父级宽度', '分区宽度', '子控件放入 control.content（宽为 w - 2*padding）。', {
        min: 200,
        max: 440,
        dimension: 'w',
      }),
      p('h', 'number', '94', '分区高度', '省略时默认 94，包含标题、说明与内容区。', {
        defaultValue: 94,
        min: 84,
        max: 160,
        dimension: 'h',
      }),
      p('padding', 'number', '8', '内边距', '四周留白，默认 UI.layout.padding（8）。'),
      fn('Layout', '()', '重算分区布局', 'control:Layout()', '尺寸变动后重新定位标题、说明与 control.content。'),
    ],
  },

  Divider: {
    signature: 'UI.createDivider(parent, opts)',
    apiName: 'UI.createDivider',
    defaultKey: 'w',
    art: 'window',
    note: '用于独立占位的分隔线。若只是贴在已有容器顶部/底部，也可直接调用底层辅助函数 UI.addDivider(parent, "HORIZONTAL"|"VERTICAL", opts)。',
    editors: [
      { key: 'w', label: '宽', type: 'number', min: 80, max: 420 },
      { key: 'h', label: '高', type: 'number', min: 1, max: 8 },
    ],
    items: [
      p('w', 'number', '父级宽度', '水平线宽', 'vertical = true 时宽度强制为 1。', {
        min: 80,
        max: 420,
        dimension: 'w',
      }),
      p('h', 'number', '1', '垂直线高', '水平线时 Lua 固定取 1；vertical = true 时默认取父级高度。', {
        defaultValue: 1,
        min: 1,
        max: 8,
        dimension: 'h',
      }),
      p('vertical', 'boolean', 'false', '垂直方向', '传 true 生成 1px 宽的竖向分隔线。'),
      p('color', 'string', '"borderSubtle"', '线条色令牌', '取自 UI.color，默认 borderSubtle。'),
      fn('SetSurface', '(bgToken)', '修改线条色', 'control:SetSurface("accentBorder")', '运行时替换分隔线颜色令牌。'),
    ],
  },

  Window: {
    signature: 'UI.createWindow(parent, opts)',
    apiName: 'UI.createWindow',
    defaultKey: 'title',
    art: 'window',
    note: '窗口以父级中心锚点定位（CENTER）。传入全局唯一 name 才会加入 UISpecialFrames 的 Esc 关闭列表；内容放入 win.body。多区域布局推荐改用 AppWindow。',
    editors: [
      { key: 'title', label: '标题', type: 'text', maxLength: 18 },
      { key: 'w', label: '宽', type: 'number', min: 240, max: 520 },
      { key: 'h', label: '高', type: 'number', min: 110, max: 260 },
    ],
    items: [
      p('title', 'string', '""', '窗口标题', '显示在 36 高标题栏左侧，拖拽标题栏可移动窗口。', {
        defaultValue: '',
      }),
      p('w', 'number', '600', '窗口宽度', '亦接受 width 别名；win.body 宽为 w - 2。', {
        defaultValue: 600,
        min: 240,
        max: 520,
        dimension: 'w',
      }),
      p('h', 'number', '420', '窗口高度', '亦接受 height 别名；win.body 位于 y = 37，高为 h - 38。', {
        defaultValue: 420,
        min: 110,
        max: 260,
        dimension: 'h',
      }),
      p('name', 'string', 'nil', '全局帧名', '必须全局唯一，传入后注册进 UISpecialFrames 支持按 Esc 关闭。'),
      p('movable', 'boolean', 'true', '允许拖动', '传 false 禁止通过标题栏拖拽窗口。'),
      fn('Close', '()', '关闭窗口', 'control:Close()', '播放面板退场动效后隐藏窗口，右上角关闭按钮默认调用此方法。'),
    ],
  },

  Toolbar: {
    signature: 'UI.createToolbar(parent, opts)',
    apiName: 'UI.createToolbar',
    defaultKey: 'w',
    art: 'window',
    note: '工具栏内置 left、center、right 三个定位子槽，也支持直接在 control 内按坐标摆放搜索框和按钮。',
    editors: [
      { key: 'w', label: '宽', type: 'number', min: 280, max: 520 },
      { key: 'h', label: '高', type: 'number', min: 36, max: 64 },
    ],
    items: [
      p('w', 'number', '父级宽度', '工具栏宽度', '省略时继承 parent:GetWidth()。', {
        min: 280,
        max: 520,
        dimension: 'w',
      }),
      p('h', 'number', '40', '工具栏高度', '省略时使用 UI.layout.toolbar（40）。', {
        defaultValue: 40,
        min: 36,
        max: 64,
        dimension: 'h',
      }),
      p('leftWidth', 'number', '自动 (~52%)', '左槽宽度', 'control.left 宽度，常放搜索框。'),
      p('rightWidth', 'number', '自动 (~32%)', '右槽宽度', 'control.right 宽度，常放刷新或操作按钮。'),
      fn('Layout', '()', '重算槽位', 'control:Layout()', '宽度变更后重新计算 left / center / right。'),
    ],
  },

  Sidebar: {
    signature: 'UI.createSidebar(parent, opts)',
    apiName: 'UI.createSidebar',
    defaultKey: 'value',
    art: 'window',
    editors: [
      { key: 'w', label: '宽', type: 'number', min: 104, max: 240 },
      { key: 'value', label: '初始项', type: 'number', min: 1, max: 3 },
    ],
    items: [
      p('items', 'table', '必填', '导航项数组', '每项固定高 30 UI 单位，侧栏总高度自动为 #items * 30。'),
      p('w', 'number', '152', '侧栏宽度', '2px 铜金指示条与高亮底色沿左侧随选中项同步滑动。', {
        defaultValue: 152,
        min: 104,
        max: 240,
        dimension: 'w',
      }),
      p('value', 'number', '1', '初始选中项', '从 1 开始的索引，初始化静默选中。', {
        defaultValue: 1,
        min: 1,
        max: 3,
      }),
      p('animate', 'boolean', 'true', '指示条滑动', '设为 false 关闭滑动和文字过渡，立即切换。', {
        defaultValue: true,
        omitWhenDefault: true,
        boolToggle: true,
      }),
      cb('onChange', 'function', 'nil', '切换回调', '点击导航项后触发 onChange(index, label)。'),
      fn('Select', '(index, silent)', '切换选中项', 'control:Select(2, true)', '以代码切换分区；silent = true 立即定位且不回调。'),
      fn('SetOnChange', '(callback)', '设置切换回调', 'control:SetOnChange(fn)', '创建后补绑或替换切换回调（AppWindow 常用）。'),
    ],
  },

  Footer: {
    signature: 'UI.createFooter(parent, opts)',
    apiName: 'UI.createFooter',
    defaultKey: 'leftText',
    art: 'window',
    editors: [
      { key: 'leftText', label: '左侧文字', type: 'text', maxLength: 22 },
      { key: 'rightText', label: '右侧文字', type: 'text', maxLength: 18 },
      { key: 'w', label: '宽', type: 'number', min: 200, max: 520 },
      { key: 'h', label: '高', type: 'number', min: 24, max: 44 },
    ],
    items: [
      p('leftText', 'string', '""', '左侧文案', '位于 footer.left（11 号 textMuted），常放统计数量。', {
        defaultValue: '',
      }),
      p('rightText', 'string', '""', '右侧文案', '位于 footer.right（11 号 textFaint），常放版本号或提示。', {
        defaultValue: '',
      }),
      p('w', 'number', '父级宽度', '状态栏宽度', '省略时使用 parent:GetWidth()。', {
        min: 200,
        max: 520,
        dimension: 'w',
      }),
      p('h', 'number', '28', '状态栏高度', '省略时使用 UI.layout.footer（28）。', {
        defaultValue: 28,
        min: 24,
        max: 44,
        dimension: 'h',
      }),
      p('leftWidth', 'number', '自动 (~52%)', '左槽宽度', '覆盖左侧默认占比。'),
      p('rightWidth', 'number', '自动 (~32%)', '右槽宽度', '覆盖右侧默认占比。'),
      fn('SetLeftText', '(value)', '更新左侧文案', 'control:SetLeftText("共 12 支队伍")', '实时更新左侧统计文本。'),
      fn('SetRightText', '(value)', '更新右侧文案', 'control:SetRightText("v0.1.0")', '实时更新右侧说明文本。'),
      fn('Layout', '()', '重算三栏槽位', 'control:Layout()', '宽度变更后重新计算 left / center / right。'),
    ],
  },

  ListView: {
    signature: 'UI.createListView(parent, opts)',
    apiName: 'UI.createListView',
    defaultKey: 'w',
    art: 'window',
    note: 'Lua 端仅分配 ceil(h / rowHeight) + 1 个复用行帧，滚动几百条数据时不会重复创建控件，且滚动离开再返回时保持当前选中高亮。',
    editors: [
      { key: 'w', label: '宽', type: 'number', min: 180, max: 380 },
      { key: 'h', label: '高', type: 'number', min: 84, max: 200 },
    ],
    items: [
      p('items', 'table', '{}', '数据数组', '传给列表的数据项；默认用 tostring 渲染，也可配 format 格式化。'),
      p('w', 'number', '260', '列表宽度', '右侧固定留 6 UI 单位给滚动条轨道，行宽为 w - 6。', {
        defaultValue: 260,
        min: 180,
        max: 380,
        dimension: 'w',
      }),
      p('h', 'number', '140', '视口高度', '内容高度超过视口时自动显示细滚动条。', {
        defaultValue: 140,
        min: 84,
        max: 200,
        dimension: 'h',
      }),
      p('rowHeight', 'number', '28', '单行高度', '决定每行高度与鼠标滚轮单次滚动步长。'),
      p('value', 'number', 'nil', '初始选中行', '1-based 索引，省略则不选中任何行。'),
      p('format', 'function', 'tostring', '行格式化函数', '传入 format(item, index) 返回每行要显示的字符串。'),
      cb('onSelect', 'function', 'nil', '选中回调', '点击某行时触发 onSelect(item, index)。'),
      fn('SetItems', '(items, selected)', '更新列表数据', 'control:SetItems(rows, 1)', '替换数据、滚回顶部并可选指定初始选中索引。'),
      fn('Select', '(index, silent)', '选中或清空', 'control:Select(2, true)', '高亮指定索引，传 nil 清空选中；silent = true 不回调。'),
      fn('ScrollTo', '(offset)', '滚动到偏移', 'control:ScrollTo(56)', '设置纵向滚动偏移并立即刷新复用行。'),
    ],
  },

  Table: {
    signature: 'UI.createTable(parent, opts)',
    apiName: 'UI.createTable',
    defaultKey: 'columns',
    art: 'window',
    note: '同一列的数据应保持可比较的同类型值（同为数字或同为字符串）。排序后按原始行表引用自动追踪并保留选中高亮。',
    editors: [
      { key: 'w', label: '宽', type: 'number', min: 220, max: 440 },
      { key: 'h', label: '高', type: 'number', min: 84, max: 200 },
    ],
    items: [
      p('columns', 'table', '必填', '列标题数组', '均分 (w - 6) 宽度；点击列头排序，再次点击切换升序/降序。'),
      p('items', 'table', '必填', '二维行数组', '每行为数组 { col1, col2, ... }，行数过多时复用行滚动。'),
      p('w', 'number', '300', '表格宽度', '右侧预留 6 UI 单位给滚动条。', {
        defaultValue: 300,
        min: 220,
        max: 440,
        dimension: 'w',
      }),
      p('h', 'number', '168', '表格高度', '顶部 28 为表头行，下方 h - 28 为复用行滚动区。', {
        defaultValue: 168,
        min: 84,
        max: 200,
        dimension: 'h',
      }),
      p('animate', 'boolean', 'true', '表头动效', '控制表头悬停过渡与排序箭头翻转动画。', {
        defaultValue: true,
        omitWhenDefault: true,
        boolToggle: true,
      }),
      cb('onSelect', 'function', 'nil', '行选中回调', '点击数据行后调用 onSelect(row, index)。'),
      fn('SetItems', '(items)', '更新表格数据', 'control:SetItems(rows)', '替换全部行；若已激活排序列会自动重新按当前方向排序。'),
      fn('Sort', '(columnIndex)', '按列排序', 'control:Sort(2)', '按第 N 列排序并切换升降序，同时按记录身份保留当前选中行。'),
    ],
  },

  SettingsPanel: {
    signature: 'UI.createSettingsPanel(parent, opts)',
    apiName: 'UI.createSettingsPanel',
    defaultKey: 'items',
    art: 'window',
    editors: [{ key: 'w', label: '宽', type: 'number', min: 180, max: 380 }],
    items: [
      p('items', 'table', '必填', '偏好标题数组', '每项创建一个 Switch，整体高度自动为 16 + #items * 32。'),
      p('values', 'table', 'nil', '初始布尔数组', '与 items 一一对应的初始开关值，省略项默认 false。'),
      p('w', 'number', '260', '面板宽度', '内部每个开关宽为 w - 24（左右留白 12）。', {
        defaultValue: 260,
        min: 180,
        max: 380,
        dimension: 'w',
      }),
      cb('onChange', 'function', 'nil', '偏好变更回调', '任意开关变化时触发 onChange(index, value)，index 从 1 开始。'),
      fn('controls[i]:SetValue', '(v, silent)', '单独控制某项开关', 'control.controls[1]:SetValue(false, true)', '通过 control.controls 数组访问每个独立的 Switch 实例。'),
    ],
  },

  RoleCounts: {
    signature: 'UI.createRoleCounts(parent, opts)',
    apiName: 'UI.createRoleCounts',
    defaultKey: 'w',
    art: 'button',
    note: '网页以矢量图标示意职责含义；游戏内使用客户端原生图集（groupfinder-icon-role-large-*），并在首次创建时按当前字体测量等宽数字槽。',
    editors: [
      { key: 'w', label: '宽', type: 'number', min: 150, max: 220 },
      { key: 'h', label: '高', type: 'number', min: 24, max: 40 },
    ],
    items: [
      p('w', 'number', '无固定默认', '容器宽度', '按坦克、治疗、输出顺序排布，每组步长 UI.size.roleSlot（49），推荐 154。', {
        min: 150,
        max: 220,
        dimension: 'w',
      }),
      p('h', 'number', '无固定默认', '容器高度', '用于居中 14 号人数与 21×21 职责图标，推荐 28。', {
        min: 24,
        max: 40,
        dimension: 'h',
      }),
      fn('SetCounts', '(counts, delisted)', '更新三组人数', 'control:SetCounts({ TANK = 1, HEALER = 2, DAMAGER = 7 })', '传入 nil 自动隐藏；delisted = true 置灰并将图标透明度降至 0.44。'),
    ],
  },

  RoleIcon: {
    signature: 'UI.createRoleIcon(parent, opts)',
    apiName: 'UI.createRoleIcon',
    defaultKey: 'role',
    art: 'button',
    note: '省略 interactive 时返回纯 Texture，适合只读列表行；传入 interactive = true 返回带悬停内框与按压下移的 Button，原生图集纹理在 control.icon。',
    editors: [
      { key: 'role', label: '职责', type: 'select', options: ROLE_CHOICES },
      { key: 'size', label: '边长', type: 'number', min: 16, max: 48 },
    ],
    items: [
      p('role', 'string', '必填', '职责常量', '支持 "TANK"、"HEALER"、"DAMAGER"，游戏内通过 SetAtlas 加载客户端职责图集。', {
        choices: ROLE_CHOICES,
        choiceLabels: { TANK: '坦克 TANK', HEALER: '治疗 HEALER', DAMAGER: '输出 DAMAGER' },
      }),
      p('size', 'number', '24', '图标边长', '交互模式下为外框边长，内部纹理缩进 4。', {
        defaultValue: 24,
        min: 16,
        max: 48,
        dimension: 'size',
      }),
      p('interactive', 'boolean', 'false', '交互按钮模式', '默认 false 返回纯 Texture；传 true 返回可悬停点击的 Button。', {
        defaultValue: false,
        boolToggle: true,
      }),
      p('animate', 'boolean', 'true', '悬停与按压动效', '仅 interactive = true 时生效。', {
        defaultValue: true,
        omitWhenDefault: true,
        boolToggle: true,
      }),
      cb('onClick', 'function', 'nil', '点击回调', '仅 interactive = true 时触发 onClick(self)。'),
      fn('SetHovered', '(active, snap)', '切换悬停外观', 'control:SetHovered(true)', '仅 interactive = true 返回的按钮实例拥有此方法。'),
    ],
  },

  ClassText: {
    signature: 'UI.createClassText(parent, opts)',
    apiName: 'UI.createClassText',
    defaultKey: 'class',
    art: 'button',
    note: '网页使用标准职业预览色；游戏内从 RAID_CLASS_COLORS[class] 动态读取客户端配色，找不到时回退 textPrimary。返回值为原生 FontString。',
    editors: [
      { key: 'class', label: '职业', type: 'select', options: CLASS_CHOICES },
      { key: 'text', label: '文字', type: 'text', maxLength: 20 },
      { key: 'w', label: '宽', type: 'number', min: 90, max: 240 },
      { key: 'h', label: '高', type: 'number', min: 20, max: 36 },
    ],
    items: [
      p('class', 'string', 'nil', '职业英文常量', '如 "MAGE"、"WARRIOR"、"PALADIN"、"PRIEST" 等，查询 RAID_CLASS_COLORS。', {
        choices: CLASS_CHOICES,
      }),
      p('text', 'string', '""', '显示文字', '角色名或职业标签。', { defaultValue: '' }),
      p('w', 'number', '无固定默认', '文本宽度', '传给底层 createText 设定 FontString 宽度。', {
        min: 90,
        max: 240,
        dimension: 'w',
      }),
      p('h', 'number', '无固定默认', '文本高度', '传给底层 createText 设定 FontString 高度。', {
        min: 20,
        max: 36,
        dimension: 'h',
      }),
      p('style', 'string', '"control"', '字体层级', '取自 UI.type（如 control / body / caption）。'),
      fn('SetText', '(text)', '修改文字', 'control:SetText("战士 · 断风")', '更新 FontString 显示文本；变色时可配合 UI.classRGB(class)。'),
    ],
  },

  ClassIcon: {
    signature: 'UI.createClassIcon(parent, opts)',
    apiName: 'UI.createClassIcon',
    defaultKey: 'class',
    art: 'button',
    note: '网页使用矢量示意；游戏内裁切 UI-CHARACTERCREATE-CLASSES 图集与 CLASS_ICON_TCOORDS，缺省回退问号图标（134400）。',
    editors: [
      { key: 'class', label: '职业', type: 'select', options: CLASS_CHOICES },
      { key: 'size', label: '边长', type: 'number', min: 18, max: 48 },
    ],
    items: [
      p('class', 'string', '必填', '职业英文常量', '读取 CLASS_ICON_TCOORDS[class] 纹理坐标。', {
        choices: CLASS_CHOICES,
      }),
      p('size', 'number', '24', '图标边长', '交互模式下为外框边长，内部纹理缩进 4。', {
        defaultValue: 24,
        min: 18,
        max: 48,
        dimension: 'size',
      }),
      p('interactive', 'boolean', 'false', '交互按钮模式', '默认 false 返回纯 Texture；传 true 返回带边框与按压的 Button（纹理在 .icon）。', {
        defaultValue: false,
        boolToggle: true,
      }),
      p('animate', 'boolean', 'true', '悬停与按压动效', '仅 interactive = true 时生效。', {
        defaultValue: true,
        omitWhenDefault: true,
        boolToggle: true,
      }),
      cb('onClick', 'function', 'nil', '点击回调', '仅 interactive = true 时触发 onClick(self)。'),
      fn('SetHovered', '(active, snap)', '切换悬停外观', 'control:SetHovered(true)', '仅交互按钮模式可用。'),
    ],
  },

  ItemIcon: {
    signature: 'UI.createItemIcon(parent, opts)',
    apiName: 'UI.createItemIcon',
    defaultKey: 'item',
    art: 'button',
    note: '游戏内异步监听 GET_ITEM_INFO_RECEIVED，自动加载物品图标、品质边框色、原生 GameTooltip 提示与 HandleModifiedItemClick 修饰键链接；网页无法读取游戏物品库，仅以示意图标预览尺寸与悬停态。',
    editors: [
      { key: 'item', label: '物品 ID', type: 'number', min: 1, max: 999999 },
      { key: 'size', label: '边长', type: 'number', min: 20, max: 56 },
    ],
    items: [
      p('item', 'number', '必填', '物品 ID', '正整数物品 ID（例如 6948 炉石），游戏内优先调用 C_Item.GetItemInfoInstant / GetItemInfo。'),
      p('size', 'number', '32', '按钮边长', '外框边长，内部图标纹理为 size - 2。', {
        defaultValue: 32,
        min: 20,
        max: 56,
        dimension: 'size',
      }),
      p('animate', 'boolean', 'true', '悬停与按压动效', '悬停高亮焦点边框，离开后恢复客户端物品品质边框色。', {
        defaultValue: true,
        omitWhenDefault: true,
        boolToggle: true,
      }),
      fn('SetHovered', '(active, snap)', '切换悬停状态', 'control:SetHovered(true)', '手动切换悬停态；物品链接缓存在 control.link，图标纹理在 control.icon。'),
    ],
  },

  QualityText: {
    signature: 'UI.createQualityText(parent, opts)',
    apiName: 'UI.createQualityText',
    defaultKey: 'quality',
    art: 'button',
    note: '网页使用标准品质预览色；游戏内直接读取 ITEM_QUALITY_COLORS[quality]。返回值为原生 FontString。',
    editors: [
      { key: 'quality', label: '品质', type: 'select', options: QUALITY_CHOICES.map(String), numeric: true },
      { key: 'text', label: '文字', type: 'text', maxLength: 20 },
      { key: 'w', label: '宽', type: 'number', min: 90, max: 240 },
      { key: 'h', label: '高', type: 'number', min: 20, max: 36 },
    ],
    items: [
      p('quality', 'number', 'nil', '品质编号', '0 粗糙、1 普通、2 优秀、3 精良、4 史诗、5 传说、6 神器。', {
        choices: QUALITY_CHOICES,
        choiceLabels: {
          0: '0 粗糙',
          1: '1 普通',
          2: '2 优秀',
          3: '3 精良',
          4: '4 史诗',
          5: '5 传说',
          6: '6 神器',
        },
      }),
      p('text', 'string', '""', '显示文字', '物品名称或品质标签。', { defaultValue: '' }),
      p('w', 'number', '无固定默认', '文本宽度', '传给底层 createText。', {
        min: 90,
        max: 240,
        dimension: 'w',
      }),
      p('h', 'number', '无固定默认', '文本高度', '传给底层 createText。', {
        min: 20,
        max: 36,
        dimension: 'h',
      }),
      p('style', 'string', '"control"', '字体层级', '取自 UI.type，默认 control（12 号）。'),
      fn('SetText', '(text)', '修改文字', 'control:SetText("传说装备")', '更新 FontString 内容。'),
    ],
  },

  Money: {
    signature: 'UI.createMoney(parent, opts)',
    apiName: 'UI.createMoney',
    defaultKey: 'value',
    art: 'button',
    editors: [
      { key: 'value', label: '铜币总数', type: 'number', min: 0, max: 9999999 },
      { key: 'w', label: '宽', type: 'number', min: 120, max: 280 },
      { key: 'h', label: '高', type: 'number', min: 20, max: 36 },
    ],
    items: [
      p('value', 'number', '0', '铜币总数', '按 1 金 = 10000 铜、1 银 = 100 铜自动拆分，仅数字部分着色。', {
        defaultValue: 0,
      }),
      p('gold', 'string', 'GOLD_AMOUNT_SYMBOL / "g"', '金币单位', '省略时自动采用客户端本地化货币符号。'),
      p('silver', 'string', 'SILVER_AMOUNT_SYMBOL / "s"', '银币单位', '省略时自动采用客户端本地化货币符号。'),
      p('copper', 'string', 'COPPER_AMOUNT_SYMBOL / "c"', '铜币单位', '省略时自动采用客户端本地化货币符号。'),
      p('w', 'number', '无固定默认', '文本宽度', '传给底层 createText，建议按最大位数预留空间。', {
        min: 120,
        max: 280,
        dimension: 'w',
      }),
      p('h', 'number', '无固定默认', '文本高度', '传给底层 createText。', {
        min: 20,
        max: 36,
        dimension: 'h',
      }),
      fn('SetCopper', '(copper)', '更新金额', 'control:SetCopper(250000)', '传入新的铜币整数并重新格式化金/银/铜显示。'),
    ],
  },

  MinimapButton: {
    signature: 'UI.createMinimapButton(opts)',
    apiName: 'UI.createMinimapButton',
    defaultKey: 'name',
    art: 'button',
    note: '无需传入 parent，内部固定挂载到原生 Minimap（MEDIUM 层，层高 +12），外框 30×30、图标 24×24。默认显示 UI.media.logo（宿主可在加载前通过 ns.SoaringLogo 替换为自有图标），拖动角度与 SavedVariables 持久化由宿主插件自行管理。',
    items: [
      p('name', 'string', 'nil', '全局按钮名', '可选，传入后注册全局名称以便与其他插件或定位工具兼容。'),
      p('animate', 'boolean', 'true', '悬停与按压动效', '设为 false 关闭边框渐变与按压下移 1 UI 单位。'),
      cb('onClick', 'function', 'nil', '点击事件', '点击小地图入口时触发 onClick(self, button)，通常用于切换主窗口显隐。'),
      fn('SetPoint', '(...)', '定位停靠', 'control:SetPoint("RIGHT", Minimap, "RIGHT", 0, 0)', '由宿主按保存的角度或偏移设置相对 Minimap 的位置。'),
      fn('SetHovered', '(active, snap)', '切换悬停态', 'control:SetHovered(true)', '手动切换边框与默认图标高亮；内部纹理位于 control.icon。'),
    ],
  },
}

// Measure logical game UI dimensions (matching scripts/gallery.cjs & Lua defaults)
function measureComponent(id, o) {
  if (isLayout(id)) return { w: o.w, h: o.h }
  if (id === 'Tabs') return { w: (o.width || 88) * (o.items?.length || 3) + 4, h: o.h || 28 }
  if (id === 'Sidebar') return { w: o.w || 152, h: (o.items?.length || 3) * 30 }
  if (id === 'SettingsPanel') return { w: o.w || 260, h: 16 + (o.items?.length || 3) * 32 }
  if (id === 'Tooltip') return { w: 108, h: 28, note: '触发按钮 108 × 28，提示框默认最小宽 180' }
  if (id === 'ContextMenu') return { w: 176, h: 28, note: '触发按钮 176 × 28，菜单最小宽 176' }
  if (id === 'MinimapButton') return { w: 30, h: 30 }
  if (id === 'Dialog') return { w: 312, h: 136 }
  if (o.size && !o.w) return { w: o.size, h: o.size }
  return { w: o.w || 120, h: o.h || 28 }
}

// Build annotated Lua lines directly from catalog.example() so the interactive
// code viewer and the Lua-tested examples share one source of truth.
function buildCodeLines(entry, mode = 'full') {
  const [id] = entry
  const skeleton = isLayout(id) && mode === 'skeleton'
  const fullSource = example(entry, skeleton)
  const rawLines = fullSource.split('\n')
  const displayLines =
    mode === 'call'
      ? rawLines.filter(
          (line) =>
            !line.startsWith('local _, ns = ...') &&
            !line.startsWith('local UI = ns.SoaringUI') &&
            !line.startsWith('local parent = UIParent'),
        )
      : rawLines

  const doc = COMPONENT_DOCS[id]
  const knownKeys = new Set((doc?.items || []).map((item) => item.key))

  const lines = displayLines.map((text, index) => {
    let field = ''
    const assignMatch = text.match(/^\s*([A-Za-z_]\w*)\s*=/)
    if (assignMatch && knownKeys.has(assignMatch[1])) {
      field = assignMatch[1]
    } else {
      const methodMatch = text.match(/:([A-Za-z_]\w*)\(/)
      if (methodMatch && knownKeys.has(methodMatch[1])) {
        field = methodMatch[1]
      } else if (id === 'Tooltip') {
        const tipOpt = text.match(/animate\s*=/)
        if (tipOpt && knownKeys.has('animate')) field = 'animate'
        const enterMatch = text.match(/\b(onEnter|onLeave)\s*=/)
        if (enterMatch && knownKeys.has(enterMatch[1])) field = enterMatch[1]
      }
    }
    return { no: index + 1, text, field }
  })

  return {
    raw: displayLines.join('\n'),
    lines,
  }
}

// Determine current display value & whether a parameter differs from Lua default.
function inspectParam(id, item, o, eventName) {
  if (item.kind === '方法') {
    return { currentText: '', differsFromDefault: false, canRevert: false }
  }
  if (item.kind === '回调') {
    const hasEvent =
      (id === 'Tooltip' && (item.key === 'onEnter' || item.key === 'onLeave')) ||
      (id === 'ContextMenu' && item.key === 'AddItem.onClick') ||
      (eventName && item.key === eventName)
    return {
      currentText: hasEvent ? 'function' : '未设置',
      differsFromDefault: false,
      canRevert: false,
    }
  }

  if (isLayout(id)) {
    const cfg = layoutOptions(id, o)
    if (item.key === 'w' || item.key === 'h') {
      const val = cfg[item.key]
      const differs = val !== item.defaultValue
      return { currentText: String(val), differsFromDefault: differs, canRevert: differs }
    }
    if (item.key === 'order') {
      return { currentText: lua(cfg.order), differsFromDefault: true, canRevert: false }
    }
    if (['header', 'toolbar', 'sidebar', 'footer'].includes(item.key)) {
      const on = Boolean(o[item.key])
      return {
        currentText: on ? '已启用' : '未启用',
        differsFromDefault: on,
        canRevert: false,
      }
    }
    return { currentText: '未设置', differsFromDefault: false, canRevert: false }
  }

  const effective = { ...o }
  if ((id === 'Button' || id === 'IconButton') && effective.pressFeedback === undefined) {
    effective.pressFeedback = true
  }
  if (id === 'IconButton' && effective.icon === 'refresh' && effective.pulseOnClick === undefined) {
    effective.pulseOnClick = true
  }
  if (['ClassIcon', 'RoleIcon', 'Loading'].includes(id) && effective.interactive === undefined) {
    effective.interactive = true
  }
  if (id === 'ContextMenu' && effective.colorMotion === undefined) {
    effective.colorMotion = 'row'
  }
  if (id === 'Tooltip' && item.key === 'animate') {
    return { currentText: 'true', differsFromDefault: true, canRevert: false }
  }

  const present = effective[item.key] !== undefined && effective[item.key] !== ''
  const rawVal = effective[item.key]

  if (item.key === 'state' && !present) {
    return { currentText: 'default', differsFromDefault: false, canRevert: false }
  }
  if (item.key === 'animate' && rawVal === undefined) {
    return { currentText: 'true', differsFromDefault: false, canRevert: false }
  }
  if (item.key === 'icon' && !present) {
    return { currentText: 'nil', differsFromDefault: false, canRevert: false }
  }

  let currentText = '未设置'
  if (rawVal !== undefined) {
    if (rawVal === '') currentText = '""'
    else if (typeof rawVal === 'object') currentText = lua(rawVal)
    else currentText = String(rawVal)
  }

  const hasKnownDefault = Object.hasOwn(item, 'defaultValue') && item.defaultValue !== null
  const canEdit =
    Boolean(COMPONENT_DOCS[id]?.editors?.some((e) => e.key === item.key)) ||
    Boolean(item.choices) ||
    Boolean(item.boolToggle) ||
    Boolean(item.dimension)

  let differs = false
  if (hasKnownDefault) {
    const compareVal = rawVal === undefined ? item.defaultValue : rawVal
    differs = String(compareVal) !== String(item.defaultValue)
  }

  return {
    currentText,
    differsFromDefault: differs,
    canRevert: differs && hasKnownDefault && canEdit,
  }
}

function layoutSummary(id, o) {
  if (!isLayout(id)) return null
  const cfg = layoutOptions(id, o)
  const docks = dockStyles(cfg)
  const cw = cfg.w - 2 - docks.content.left - docks.content.right
  const ch = cfg.h - 2 - docks.content.top - docks.content.bottom
  return { order: cfg.order, contentW: cw, contentH: ch }
}

module.exports = {
  COMPONENT_DOCS,
  ICON_CHOICES,
  BUTTON_VARIANTS,
  BUTTON_STATES,
  VARIANT_NOTES,
  measureComponent,
  buildCodeLines,
  inspectParam,
  layoutSummary,
}
