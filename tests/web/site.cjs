// Run with npm run build first. This checks the actual prerendered HTML.
const fs = require('node:fs')
const assert = require('node:assert/strict')
const { catalog, iconMap } = require('../../website/lib/catalog')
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
  return source
}
const home = verify('/', '/sui Button')
assert(home.includes('WoW Addon UI /'))
for (const [id, name] of catalog) {
  const path = componentRoutes.find(
    (route) => route.replace('/components/', '').replaceAll('-', '') === id.toLowerCase(),
  )
  assert(path, id)
  assert(home.includes('href="' + path + '"'))
  const html = verify(path, '/sui ' + id)
  assert(!html.includes('<select'), path + ' uses a native select')
  if (id === 'Button' || id === 'IconButton') {
    assert.equal(html.match(/class="editor-dropdown"/g)?.length, 3, path)
    assert.equal(html.match(/role="combobox"/g)?.length, 3, path)
  }
  assert(html.includes('<h1>' + name), path)
  assert(html.includes('<pre>local _, ns = ...'), path)
  assert(html.includes('class="sample"'), path)
}
for (const [route, h] of Object.entries({
  foundation: '设计规范',
  showcase: '插件案例',
  start: '接入指南',
}))
  verify('/' + route, '<h1>' + h)
for (const icon of Object.values(iconMap)) assert(fs.existsSync('public/icons/' + icon + '.png'))
console.log('PASS homepage, ' + catalog.length + ' prerendered component pages, 3 guides, local icons')
