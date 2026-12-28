// The web renderer and the Lua example generator consume the same presets.
const metrics = require('../../src/tokens/theme.json').layout
const presets = {
  AppWindow: ['组合窗口', '活动手册', true, true],
  StandardWindow: ['标准插件窗口', '活动手册', false, false],
  SidebarWindow: ['侧边导航窗口', '活动分类', true, false],
  DataWindow: ['数据列表窗口', '队伍列表', false, true],
  SettingsWindow: ['设置窗口', '偏好设置', false, false],
}
const layouts = Object.entries(presets).map(([id, [name, title, sidebar, toolbar]]) => [
  id,
  name,
  '自由开关各区域，调整侧栏位置与工具栏跨度。下方 Lua 代码会同步更新。',
  {
    w: 456,
    h: 208,
    title,
    header: true,
    toolbar,
    sidebar,
    footer: true,
    right: false,
    fullToolbar: id !== 'SidebarWindow',
  },
])
const isLayout = (id) => Object.hasOwn(presets, id)
const groups = ['地下城', '团队副本', '我的收藏']
const activities = [
  ['黑石深渊', '通灵学院', '斯坦索姆', '厄运之槌', '黑石塔'],
  ['熔火之心', '黑翼之巢', '安其拉神殿'],
  ['通灵学院', '黑翼之巢'],
]
const columns = ['队伍', '人数', '等级']
const teams = [
  ['霜语', 4, 60],
  ['暮光', 2, 55],
  ['晨星', 3, 58],
  ['星落', 5, 56],
]
const preferences = [
  ['显示小地图按钮', '自动刷新'],
  ['队伍邀请提示', '掉落提醒'],
]
function layoutOptions(id, o) {
  const settings = id === 'SettingsWindow'
  const data = id === 'DataWindow'
  const order = [
    'header',
    'footer',
    ...(o.fullToolbar ? ['toolbar', 'sidebar'] : ['sidebar', 'toolbar']),
  ]
  const config = { w: o.w, h: o.h, order: order.filter((key) => o[key]) }
  if (o.header) config.header = { title: o.title, logo: true, leftWidth: 148 }
  if (o.footer) config.footer = { rightText: 'SoaringUI' }
  if (o.toolbar) config.toolbar = { leftWidth: 160 }
  if (o.sidebar)
    config.sidebar = {
      edge: o.right ? 'right' : 'left',
      items: settings ? ['通用', '通知'] : data ? ['全部', '满员', '招募中'] : groups,
    }
  return config
}
function layoutSource(id, o, lua, skeleton = false) {
  const config = layoutOptions(id, o)
  const lines = Object.entries(config).map(([k, v]) => '    ' + k + ' = ' + lua(v) + ',')
  const code = [
    'local control = UI.createAppWindow(parent, {',
    ...lines,
    '})',
    'local body = control.content',
  ]
  if (skeleton) return code.join('\n') + '\n-- 在 body 内创建插件自己的内容'
  code.push(
    'local gap = UI.layout.padding',
    'local w, h = body:GetWidth() - 2*gap, body:GetHeight() - 2*gap',
  )
  const settings = id === 'SettingsWindow',
    data = id === 'DataWindow'
  if (settings) {
    code.push(
      'local labels = ' + lua(preferences),
      'local panels = {}',
      'for i, names in ipairs(labels) do',
      '    panels[i] = UI.createSettingsPanel(body, { x=gap, y=gap, w=w, items=names, values={true,false} })',
      'end',
    )
  } else if (data) {
    code.push(
      'local records = ' + lua(teams),
      'local view = UI.createTable(body, { x=gap, y=gap, w=w, h=h, columns=' +
        lua(columns) +
        ', items={} })',
    )
  } else {
    code.push(
      'local pages = ' + lua(activities),
      'local view = UI.createListView(body, { x=gap, y=gap, w=w, h=h, items={} })',
    )
  }
  code.push('local page, query = 1, ""', 'local function refresh()')
  if (settings) {
    code.push(
      '    for i, panel in ipairs(panels) do panel:SetShown(i==page) end',
      '    local count = 0',
      '    for i, button in ipairs(panels[page].controls) do',
      '        local match = labels[page][i]:find(query,1,true) ~= nil',
      '        button:SetShown(match)',
      '        if match then',
      '            button:SetPoint("TOPLEFT",12,-8-count*32)',
      '            count = count+1',
      '        end',
      '    end',
    )
  } else {
    code.push(
      '    local rows = {}',
      data ? '    for _, row in ipairs(records) do' : '    for _, row in ipairs(pages[page]) do',
      data
        ? '        local match = (page==1 or (page==2 and row[2]==5) or (page==3 and row[2]<5)) and row[1]:find(query,1,true)'
        : '        local match = row:find(query,1,true)',
      '        if match then rows[#rows+1] = row end',
      '    end',
      '    view:SetItems(rows)',
      '    local count = #rows',
    )
  }
  if (o.footer) code.push('    control.footer:SetLeftText("共 "..count.." 项")')
  code.push('end')
  if (o.sidebar) code.push('control.sidebar:SetOnChange(function(i) page=i; refresh() end)')
  if (o.toolbar)
    code.push(
      'control.search = UI.createSearchBox(control.toolbar.left, { x=0, y=7, w=160, h=26, placeholder="搜索…",',
      '    onChange=function(text) query=text; refresh() end,',
      '})',
    )
  code.push('refresh()')
  return code.join('\n')
}
// Dock from the outside in. CSS offsets deliberately omit the window's own
// border. The browser automatically recomputes the centre when width changes.
const edges = { header: 'top', footer: 'bottom', toolbar: 'top', sidebar: 'left' }
function dockStyles(config) {
  const remaining = { top: 0, right: 0, bottom: 0, left: 0 }
  const result = {}
  for (const key of new Set([...(config.order || []), ...Object.keys(edges)])) {
    const builtin = Object.hasOwn(edges, key)
    const spec = builtin ? config[key] : config.docks?.[key]
    if (!builtin && (!spec || key === 'content')) throw new Error('Unknown custom dock ' + key)
    if (!spec || spec.visible === false) continue
    const edge = spec.edge || edges[key]
    const side = edge === 'left' || edge === 'right'
    const n = (side ? spec.width || spec.w : spec.height || spec.h) || spec.size || metrics[key]
    if (!Object.hasOwn(remaining, edge) || !(n > 0)) throw new Error('Invalid dock ' + key)
    const { top, left, right, bottom } = remaining
    result[key] = side
      ? { top, bottom, [edge]: remaining[edge], width: n }
      : { left, right, [edge]: remaining[edge], height: n }
    remaining[edge] += n
  }
  for (const key of Object.keys(config.docks || {})) {
    if (!config.order?.includes(key) || Object.hasOwn(edges, key))
      throw new Error('Include custom dock in order: ' + key)
  }
  result.content = remaining
  return result
}

module.exports = {
  dockStyles,
  layouts,
  isLayout,
  layoutOptions,
  layoutSource,
  metrics,
  activities,
  columns,
  teams,
  preferences,
}
