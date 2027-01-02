const { iconNames, lua, example } = require('./catalog')

// Every parameter, default, callback, and instance method below is verified
// against src/lua/*.lua. "defaultText" documents the real Lua behavior when
// the option is omitted — kept strictly separate from each component's example
// values in catalog.js.

const ICON_CHOICES = ['', ...iconNames]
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

const surfaceEditors = [
  { key: 'padding', label: '内边距', type: 'number', min: 0, max: 24 },
  { key: 'bg', label: '背景', type: 'select', options: ['bgFrame', 'bgToolbar', 'bgInput', 'accentSoft', 'transparent'] },
  { key: 'border', label: '边框', type: 'select', options: ['borderFrame', 'borderDropdown', 'borderSubtle', 'accentBorder', 'transparent'] },
  { key: 'borderSize', label: '边框粗细', type: 'number', min: 1, max: 4 },
  { key: 'corners', label: '四角装饰', type: 'boolean' },
]

const textColors = ['textPrimary', 'textSecondary', 'textMuted', 'textFaint', 'accent', 'accentBright', 'success', 'warning', 'danger']
const textStyles = Object.keys(require('../../src/tokens/theme.json').type)
const alignments = ['LEFT', 'CENTER', 'RIGHT']
const verticalAlignments = ['TOP', 'MIDDLE', 'BOTTOM']

const COMPONENT_DOCS = {
  Text: {
    signature: 'UI.createText(parent, opts)',
    apiName: 'UI.createText',
    defaultKey: 'text',
    art: 'window',
    note: '返回原生 FontString。切换样式时示例同步采用该样式的字号和颜色，也可以单独覆盖。需要换行时请留出足够的高度。',
    editors: [
      { key: 'text', label: '文字', type: 'text', maxLength: 120 },
      { key: 'style', label: '样式', type: 'select', options: textStyles },
      { key: 'size', label: '字号', type: 'number', min: 8, max: 32 },
      { key: 'color', label: '颜色', type: 'select', options: textColors },
      { key: 'align', label: '水平对齐', type: 'select', options: alignments },
      { key: 'valign', label: '垂直对齐', type: 'select', options: verticalAlignments },
      { key: 'w', label: '宽', type: 'number', min: 60, max: 440 },
      { key: 'h', label: '高', type: 'number', min: 16, max: 180 },
      { key: 'wrap', label: '自动换行', type: 'boolean' },
      { key: 'maxLines', label: '最多行数', type: 'number', min: 1, max: 8 },
      { key: 'spacing', label: '行间距', type: 'number', min: 0, max: 12 },
    ],
    items: [
      p('text', 'string', '""', '文字', '初始文字。', { defaultValue: '' }),
      p('style', 'string', '"control"', '文字样式', '从 UI.type 选择字号与默认颜色。', { choices: textStyles, defaultValue: 'control' }),
      p('size', 'number', '随样式', '字号', '显式指定时覆盖预设字号。'),
      p('color', 'string', '随样式', '颜色', '使用 UI.color 颜色名。', { choices: textColors }),
      p('align', 'string', '"LEFT"', '水平对齐', '相对文字区域对齐。', { choices: alignments, defaultValue: 'LEFT' }),
      p('valign', 'string', '"MIDDLE"', '垂直对齐', '相对文字区域对齐。', { choices: verticalAlignments, defaultValue: 'MIDDLE' }),
      p('w', 'number', 'nil', '宽度', '与高度同时传入时设置。', { dimension: 'w' }),
      p('h', 'number', 'nil', '高度', '也可通过 SetAllPoints 贴合父容器。', { dimension: 'h' }),
      p('wrap', 'boolean', 'false', '自动换行', '允许文字换行。', { defaultValue: false }),
      p('maxLines', 'number', 'nil', '最多行数', '限制自动换行后的显示行数。'),
      p('spacing', 'number', 'nil', '行间距', '多行文字之间的额外间距。'),
      p('x', 'number', 'nil', '水平偏移', '相对父级左上角向右。'),
      p('y', 'number', 'nil', '垂直偏移', '相对父级左上角向下。'),
      p('layer', 'string', '"OVERLAY"', '绘制层', '传入 CreateFontString 的绘制层。'),
      fn('SetText', '(text)', '更新文字', 'control:SetText("队伍已满")', '直接使用 FontString 方法。'),
    ],
  },

  Icon: {
    signature: 'UI.createIcon(parent, kind, opts)',
    apiName: 'UI.createIcon',
    defaultKey: 'kind',
    art: 'button',
    note: '图标名称是第二个参数。网页用 SVG 近似游戏绘制的线条图标，纹理图标使用同源素材。',
    editors: [
      { key: 'kind', label: '图标', type: 'select', options: iconNames },
      { key: 'size', label: '尺寸', type: 'number', min: 8, max: 64 },
      { key: 'color', label: '颜色', type: 'select', options: textColors },
    ],
    items: [
      p('kind', 'string', '必填', '图标名称', '在下方图标库选择，或直接传入名称。', { choices: iconNames }),
      p('size', 'number', '12', '边长', '宽高相等。', { defaultValue: 12, dimension: 'size', min: 8, max: 64 }),
      p('color', 'string', '"textMuted"', '颜色', '使用 UI.color 颜色名。', { defaultValue: 'textMuted', choices: textColors }),
      p('x', 'number', 'nil', '水平偏移', '相对父级左上角向右。'),
      p('y', 'number', 'nil', '垂直偏移', '相对父级左上角向下。'),
      p('point', 'string', 'nil', '锚点', '指定后使用 relTo、relPoint、ox 和 oy 定位，忽略 x、y。'),
      p('layer', 'string', '"OVERLAY"', '绘制层', '线条与纹理所在层。'),
      p('thickness', 'number', '随图标', '线宽', '适用于 chevron、check、close、list 和 search。'),
      fn('SetColor', '(color)', '更新颜色', 'control:SetColor("success")', '同时更新线条和纹理着色。'),
      fn('SetBusy', '(active, instant)', '旋转', 'control:SetBusy(true)', '仅 refresh 提供。传 false 平滑停转，第二个参数传 true 可立即复位。'),
      fn('SetDirection', '(dir)', '切换方向', 'control:SetDirection("up")', '仅对 chevron 生效，可传 up 或 down。'),
    ],
  },

  Button: {
    signature: 'UI.createButton(parent, opts)',
    apiName: 'UI.createButton',
    defaultKey: 'variant',
    art: 'button',
    showVariants: true,
    note: 'state = "disabled" 仅改变按钮的视觉外观；若要实际阻止鼠标点击，还需调用 control:SetControlEnabled(false)。',
    editors: [
      { key: 'label', label: '文字', type: 'text', maxLength: 20 },
      { key: 'icon', label: '图标', type: 'select', options: ICON_CHOICES },
      { key: 'iconOnly', label: '仅图标', type: 'boolean' },
      { key: 'variant', label: '样式', type: 'select', options: BUTTON_VARIANTS },
      { key: 'w', label: '宽', type: 'number', min: 20, max: 200 },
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
        min: 20,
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
      p('icon', 'string', 'nil', '图标名称', '可搭配内置图标。选择「无」显示纯文字，开启 iconOnly 仅显示图标。', {
        defaultValue: '',
        omitWhenDefault: true,
        choices: ICON_CHOICES,
        choiceLabels: { '': '无' },
      }),
      p('iconOnly', 'boolean', 'false', '仅图标', '图标居中，隐藏文字。建议宽高相同。', { defaultValue: false, boolToggle: true }),
      p('pulseOnClick', 'boolean', 'false', '点击旋转', '使用 refresh 图标时，示例默认开启短暂旋转。', { defaultValue: false, boolToggle: true }),
      fn('SetIconShown', '(shown)', '显隐图标', 'control:SetIconShown(false)', '重新排列图标与文字。'),
      p('pressFeedback', 'boolean', '自动', '按压反馈', '标准居中按钮在未传 onMouseDown 时默认启用。按下用 80 ms 下移 1 个 UI 单位，松开用 140 ms 回位。点击区域固定，传 false 可关闭。', {
        defaultValue: true,
        boolToggle: true,
      }),
      p('animate', 'boolean', 'true', '过渡动效', '移入和移出各用 160 ms，快速折返从当前显示色继续。传 false 关闭颜色过渡和按压位移。', {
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

  Checkbox: {
    signature: 'UI.createCheckbox(parent, opts)',
    apiName: 'UI.createCheckbox',
    defaultKey: 'variant',
    art: 'button',
    editors: [
      { key: 'variant', label: '外观', type: 'select', options: ['default', 'chip'] },
      { key: 'label', label: '文字', type: 'text', maxLength: 20 },
      { key: 'value', label: '初始勾选', type: 'boolean' },
      { key: 'w', label: '宽', type: 'number', min: 80, max: 260 },
      { key: 'h', label: '高', type: 'number', min: 20, max: 48 },
    ],
    items: [
      p('variant', 'string', '"default"', '外观', 'default 为左侧勾选框，chip 为带边框的筛选标签。两种外观都会自动切换选中状态。', { defaultValue: 'default', choices: ['default', 'chip'] }),
      p('label', 'string', '""', '选项文字', '筛选标签的勾选框位于文字右侧。', { defaultValue: '' }),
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
      p('animate', 'boolean', 'true', '勾选动效', '默认样式按下时缩放方框，chip 整体下压。传 false 关闭动效。', {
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

  Input: {
    signature: 'UI.createInput(parent, opts)',
    apiName: 'UI.createInput',
    liveFilterDemo: true,
    note: '搜索示例通过 onChange 筛选下方列表。将图标设为「无」并关闭清除按钮即可预览普通输入框。两项可以独立设置。',
    defaultKey: 'placeholder',
    art: 'search',
    editors: [
      { key: 'placeholder', label: '占位文字', type: 'text', maxLength: 24 },
      { key: 'icon', label: '左侧图标', type: 'select', options: ICON_CHOICES },
      { key: 'clearable', label: '清除按钮', type: 'boolean' },
      { key: 'fontSize', label: '字号', type: 'number', min: 9, max: 20 },
      { key: 'maxLetters', label: '字符上限', type: 'number', min: 1, max: 256 },
      { key: 'w', label: '宽', type: 'number', min: 120, max: 360 },
      { key: 'h', label: '高', type: 'number', min: 22, max: 44 },
    ],
    items: [
      p('placeholder', 'string', '""', '占位提示', '空值时显示。默认两侧各留 8，图标侧留 26，清除按钮侧留 24。', {
        defaultValue: '',
      }),
      p('icon', 'string', 'nil', '左侧图标', '可选任意内置图标，省略时不创建图标。', { choices: ICON_CHOICES, choiceLabels: { '': '无' }, defaultValue: '', omitWhenDefault: true }),
      p('clearable', 'boolean', 'false', '清除按钮', '有内容时显示。点击后清空并重新聚焦。', { defaultValue: false }),
      p('fontSize', 'number', '12', '文字字号', '输入文字与占位提示共用字号。', { defaultValue: 12 }),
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
      p('maxLetters', 'number', '128', '最大字符数', '限制原生 EditBox 可输入的字符数量。', { defaultValue: 128 }),
      p('animate', 'boolean', 'true', '边框过渡', '悬停与聚焦状态从当前边框色平滑过渡。', {
        defaultValue: true,
        omitWhenDefault: true,
        boolToggle: true,
      }),
      cb('onEscape', 'function', 'nil', '按 Esc 回调', '保留输入内容，先取消焦点，再调用 onEscape(edit)。'),
      cb('onSubmit', 'function', 'nil', '回车提交', '按 Enter 失焦后调用 onSubmit(text)。'),
      cb('onChange', 'function', 'nil', '文本变更', '每次文本变化时触发 onChange(text)。'),
      fn('SetFocus', '()', '聚焦', 'control:SetFocus()', '将焦点移到 control.edit。'),
      fn('ClearFocus', '()', '取消焦点', 'control:ClearFocus()', '结束编辑，保留文字。'),
      fn('GetValue', '()', '读取文本', 'local name = control:GetValue()', '获取输入框当前文本。'),
      fn('SetValue', '(text, silent)', '写入文本', 'control:SetValue("黑石深渊", true)', '写入文本；silent = true 不触发 onChange。'),
    ],
  },

  TextArea: {
    signature: 'UI.createTextArea(parent, opts)',
    apiName: 'UI.createTextArea',
    defaultKey: 'multiline',
    art: 'search',
    note: '与 Input 共用 GetValue、SetValue、SetFocus 和 ClearFocus。保留原生 EditBox 返回值，也可通过 control.edit 访问。multiline 省略时默认 false，会将粘贴的换行折叠为空格并在回车时失焦，以兼容单条聊天文本。',
    editors: [
      { key: 'placeholder', label: '占位文字', type: 'text', maxLength: 24 },
      { key: 'multiline', label: '允许换行', type: 'boolean' },
      { key: 'maxLetters', label: '字符上限', type: 'number', min: 1, max: 2000 },
      { key: 'maxBytes', label: '字节上限', type: 'number', min: 1, max: 8000 },
      { key: 'w', label: '宽', type: 'number', min: 180, max: 420 },
      { key: 'h', label: '高', type: 'number', min: 56, max: 180 },
    ],
    items: [
      p('value', 'string', '""', '初始文本', '初始化时静默写入。'),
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
      fn('GetValue', '()', '读取文本', 'local text = control:GetValue()', '获取规范化后的文本。'),
      fn('SetValue', '(text, silent)', '写入文本', 'control:SetValue("集合时间", true)', 'silent 为 true 时仍执行换行处理，不触发 onChange。'),
      fn('SetFocus', '()', '聚焦', 'control:SetFocus()', '将焦点移到编辑框。'),
      fn('GetText', '()', '读取内容', 'local note = control:GetText()', '调用原生 EditBox:GetText() 读取全部文本。'),
      fn('SetText', '(text)', '写入内容', 'control:SetText("晚八点集合")', '设置文本并触发占位提示同步。'),
      fn('ClearFocus', '()', '取消焦点', 'control:ClearFocus()', '退出编辑态并恢复边框颜色。'),
    ],
  },

  Dropdown: {
    signature: 'UI.createDropdown(parent, opts)',
    apiName: 'UI.createDropdown',
    note: '默认示例为单选列表。自定义弹层示例见本页下方。两种模式都支持 Esc 和外部点击收起。',
    defaultKey: 'value',
    art: 'search',
    editors: [
      { key: 'value', label: '选中项', type: 'number', min: 1, max: 4 },
      { key: 'w', label: '宽', type: 'number', min: 120, max: 320 },
      { key: 'h', label: '高', type: 'number', min: 22, max: 40 },
    ],
    items: [
      p('stack', 'table', 'nil', '浮层管理', '传入 UI.createOverlayStack(owner) 的返回值，让同一窗口内的浮层按次序关闭。'),
      p('closeOnEscape', 'boolean', 'true', 'Esc 关闭', '设为 false 可关闭该层的快捷键行为。'),
      p('closeOnOutside', 'boolean', 'true', '外部点击', '设为 false 以保留打开状态。'),
      p('items', 'table', '与 buildContent 二选一', '选项数组', '普通单选模式使用字符串列表。每行高 26，总高度为 #items * 26 + 8。'),
      p('menuWidth', 'number', '触发器宽度', '弹层宽度', '默认与触发器同宽，弹层相对触发器居中。'),
      p('menuHeight', 'number', '自定义模式必填', '弹层高度', '自定义内容需要指定正数高度。普通列表自动计算。'),
      cb('buildContent', 'function', 'nil', '构建自定义内容', 'buildContent(content, trigger) 仅在创建时调用一次。自行管理选择状态，使用 trigger:SetValue(text) 更新标题，trigger.menu:SetOpen(false) 收起。'),
      p('value', 'number', 'nil', '初始选中项', '从 1 开始的索引；省略或传 nil 时显示 placeholder。', {
        defaultValue: null,
        min: 1,
        max: 4,
      }),
      p('placeholder', 'string', '""', '空选占位', '未选中项（index 为 nil）时显示的提示文字。'),
      p('w', 'number', '180', '宽度', '默认弹层与触发器同宽，行项宽为弹层宽度减 8。', {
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
      fn('GetValue', '()', '读取选中索引', 'local idx = control:GetValue()', '仅单选模式提供，返回从 1 开始的索引或 nil。'),
      fn('Select', '(index, silent)', '切换或清空选中', 'control:Select(2, true)', '仅单选模式提供。选中指定索引，传 nil 清空；silent = true 不触发 onChange。'),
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
      p('stack', 'table', 'nil', '浮层管理', '传入 UI.createOverlayStack(owner) 的返回值，让同一窗口内的浮层按次序关闭。'),
      p('closeOnEscape', 'boolean', 'true', 'Esc 关闭', '设为 false 可关闭该层的快捷键行为。'),
      p('closeOnOutside', 'boolean', 'true', '外部点击', '设为 false 以保留打开状态。'),
      p('minW', 'number', '176', '最小宽度', '菜单最小外框宽度，短标题和短操作名仍不窄于此值。'),
      p('maxW', 'number', '264', '最大宽度', '长标题（最多 2 行折行）与长选项宽度受此上限约束。'),
      p('rowH', 'number', '28', '行高', '每条菜单操作按钮的高度。'),
      p('padX', 'number', '12', '水平内边距', '标题与操作行的左右留白。'),
      p('padTop', 'number', '8', '顶部内边距', '标题上方留白。'),
      p('padBottom', 'number', '4', '底部内边距', '最后一项下方留白。'),
      p('edge', 'number', '6', '安全边距', '靠边翻转与钳制时相对父容器边缘的最小距离。'),
      p('colorMotion', 'string | false', '"row"', '行颜色动效', '默认用 160 ms 渐变背景和文字。显式传 "row" 时附注也参与渐变，传 false 关闭行颜色过渡。'),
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
    defaultKey: 'padding',
    art: 'window',
    note: '遮罩只覆盖 parent。传入 UIParent 可覆盖全屏。把任意控件放入 control.body，关闭按钮由示例添加。确认操作的写法见组合示例。',
    editors: [
      { key: 'w', label: '宽', type: 'number', min: 160, max: 520 },
      { key: 'h', label: '高', type: 'number', min: 88, max: 260 },
      ...surfaceEditors,
      { key: 'closeOnEscape', label: 'Esc 关闭', type: 'boolean' },
      { key: 'closeOnBackdrop', label: '点击遮罩关闭', type: 'boolean' },
    ],
    items: [
      p('stack', 'table', 'nil', '浮层管理', '传入 UI.createOverlayStack(owner) 的返回值，让同一窗口内的浮层按次序关闭。'),
      p('w', 'number', '312', '卡片宽度', '卡片水平居中。', { defaultValue: 312, dimension: 'w' }),
      p('h', 'number', '136', '卡片高度', '卡片垂直居中。', { defaultValue: 136, dimension: 'h' }),
      p('padding', 'number', '12', '内边距', 'control.body 与卡片四边的距离。', { defaultValue: 12 }),
      p('bg', 'string', '"bgFrame"', '背景颜色', '使用 UI.color 中的颜色名，可选 transparent。', { defaultValue: 'bgFrame' }),
      p('border', 'string', '"borderDropdown"', '边框颜色', '使用 transparent 隐藏边框。', { defaultValue: 'borderDropdown' }),
      p('borderSize', 'number', '1', '边框粗细', '边框向内绘制，不影响内边距。', { defaultValue: 1 }),
      p('corners', 'boolean', 'true', '四角装饰', '传 false 隐藏四角短线。', { defaultValue: true }),
      p('cornerColor', 'string', '"borderCorner"', '装饰颜色', '四角短线的颜色名。'),
      p('cornerLen', 'number', '4', '装饰长度', '每条短线的长度。'),
      p('closeOnEscape', 'boolean', 'true', 'Esc 关闭', '仅在非战斗状态绑定。', { defaultValue: true }),
      p('closeOnBackdrop', 'boolean', 'false', '点击遮罩关闭', '启用后左键点击卡片外的遮罩可关闭。', { defaultValue: false }),
      fn('Open', '()', '打开对话框', 'control:Open()', '初始隐藏。可在退场期间重新打开。'),
      fn('IsOpen', '()', '查询状态', 'control:IsOpen()', '开始关闭时即返回 false。'),
      fn('Close', '()', '关闭对话框', 'control:Close()', '仅在本次调用开始关闭时返回 true，可用作防止重复提交的条件。'),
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

  Surface: {
    signature: 'UI.createSurface(parent, opts)',
    apiName: 'UI.createSurface',
    defaultKey: 'bg',
    art: 'window',
    note: '设置 padding 后，把子控件放在 control.content 中。省略 padding 时直接使用 control。示例文字是独立添加的子控件。',
    editors: [
      { key: 'w', label: '宽', type: 'number', min: 60, max: 440 },
      { key: 'h', label: '高', type: 'number', min: 24, max: 180 },
      ...surfaceEditors,
    ],
    items: [
      p('padding', 'number', 'nil', '内容内边距', '传入数值时创建 control.content，四边各缩进指定距离。传 0 时内容区铺满容器。'),
      fn('Layout', '()', '重算内容区', 'control:Layout()', '仅设置 padding 后可用。改变容器尺寸后调用，更新内容区的位置和大小。'),
      p('bg', 'string', 'nil', '背景颜色', '使用 UI.color 中的颜色名。省略时不创建背景。'),
      p('border', 'string', 'nil', '边框颜色', '省略时不创建边框。选用 transparent 可保留边框供后续换色。'),
      p('borderSize', 'number', '1', '边框粗细', '边框向容器内侧绘制，默认使用 UI.size.border。', { defaultValue: 1 }),
      p('corners', 'boolean', 'false', '四角装饰', '在四角绘制短线，可独立于边框开启。', { defaultValue: false }),
      p('cornerColor', 'string', '"borderCorner"', '装饰颜色', '四角短线的颜色名。'),
      p('cornerLen', 'number', '4', '装饰长度', '每条短线的长度，粗细为 1。'),
      p('w', 'number', 'nil', '宽度', '同时传入 w 和 h 才会设置尺寸。', { dimension: 'w' }),
      p('h', 'number', 'nil', '高度', '也可在创建后用锚点确定尺寸。', { dimension: 'h' }),
      p('x', 'number', 'nil', '水平偏移', '相对父级左上角向右偏移。省略 x 和 y 时不设置锚点。'),
      p('y', 'number', 'nil', '垂直偏移', '向下为正。只传一个坐标时另一个按 0 处理。'),
      p('kind', 'string', '"Frame"', '帧类型', '传给 CreateFrame 的类型，例如 Button。'),
      p('name', 'string', 'nil', '全局帧名', '默认匿名，指定时应确保名称唯一。'),
      fn('SetSurface', '(bgToken, borderToken)', '更换颜色', 'control:SetSurface("bgToolbar", "accentBorder")', '只修改已有的背景和边框。传 nil 保留对应颜色。'),
    ],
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

  Window: {
    signature: 'UI.createWindow(parent, opts)',
    apiName: 'UI.createWindow',
    defaultKey: 'padding',
    art: 'window',
    note: '窗口不预留标题栏。示例用 BindDrag 绑定内容区，并用独立按钮调用 Close。需要标题栏时，在 win.body 中创建 Header，再将它设为拖动区域。',
    editors: [
      { key: 'w', label: '宽', type: 'number', min: 240, max: 520 },
      { key: 'h', label: '高', type: 'number', min: 110, max: 260 },
      ...surfaceEditors,
      { key: 'movable', label: '允许拖动', type: 'boolean' },
    ],
    items: [
      p('padding', 'number', '1', '内边距', 'win.body 与窗口四边的距离。传 0 可铺满窗口。改变窗口尺寸时内容区自动更新。', { defaultValue: 1 }),
      p('w', 'number', '600', '窗口宽度', '也可用 width。内容区宽度为 w - 2 × padding。', { dimension: 'w' }),
      p('h', 'number', '420', '窗口高度', '也可用 height。内容区高度为 h - 2 × padding。', { dimension: 'h' }),
      p('bg', 'string', '"bgFrame"', '背景颜色', '使用 UI.color 中的颜色名，可选 transparent。', { defaultValue: 'bgFrame' }),
      p('border', 'string', '"borderFrame"', '边框颜色', '使用 transparent 隐藏边框。', { defaultValue: 'borderFrame' }),
      p('borderSize', 'number', '1', '边框粗细', '边框向内绘制，不影响内边距。', { defaultValue: 1 }),
      p('corners', 'boolean', 'true', '四角装饰', '传 false 隐藏四角短线。', { defaultValue: true }),
      p('cornerColor', 'string', '"borderCorner"', '装饰颜色', '四角短线的颜色名。'),
      p('cornerLen', 'number', '4', '装饰长度', '每条短线的长度。'),
      p('x', 'number', '0', '水平偏移', '相对父级中心向右偏移。'),
      p('y', 'number', '0', '垂直偏移', '相对父级中心向下偏移。'),
      p('name', 'string', 'nil', '全局帧名', '传入全局唯一名称后注册到 UISpecialFrames，可按 Esc 关闭。'),
      p('movable', 'boolean', 'true', '允许拖动', '传 false 禁用拖动。开启后仍需指定拖动区域。', { defaultValue: true }),
      fn('BindDrag', '(handle)', '绑定拖动区域', 'control:BindDrag(control.body)', '传入内容区或自定义标题栏，用鼠标左键拖动窗口。每个区域绑定一次。'),
      fn('Close', '()', '关闭窗口', 'control:Close()', '播放退场动效后隐藏窗口。调用 Show() 重新打开。'),
    ],
  },

  Bar: {
    signature: 'UI.createBar(parent, opts)',
    apiName: 'UI.createBar',
    defaultKey: 'leftWidth',
    art: 'window',
    note: '示例分别在 left、center、right 放入搜索框、统计和刷新按钮。底栏可改用 bgFooter，向左右两侧添加文字，调用文字控件的 SetText 更新状态。',
    editors: [
      { key: 'w', label: '宽', type: 'number', min: 340, max: 460 },
      { key: 'h', label: '高', type: 'number', min: 32, max: 64 },
      { key: 'leftWidth', label: '左侧宽度', type: 'number', min: 120, max: 180 },
      { key: 'rightWidth', label: '右侧宽度', type: 'number', min: 48, max: 76 },
      { key: 'padding', label: '左右留白', type: 'number', min: 0, max: 12 },
      { key: 'bg', label: '背景', type: 'select', options: ['bgToolbar', 'bgFooter', 'bgTitlebar', 'bgFrame', 'transparent'] },
    ],
    items: [
      p('leftWidth', 'number', '自动 (52%)', '左侧宽度', '扣除左右留白和两处间距后，默认取可用宽度的 52%。'),
      p('rightWidth', 'number', '自动 (32%)', '右侧宽度', '默认取可用宽度的 32%。中间区域使用剩余宽度。'),
      p('padding', 'number', '8', '左右留白', '只影响两端。区域之间的间距由 UI.layout.gap 决定。', { defaultValue: 8 }),
      p('bg', 'string', '"bgToolbar"', '背景颜色', '选择 UI.color 中的颜色名。', { defaultValue: 'bgToolbar' }),
      p('w', 'number', '父级宽度', '宽度', '省略时使用创建时的 parent:GetWidth()。', { dimension: 'w' }),
      p('h', 'number', '40', '高度', '默认取 UI.layout.bar。三个区域均占满高度。', { dimension: 'h', defaultValue: 40 }),
      p('x', 'number', '0', '水平偏移', '相对父级左上角向右偏移。'),
      p('y', 'number', '0', '垂直偏移', '相对父级左上角向下偏移。'),
      fn('Layout', '()', '更新区域尺寸', 'control:Layout()', '调整尺寸后调用。固定宽度的子控件由插件自行调整。'),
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
      fn('SetOnChange', '(callback)', '设置切换回调', 'control:SetOnChange(fn)', '创建后补绑或替换切换回调。'),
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
      cb('key', 'function', '记录本身', '行标识', 'key(item, index) 返回稳定的记录 ID，适合会原地更新的数据。'),
      cb('onReset', 'function', 'nil', '回收行', '复用行更换记录前执行 onReset(row, oldItem, oldIndex)，可清理悬停提示。'),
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
      p('animate', 'boolean', 'true', '行与滚动条过渡', '悬停和选中时平滑变色。复用行时立即重置，拖动始终跟手。', {
        defaultValue: true,
        omitWhenDefault: true,
        boolToggle: true,
      }),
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
      p('animate', 'boolean', 'true', '表头动效', '控制表头、数据行和滚动条的颜色过渡以及排序箭头翻转。', {
        defaultValue: true,
        omitWhenDefault: true,
        boolToggle: true,
      }),
      cb('onSelect', 'function', 'nil', '行选中回调', '点击数据行后调用 onSelect(row, index)。'),
      fn('SetItems', '(items)', '更新表格数据', 'control:SetItems(rows)', '替换全部行；若已激活排序列会自动重新按当前方向排序。'),
      fn('Sort', '(columnIndex)', '按列排序', 'control:Sort(2)', '按第 N 列排序并切换升降序，同时按记录身份保留当前选中行。'),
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
  if (id === 'Tabs') return { w: (o.width || 88) * (o.items?.length || 3) + 4, h: o.h || 28 }
  if (id === 'Sidebar') return { w: o.w || 152, h: (o.items?.length || 3) * 30 }
  if (id === 'Tooltip') return { w: 108, h: 28, note: '触发按钮 108 × 28，提示框默认最小宽 180' }
  if (id === 'ContextMenu') return { w: 176, h: 28, note: '触发按钮 176 × 28，菜单最小宽 176' }
  if (id === 'MinimapButton') return { w: 30, h: 30 }

  if (o.size && !o.w) return { w: o.size, h: o.size }
  return { w: o.w || 120, h: o.h || 28 }
}

// Build annotated Lua lines directly from catalog.example() so the interactive
// code viewer and the Lua-tested examples share one source of truth.
function buildCodeLines(entry, mode = 'full') {
  const [id] = entry
  const fullSource = example(entry)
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
    if (id === 'Icon' && text.includes('UI.createIcon(')) {
      field = 'kind'
    } else if (assignMatch && knownKeys.has(assignMatch[1])) {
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

  const effective = { ...o }
  if (id === 'Button' && effective.pressFeedback === undefined) {
    effective.pressFeedback = true
  }
  if (id === 'Button' && effective.icon === 'refresh' && effective.pulseOnClick === undefined) {
    effective.pulseOnClick = true
  }
  if (['ClassIcon', 'RoleIcon'].includes(id) && effective.interactive === undefined) {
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

module.exports = {
  COMPONENT_DOCS,
  ICON_CHOICES,
  BUTTON_VARIANTS,
  BUTTON_STATES,
  VARIANT_NOTES,
  measureComponent,
  buildCodeLines,
  inspectParam,
}
