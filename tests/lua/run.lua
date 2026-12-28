local frames=dofile("tests/lua/mock.lua")
local ns={}
local loadUI=assert(loadfile("dist/SoaringUI/SoaringUI.lua"))
loadUI("SoaringUIGallery",ns)
assert(loadfile("dist/SoaringUIGallery/Samples.lua"))("SoaringUIGallery",ns)
assert(loadfile("dist/SoaringUIGallery/Gallery.lua"))("SoaringUIGallery",ns)
SlashCmdList.SOARINGUIGALLERY()
for i=1,7 do ns.gallery.nav.buttons[i]:OnClick(); assert(ns.gallery.nav.selected==i) end
SlashCmdList.SOARINGUIGALLERY()
SlashCmdList.SOARINGUIGALLERY()
local n=#frames
SlashCmdList.SOARINGUIGALLERY()
SlashCmdList.SOARINGUIGALLERY()
assert(n==#frames)
local UI=ns.SoaringUI
local function changes(kind,o,value)
    local got,count=nil,0
    o.onChange=function(v) got=v; count=count+1 end
    local b=UI["create"..kind](UIParent,o)
    assert(count==0)
    b:SetValue(value)
    assert(got==value and b:GetValue()==value and count==1)
    b:SetValue(value,true)
    assert(count==1)
end
changes("Slider",{},72)
changes("Switch",{},true)
changes("Checkbox",{value=true},false)
changes("Input",{},"中文")
local drop=UI.createDropdown(UIParent,{items={"甲","乙"}})
drop:OnClick()
assert(drop.menu:IsOpen())
drop.menu.rows[2]:OnClick()
assert(drop:GetValue()==2 and not drop.menu:IsOpen())
local data={}
for i=1,10000 do data[i]=i end
local list=UI.createListView(UIParent,{items=data})
n=#frames
list:ScrollTo(2800)
assert(list.rows[1].index==101 and #frames==n and #list.rows==6)
local tbl=UI.createTable(UIParent,{columns={"等级"},items={{3},{1},{2}}})
tbl:Sort(1)
tbl:Sort(1)
assert(tbl.desc)
local other={}
loadUI("Another",other)
assert(other.SoaringUI~=UI and other.SoaringUI.media.refresh:find("Another"))
print("PASS Gallery, controls, pooling, sorting, private instances")


assert(#ns.samples==42)
for pass=1,2 do
    for i,spec in ipairs(ns.samples) do
        SlashCmdList.SOARINGUIGALLERY(spec.id)
        local host=ns.gallery.samples.current
        assert(host.control and host:GetWidth()==spec.w and host:GetHeight()==spec.h,spec.id)
        if pass==1 then spec.initial=host else assert(spec.initial==host,spec.id) end
    end
    if pass==1 then n=#frames else assert(n==#frames) end
end
SlashCmdList.SOARINGUIGALLERY("  按钮  ")
local button=ns.gallery.samples.current.control
assert(button:GetWidth()==112 and button:GetHeight()==28 and button.caption:GetText()=="创建队伍")
print("PASS 42 Gallery routes, dimensions, Chinese aliases and repeated navigation without allocation")

local function sample(key)
    SlashCmdList.SOARINGUIGALLERY(key)
    return ns.gallery.samples.current.control
end
local function box(c,w,h)
    assert(c:GetWidth()==w and c:GetHeight()==h)
end
local function advance(dt)
    for _,f in ipairs(frames) do
        local visible=f
        while visible and visible:IsShown() do visible=visible:GetParent() end
        if not visible and f.OnUpdate then f:OnUpdate(dt) end
    end
end
local function fill(token) return table.concat({UI.rgba(token)},",") end
local b=sample("Button")
box(b,112,28)
assert(b.bg.fill==fill("bgControlActive"))
b:OnEnter()
advance(UI.motion.control)
assert(b.bg.fill==fill("accentSoft"))
b:OnLeave()
advance(UI.motion.control)
assert(b.bg.fill==fill("bgControlActive"))
local search=sample("SearchBox")
box(search,238,26)
search:SetValue("团队副本")
assert(search:GetValue()=="团队副本")
search:SetValue("")
assert(search:GetValue()=="")
local tabs=sample("Tabs")
box(tabs,268,28)
tabs.buttons[3]:OnClick()
tabs.thumb:OnUpdate(UI.motion.segment)
assert(tabs.selected==3 and tabs.thumb.point[2]==178 and not tabs.thumb.OnUpdate)
local menu=sample("Dropdown")
box(menu,180,28)
menu:OnClick()
menu.menu:OnUpdate(UI.motion.menu)
box(menu.menu,180,112)
assert(menu.menu:IsOpen() and menu.menu:IsShown())
menu.menu.rows[3]:OnClick()
menu.menu:OnUpdate(UI.motion.menu)
assert(menu:GetValue()==3 and menu.caption:GetText()=="治疗" and not menu.menu:IsShown())
local owner=sample("Tooltip")
owner:OnEnter()
local tip=UI.getTooltip()
assert(tip:IsOwned(owner) and tip:GetWidth()==180)
advance(UI.motion.tooltip)
owner:OnLeave()
assert(tip:IsShown() and not tip:IsOwned(owner))
advance(UI.motion.tooltip)
assert(not tip:IsShown())
local dialog=sample("Dialog")
dialog:OnUpdate(UI.motion.dialog)
box(dialog.confirm:GetParent(),312,136)
dialog.cancel:OnClick()
dialog:OnUpdate(UI.motion.dialog)
assert(not dialog:IsShown())
dialog=sample("Dialog")
dialog:OnUpdate(UI.motion.dialog)
assert(dialog:IsShown() and dialog:GetAlpha()==1)
dialog.confirm:OnClick()
dialog:OnUpdate(UI.motion.dialog)
assert(not dialog:IsShown())
print("PASS six reference interactions and measured Lua geometry in the frame simulator")

-- Verify the actual runtime controls, not just the catalog-sized parent frames.
for _,spec in ipairs(ns.samples) do
    local id=spec.id
    local c=sample(id)
    if id=="TextArea" then
        c=c:GetParent()
    elseif id=="ListView" then
        box(c.view,spec.w-6,spec.h)
        box(c.track,4,spec.h)
        c=c.view:GetParent()
    elseif id=="Dialog" then
        box(c.confirm:GetParent(),312,136)
        c=c:GetParent()
    elseif id=="ContextMenu" then
        box(c,176,97)
        assert(#c.items==2 and c.items[2].caption:GetText()=="移除")
        c=c:GetParent()
    elseif id=="Tooltip" then
        c:OnEnter()
        box(UI.getTooltip(),180,56)
        c:OnLeave()
    elseif id=="Dropdown" then
        box(c.menu,180,112)
        for _,row in ipairs(c.menu.rows) do box(row,172,26) end
    elseif id=="Sidebar" then
        for i,b in ipairs(c.buttons) do
            b:OnClick()
            box(b,152,30)
            local thumb=c.indicator
            if thumb.OnUpdate then thumb:OnUpdate(UI.motion.segment) end
            assert(thumb.accentBar:GetWidth()==2 and thumb.accentBar:IsShown())
            assert(thumb.point[3]==b.point[3] and b.point[3]==-(i-1)*30)
            for n,row in ipairs(c.buttons) do assert((row._state=="active")==(i==n)) end
        end
    elseif id=="StatusBadge" then
        local r,g,b=UI.rgba("success")
        assert(c.label.textColor==table.concat({r,g,b},","))
    elseif id=="SettingsPanel" then
        for i,control in ipairs(c.controls) do
            box(control,236,28)
            assert(control.point[3]==-8-(i-1)*32)
        end
    elseif id=="Table" then
        box(c.list.view,294,84)
    elseif id=="RoleCounts" then
        for i,slot in ipairs(c.slots) do
            assert(slot.count.point[2]==(i-1)*49)
            box(slot.icon,21,21)
        end
    end
    assert(c:GetWidth()==spec.w and c:GetHeight()==spec.h,id)
end
print("PASS 42 runtime samples, popup geometry, active borders, row offsets and badge tone")

local selected
local recycled=UI.createListView(UIParent,{items={"A","B","C","D","E"},h=56,
    onSelect=function(item) selected=item end})
local allocated=#frames
recycled.rows[1]:OnClick()
assert(selected=="A" and recycled.rows[1].accentBar:IsShown())
recycled:ScrollTo(56)
assert(recycled.rows[1].index==3 and not recycled.rows[1].accentBar:IsShown())
recycled:ScrollTo(0)
assert(recycled.rows[1].accentBar:IsShown() and #frames==allocated)
recycled:SetItems({"X","Y"})
assert(not recycled.rows[1].accentBar:IsShown() and recycled.selected==nil)

local t=UI.createTable(UIParent,{columns={"Name","Level"},items={{"A",3},{"B",1},{"C",2}}})
t.list.rows[1]:OnClick()
t.headers[2]:OnClick()
assert(t.list.selected==3 and t.list.rows[3]._state=="active")
assert(t.list.rows[3].cells[1]:GetText()=="A" and t.headers[2].arrow:GetAlpha()==1)
t.headers[2]:OnClick()
t.headers[2].arrow:OnUpdate(UI.motion.control)
assert(t.list.selected==1 and t.headers[2].arrow._direction=="down")
t.headers[1]:OnClick()
assert(t.headers[2].arrow:GetAlpha()==0.28 and t.headers[1].arrow:GetAlpha()==1)
print("PASS pooled selection and stable selected record across sorting")
