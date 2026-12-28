// Run with npm run build first. This checks the actual prerendered HTML.
const fs = require('node:fs')
const assert = require('node:assert/strict')
const { catalog, iconMap, example } = require('../../website/lib/catalog')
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

// Verify new overview homepage (no longer defaulting to Button detail)
const home = verify('/', '<h1>魔兽世界插件的 Lua 组件库</h1>')
assert(home.includes('活动手册'), '/ missing hero Activity Manual')
assert(home.includes('创建队伍'), '/ missing primary CTA')
assert(!home.includes('/sui Button'), '/ should render overview, not Button detail')
for (const navHref of ['/', '/components/button', '/start', '/foundation', '/showcase']) {
  assert(home.includes('href="' + navHref + '"'), '/ missing nav link ' + navHref)
}
for (const plate of ['plate-button.svg', 'plate-search.svg', 'plate-window.svg']) {
  assert(home.includes('/art/' + plate), '/ missing plate ' + plate)
}

// Verify all 42 prerendered component pages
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

    assert.equal(html.match(/role="combobox"/g)?.length, 2, path)
    assert(html.includes('secondary') && html.includes('primary'), path + ' missing variant defaults')
    assert(html.includes('SetControlEnabled'), path + ' missing SetControlEnabled note')
  }
  if (id === 'IconButton') {
    assert.equal(html.match(/role="combobox"/g)?.length, 3, path)
  }
  if (id === 'SearchBox') {
    assert(html.includes('列表筛选联动'), path + ' missing SearchBox live filter demo')
  }
  if (['AppWindow', 'StandardWindow', 'SidebarWindow', 'DataWindow', 'SettingsWindow'].includes(id)) {
    assert(html.includes('仅窗口骨架'), path + ' missing skeleton toggle')
  }
  if (['Tooltip', 'ContextMenu', 'MinimapButton'].includes(id)) {
    assert(html.includes('doc-catalog-row'), path + ' missing API catalog entries')
  }
}

// Verify all 3 guide pages
const start = verify('/start', '<h1>接入指南')
assert(start.includes('/suistart') && start.includes('SoaringUI.lock'))
const foundation = verify('/foundation', '<h1>设计规范')
assert(foundation.includes('区分展示站样式与游戏内主题') && foundation.includes('动效引擎曲线'))
const showcase = verify('/showcase', '<h1>插件案例')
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
    ' prerendered component pages, 3 guides, local icons & art assets',
)
