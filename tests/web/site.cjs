// Run with npm run build first. This checks the actual prerendered HTML.
const fs = require('node:fs')
const assert = require('node:assert/strict')
const { catalog, entries, iconMap, iconNames, example } = require('../../website/lib/catalog')
const { COMPONENT_DOCS, buildCodeLines, inspectParam } = require('../../website/lib/docs')

const dest = '.next/server/app/'
const routes = JSON.parse(fs.readFileSync('.next/prerender-manifest.json')).routes
const componentRoutes = Object.keys(routes).filter((path) => path.startsWith('/components/'))
assert.equal(componentRoutes.length, catalog.length)

function verify(path, text) {
  const file = dest + (path === '/' ? 'index' : path.slice(1)) + '.html'
  const source = fs.readFileSync(file, 'utf8').replaceAll('<!-- -->', '')
  const canonical = source.match(/rel="canonical" href="([^"]+)"/)?.[1]
  assert.equal(new URL(canonical).href, 'https://wow-ui.soaring-labs.com' + path)
  assert(source.includes(text), path + ' missing ' + text)
  assert(!source.includes('NEXT_HTTP_ERROR_FALLBACK;404</title>'))
  assert(!source.includes('soaring-ui-review.html'), path + ' leaked concept file')
  assert(!source.includes('ruler-detail-concept.html'), path + ' leaked concept file')
  return source
}

function groupIds(title) {
  const start = entries.findIndex(([id]) => id === title)
  assert(start >= 0)
  const items = []
  for (const entry of entries.slice(start + 1)) {
    if (entry.length === 1) break
    items.push(entry[0])
  }
  return items
}
assert.deepEqual(groupIds('基础控件'), ['Text', 'Icon', 'Button', 'Checkbox', 'Switch', 'Slider'])
assert.deepEqual(groupIds('输入与选择'), ['Input', 'TextArea', 'Dropdown'])
assert.deepEqual(groupIds('反馈与浮层'), ['Tooltip', 'ContextMenu', 'Dialog', 'Toast'])
assert.deepEqual(groupIds('数据展示'), ['ListView', 'Table'])
assert.deepEqual(groupIds('布局'), ['Surface', 'Window', 'Bar', 'Header'])
assert.deepEqual(groupIds('导航'), ['Tabs', 'Sidebar'])

// Verify new overview homepage (no longer defaulting to Button detail)
const home = verify('/', '<h1>魔兽世界插件的 Lua 组件库</h1>')
assert(home.includes('活动手册'), '/ missing hero Activity Manual')
assert(home.includes('创建队伍'), '/ missing primary CTA')
assert(!home.includes('/sui Button'), '/ should render overview, not Button detail')
for (const navHref of ['/', '/components/button', '/start', '/foundation', '/showcase', '/patterns']) {
  assert(home.includes('href="' + navHref + '"'), '/ missing nav link ' + navHref)
}
for (const plate of ['plate-button.svg', 'plate-search.svg', 'plate-window.svg']) {
  assert(home.includes('/art/' + plate), '/ missing plate ' + plate)
}

// Verify all prerendered component pages
for (const entry of catalog) {
  const [id, name] = entry
  const path = componentRoutes.find(
    (route) => route.replace('/components/', '').replaceAll('-', '') === id.toLowerCase(),
  )
  assert(path, id)
  assert(home.includes('href="' + path + '"'), '/ missing component link ' + path)
  const html = verify(path, '/sui ' + id)
  assert(!html.includes('<select'), path + ' uses a native select')
  assert(html.includes('<h1>' + name), path + ' missing h1')
  assert(html.includes('class="sample"'), path + ' missing game preview sample')
  assert(html.includes('sui-surface'), path + ' missing game surface isolation')
  assert(html.includes('data-lua-source="true"'), path + ' missing copyable Lua code block')
  assert(html.includes('完整示例') && html.includes('核心调用'), path + ' missing code mode tabs')
  assert(html.includes('复制代码'), path + ' missing copy button')
  assert(html.includes('API 参考'), path + ' missing API reference')
  assert(html.includes('标尺') && html.includes('网格'), path + ' missing ruler/grid controls')
  assert(html.includes('重置'), path + ' missing reset control')
  assert.doesNotMatch(html, /游戏截图|并排对照|叠加对照|导入截图|type="file"|预览模式/, path)

  const doc = COMPONENT_DOCS[id]
  assert(doc && doc.items.length > 0, id + ' missing Lua-verified docs')
  assert(html.includes(doc.apiName), path + ' missing API heading ' + doc.apiName)

  const { raw, lines } = buildCodeLines(entry)
  assert.equal(raw, example(entry), id + ' copy source must match the Gallery example')
  assert.equal(lines.map((line) => line.text).join('\n'), raw)
  for (const { field } of lines) {
    if (field) assert(doc.items.some((item) => item.key === field), id + '.' + field)
  }

  if (id === 'Button') {
    const restored = { ...entry[3] }
    for (const [key, initial, fallback] of [
      ['variant', 'primary', 'secondary'],
      ['w', 112, 60],
      ['h', 28, 24],
    ]) {
      const item = doc.items.find((item) => item.key === key)
      assert.equal(item.defaultValue, fallback)
      const current = inspectParam(id, item, entry[3])
      assert.equal(current.currentText, String(initial))
      assert(current.canRevert)
      restored[key] = fallback
      assert(!inspectParam(id, item, restored).differsFromDefault)
      assert(lines.some((line) => line.field === key))
    }
    const call = buildCodeLines([id, name, entry[2], restored, entry[4]], 'call').raw
    assert(!call.includes('local UI ='))
    assert(call.includes('UI.createButton('))
    assert(!/variant = "primary"|w = 112|h = 28/.test(call))

    assert.equal(html.match(/role="combobox"/g)?.length, 3, path)
    assert(html.includes('仅图标'))
    assert(html.includes('secondary') && html.includes('primary'), path + ' missing variant defaults')
    assert(html.includes('SetControlEnabled'), path + ' missing SetControlEnabled note')
  }
  if (id === 'Bar') {
    assert(html.includes('class="strip-bar"'))
    for (const slot of ['left', 'center', 'right']) assert(raw.includes('control.' + slot))
  }
  if (id === 'Window') {
    assert(html.includes('class="window-body"') && !html.includes('class="window-bar"'))
    assert(raw.includes('control:BindDrag(control.body)') && raw.includes('control:Close()'))
    assert(!raw.includes('title ='))
  }
  if (id === 'Icon') {
    assert(html.includes('doc-icon-grid'))
    for (const name of iconNames) assert(html.includes(name), name)
    assert(raw.includes('UI.createIcon(parent, "gearSix", {'))
    assert(lines.some((line) => line.field === 'kind'))
  }
  if (id === 'Checkbox') assert(html.includes('chip') && raw.includes('onChange'))
  if (id === 'Dialog') {
    assert(raw.includes('control.body') && raw.includes('control:Open()') && !raw.includes('onConfirm'))
    assert(html.includes('closeOnBackdrop') && html.includes('closeOnEscape'))
  }
  if (id === 'Icon') assert(html.includes('SetBusy'))
  if (['Dropdown','ContextMenu'].includes(id)) assert(html.includes('UI.createPopover'))
  if (id === 'Dropdown') {
    assert(html.includes('自定义弹层') && html.includes('UI.createSelectTrigger') && html.includes('buildContent'))
  }
  if (id === 'TextArea') assert(doc.items.some((item) => item.key === 'SetValue'))
  if (id === 'Input') {
    assert(raw.includes('icon = "search"') && raw.includes('clearable = true'))
    assert(html.includes('列表筛选联动'), path + ' missing Input live filter demo')
  }
  if (['Tooltip', 'ContextMenu', 'MinimapButton'].includes(id)) {
    assert(html.includes('doc-catalog-row'), path + ' missing API catalog entries')
  }
}

// Verify all 4 guide pages
const version = fs.readFileSync('../VERSION', 'utf8').trim()
const start = verify('/start', '<h1>接入指南')
assert(start.includes('/suistart') && start.includes('SoaringUI.lock'))
const configMatch = start.match(/<span>MyAddon\/SoaringUI\.json<\/span>[\s\S]*?<pre>([\s\S]*?)<\/pre>/)
assert(configMatch, '/start missing MyAddon/SoaringUI.json example')
const configJson = JSON.parse(configMatch[1].replaceAll('&quot;', '"'))
assert.deepEqual(configJson, { version, components: ['Window', 'Header', 'Input'] })
assert(start.includes('dist/SoaringUIGallery-' + version + '.zip'), '/start missing Gallery ZIP version')
const releases = 'https://github.com/SoaringLabs/SoaringUI/releases'
assert(start.includes(`href="${releases}/download/v${version}/SoaringUI-Source-${version}.zip"`), '/start missing source download')
assert(start.includes(`href="${releases}/tag/v${version}"`), '/start missing release notes')
for (const cmd of [
  'python3 scripts/build.py --runtime-only',
  'python3 scripts/embed.py examples/SoaringStarter',
  'python3 scripts/build.py --config ../MyAddon/SoaringUI.json --output dist/custom/MyAddon.zip',
  'python3 scripts/embed.py ../MyAddon --library dist/custom/MyAddon.zip --pin',
]) {
  assert(start.includes(cmd), '/start missing command: ' + cmd)
}
for (const cmd of ['init ../MyAddon --starter', 'build ../MyAddon --pin', 'check ../MyAddon', 'upgrade ../MyAddon --dry-run']) {
  assert(start.includes('python3 scripts/soaringui.py ' + cmd))
}
assert(home.includes('rel="icon"') && home.includes('/icon.svg'))
const patterns = verify('/patterns', '<h1>交互范例')
const catalogPage = verify('/components/button', '/sui Button')
for (const name of ['OverlayStack', 'Drawer', 'transition', 'Scrollbar', 'RowPool']) {
  const method = name === 'transition' ? 'UI.transition' : 'UI.create' + name
  assert(patterns.includes('<code>' + method + '</code>'), 'missing API heading for ' + method)
  assert(patterns.includes('id="' + name + '"'), name)
  assert(catalogPage.includes('href="/patterns#' + name + '"'), 'missing search result for ' + name)
}
const snippets = [...patterns.matchAll(/<pre>([\s\S]*?)<\/pre>/g)].map(([,text]) =>
  text.replaceAll('&quot;', '"').replaceAll('&#x27;', "'").replaceAll('&lt;', '<')
    .replaceAll('&gt;', '>').replaceAll('&amp;', '&'))
for (const id of ['Layers','Rows']) {
  assert(patterns.includes('/sui ' + id))
  for (const ext of ['lua','json']) {
    const path = '../examples/patterns/' + id + '.' + ext
    assert(snippets.includes(fs.readFileSync(path,'utf8')), path + ' diverged from the site')
  }
}
const foundation = verify('/foundation', '<h1>设计规范')
assert(foundation.includes('区分展示站样式与游戏内主题') && foundation.includes('动效引擎曲线'))
const showcase = verify('/showcase', '<h1>插件案例')
assert(foundation.includes('UI.addDivider') && foundation.includes('id="divider"'))
assert(showcase.includes('id="status"') && showcase.includes('id="confirmation"'))
assert(showcase.includes('dialog:Close()') && showcase.includes('setStatus'))
assert(showcase.includes('id="settings"') && showcase.includes('id="empty-state"'))
assert(showcase.includes('id="section"') && showcase.includes('href="/components/bar"'))
assert(showcase.includes('活动手册') && showcase.includes('网页模拟与游戏实际效果的差异'))

// Verify all local static icons and art assets
for (const icon of Object.values(iconMap)) {
  assert(fs.existsSync('public/icons/' + icon + '.png'), 'missing icon ' + icon)
}
for (const art of ['landscape.jpg', 'plate-button.svg', 'plate-search.svg', 'plate-window.svg']) {
  assert(fs.existsSync('public/art/' + art), 'missing art ' + art)
}

console.log(
  'PASS overview homepage, ' +
    catalog.length +
    ' prerendered component pages, 4 guides, local icons & art assets',
)
