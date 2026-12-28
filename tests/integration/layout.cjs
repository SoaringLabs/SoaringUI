// Resolve CSS insets against the inner border and compare to actual Lua anchors.
// Execute each generated code sample too, including its search and page handlers.
const { spawnSync } = require('node:child_process')
const assert = require('node:assert/strict')
const { layouts, layoutOptions, dockStyles } = require('../../website/lib/layout')
const { example, lua } = require('../../website/lib/catalog')
const preamble = `
local frames=dofile('tests/lua/mock.lua')
local ns={}
assert(loadfile('dist/SoaringUI/SoaringUI.lua'))('LayoutTests',ns)
local UI=ns.SoaringUI
local function verify(win,expected)
  local count=0
  for name,rect in pairs(expected) do
    local f=name=='content' and win.content or win.regions[name]
    assert(f and f:IsShown(),name)
    assert(f.point[2]==rect[1] and -f.point[3]==rect[2],name..' offset')
    assert(f:GetWidth()==rect[3] and f:GetHeight()==rect[4],name..' size')
    count=count+1
  end
  for _,region in pairs(win.regions) do if region:IsShown() then count=count-1 end end
  assert(count==1)
end
`
function rectangles(config) {
  const w = config.w - 2,
    h = config.h - 2
  return Object.fromEntries(
    Object.entries(dockStyles(config)).map(([key, r]) => {
      const width = r.width ?? w - r.left - r.right,
        height = r.height ?? h - r.top - r.bottom
      return [
        key,
        [1 + (r.left ?? w - r.right - width), 1 + (r.top ?? h - r.bottom - height), width, height],
      ]
    }),
  )
}
function run(code) {
  const r = spawnSync(process.env.LUA || 'lua', ['-'], { input: preamble + code, encoding: 'utf8' })
  assert.equal(r.status, 0, r.stderr)
}
const keys = ['header', 'footer', 'sidebar', 'toolbar', 'fullToolbar', 'right']
for (const [id, title, desc, defaults] of layouts) {
  const skeleton = example([id, title, desc, defaults], true)
  assert(!skeleton.includes('local function refresh'))
  run('assert(loadstring(' + lua(skeleton) + '))("LayoutTests",ns)')
  for (let batch = 0; batch < 64; batch += 8) {
    let code = ''
    for (let mask = batch; mask < batch + 8; mask++) {
      const o = { ...defaults }
      keys.forEach((key, i) => (o[key] = !!(mask & (1 << i))))
      const source = example([id, title, desc, o]) + '\nreturn control'
      code += `
      do
        local win=assert(loadstring(${lua(source)}))("LayoutTests",ns)
        verify(win,${lua(rectangles(layoutOptions(id, o)))})
        if win.sidebar then win.sidebar:Select(2) end
        if win.search then
          win.search:SetValue("no-match")
          if win.footer then assert(win.footer.leftText:GetText()=="共 0 项") end
          win.search:SetValue("")
        end
        if win.footer then assert(win.footer.leftText:GetText()~="共 0 项") end
      end\n`
    }
    run(code)
  }
}
const custom = {
  w: 620,
  h: 300,
  header: { title: 'Test' },
  order: ['tools', 'header', 'details', 'footer'],
  docks: { tools: { edge: 'left', size: 40 }, details: { edge: 'right', width: 122 } },
  footer: true,
}
run(`
local app=UI.createAppWindow(UIParent,${lua(custom)})
verify(app,${lua(rectangles(custom))})
local n=#frames
app:SetRegionShown("tools",false)
assert(app.content:GetWidth()==496 and not app.regions.tools:IsShown())
app:SetRegionShown("tools",true)
app:SetSize(720,400)
app:Layout()
verify(app,${lua(rectangles({ ...custom, w: 720, h: 400 }))})
assert(#frames==n)
local bare=UI.createAppWindow(UIParent,{width=300,height=200})
assert(bare.content:GetWidth()==298 and bare.content:GetHeight()==198)
local divider=UI.createDivider(bare.content,{vertical=true})
assert(divider:GetWidth()==1 and divider:GetHeight()==198)
`)
console.log('PASS 320 generated layouts, ordered docks, resize and frame reuse')
