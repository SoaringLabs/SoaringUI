const assert=require('node:assert/strict')
const {catalog,example,iconNames,customDropdownExample,confirmExample,statusExample,popoverExample}=require('../../website/lib/catalog.js')
const {spawnSync}=require('node:child_process')
const cases=[...catalog,
  ...iconNames.map(kind=>['Icon','','',{kind,size:20,color:'accent'}]),
  ['Button','','',{icon:'refresh',iconOnly:true,w:28,h:28},'onClick'],
  ['Checkbox','','',{variant:'chip',label:'已收藏',value:true},'onChange'],
  ['Button','','',{label:'"换行\n测试\\路径',w:80,state:'disabled',icon:'user'},'onClick']]
const code=cases.map(e=>'assert(loadstring('+JSON.stringify(example(e))+',"'+e[0]+'"))("Gallery",ns)').join('\n')
const custom = customDropdownExample + '\nreturn control'
const test='local frames=dofile("tests/lua/mock.lua")\nlocal ns={}\nassert(loadfile("dist/SoaringUI/SoaringUI.lua"))("Gallery",ns)\n'+code+`
local status=assert(loadstring(${JSON.stringify(statusExample+'\nreturn setStatus, status, label')}))
local setStatus,holder,label=status("Gallery",ns)
assert(holder:IsShown() and label:GetText()=="已同步")
setStatus(nil)
assert(not holder:IsShown())
setStatus("刷新中","busy")
local r,g,b=ns.SoaringUI.rgba("accentBright")
assert(holder:IsShown() and label.textColor==table.concat({r,g,b},","))
local dialog=assert(loadstring(${JSON.stringify(confirmExample+'\nreturn dialog')}))("Gallery",ns)
local confirm,cancel
for _,frame in ipairs(frames) do
    if frame.parent==dialog.body and frame.caption then
        if frame.caption:GetText()=="确定" then confirm=frame else cancel=frame end
    end
end
cancel:OnClick()
assert(not dialog:IsOpen())
dialog:Open()
confirm:OnClick()
assert(not dialog:IsOpen() and not dialog:Close())
local button,pop=assert(loadstring(${JSON.stringify(popoverExample+'\nreturn button,pop')}))("Gallery",ns)
button:OnClick()
assert(pop:IsOpen() and pop.point[2]==button)
button.over=true
pop._outside:OnEvent("GLOBAL_MOUSE_DOWN")
assert(pop:IsOpen())
pop:OnKeyDown("ESCAPE")
assert(not pop:IsOpen())
local before=#frames
local custom=assert(loadstring(${JSON.stringify(custom)}))("Gallery",ns)
custom:OnClick()
assert(custom.menu:IsOpen())
local checks={}
for i=before+1,#frames do
  local frame=frames[i]
  if frame.rail and frame.mark then checks[#checks+1]=frame end
end
assert(#checks==3)
checks[1]:OnClick()
checks[3]:OnClick()
assert(custom.caption:GetText()=="已选 2 项")
custom.menu:OnKeyDown("ESCAPE")
assert(not custom.menu:IsOpen())
custom:OnClick()
assert(checks[1]:GetValue() and not checks[2]:GetValue() and checks[3]:GetValue())
checks[1]:OnClick()
checks[3]:OnClick()
assert(custom.caption:GetText()=="选择职责")`
const r=spawnSync(process.env.LUA||'lua',['-'],{input:test,encoding:'utf8'})
if(r.status)console.error(r.stderr)
assert.equal(r.status,0)
console.log('PASS',catalog.length,'component examples + all icons, control variants and string escaping')
