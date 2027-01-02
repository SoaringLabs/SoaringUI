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
assert(not UI.createStatusBadge and not UI.createLoading)
do
    local host=UI.createSurface(UIParent,{w=300,h=200})
    local pop=UI.createPopover(host,{w=112,h=56,atCursor=true,fallbackX=280,fallbackY=190})
    local event
    pop:SetScript("OnEvent",function(_,name) event=name end)
    pop:SetOpen(true,true)
    pop:OnEvent("QUEST_LOG_UPDATE")
    assert(event=="QUEST_LOG_UPDATE")
    assert(pop.point[4]==168 and pop.point[5]==-134 and pop.clamped)
    pop.over=true
    pop._outside:OnEvent("GLOBAL_MOUSE_DOWN")
    assert(pop:IsOpen())
    pop.over=false
    pop._outside:OnEvent("GLOBAL_MOUSE_DOWN")
    assert(not pop:IsOpen() and not pop.OnKeyDown and pop.OnEvent)
    host.top=210
    local anchored=UI.createPopover(host,{anchor=host,w=112,h=56,closeOnOutside=false,closeOnEscape=false})
    anchored:SetOpen(true,true)
    assert(anchored.point[1]=="BOTTOM" and not anchored.OnKeyDown and not anchored._outside)
    anchored:SetOpen(false,true)
    host.top=500
    anchored:SetOpen(true,true)
    assert(anchored.point[1]=="TOP")
    anchored:SetOpen(false,true)
    local menu=UI.createContextMenu(host)
    menu:Open({title="操作",atCursor=false})
    menu._outside:OnEvent("GLOBAL_MOUSE_DOWN")
    assert(not menu:IsOpen())
end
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
changes("Checkbox",{variant="chip",value=true},false)
local clicks=0
local chip=UI.createCheckbox(UIParent,{variant="chip",onChange=function(value)
    clicks=clicks+1
    assert(value==(clicks==1))
end})
chip:OnClick()
chip:OnClick()
assert(clicks==2 and not chip:GetValue())
assert(not UI.createToggleChip and not UI.createEmptyState and not UI.createSettingsPanel)
assert(not UI.createSearchBox)
local edits,submitted,escaped=0
local input=UI.createInput(UIParent,{value="abc",fontSize=15,icon="user",clearable=true,
    onChange=function() edits=edits+1 end,onSubmit=function(text) submitted=text end,
    onEscape=function(edit) escaped=edit end})
assert(input:GetValue()=="abc" and input.icon._kind=="user" and input.edit.fontSize==15)
assert(edits==0 and input.clearBtn:IsShown() and not input.placeholder:IsShown())
input:SetFocus()
assert(input.edit.focused)
input.edit:OnEnterPressed()
assert(not input.edit.focused)
input:SetFocus()
input.edit:OnEscapePressed()
assert(not input.edit.focused and submitted=="abc" and escaped==input.edit and input:GetValue()=="abc")
input.clearBtn:OnClick()
assert(input.edit.focused and input:GetValue()=="" and edits==1 and input.placeholder:IsShown())
input:SetValue("def",true)
assert(edits==1 and input.clearBtn.mouseEnabled)
for _,o in ipairs({{}, {icon="user"}, {clearable=true}, {icon="search",clearable=true}}) do
    local field=UI.createInput(UIParent,o)
    assert((field.clearBtn~=nil)==(o.clearable==true))
    assert((field.icon~=nil)==(o.icon~=nil))
    assert(field.placeholder:GetWidth()==200-(o.icon and 26 or 8)-(o.clearable and 24 or 8))
end
local area=UI.createTextArea(UIParent,{w=200,h=80,value="one",onChange=function() edits=edits+1 end})
assert(area.edit==area and area:GetValue()=="one" and edits==1)
area:SetFocus()
assert(area.focused)
area:ClearFocus()
assert(not area.focused)
area:SetValue("a\r\nb",true)
assert(area:GetText()=="a b" and edits==1)
area:SetText("c")
assert(area:GetValue()=="c" and edits==2)
local multi=UI.createTextArea(UIParent,{w=200,h=80,multiline=true})
multi:SetValue("a\nb")
assert(multi:GetValue()=="a\nb")
local builds,content,trigger=0
local custom=UI.createDropdown(UIParent,{w=140,menuWidth=220,menuHeight=94,placeholder="All",
    buildContent=function(frame,button)
        builds=builds+1
        content,trigger=frame,button
    end})
assert(trigger==custom and content:GetWidth()==220 and content:GetHeight()==94)
custom:OnClick()
assert(custom.menu:IsOpen() and content:IsShown())
custom:SetValue("Two")
custom.menu:OnKeyDown("ESCAPE")
assert(not custom.menu:IsOpen() and not content:IsShown())
custom:OnClick()
assert(builds==1 and custom.caption:GetText()=="Two")
custom.menu._outside:OnEvent()
assert(not custom.menu:IsOpen())
custom:OnClick()
custom:Hide()
assert(not custom.menu:IsShown())
assert(not pcall(UI.createDropdown,UIParent,{items={},buildContent=function() end,menuHeight=50}))
print("PASS field options, silent text normalization, custom dropdown reuse and dismissal")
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


assert(#ns.samples==29)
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
print("PASS 29 Gallery routes, dimensions, Chinese aliases and repeated navigation without allocation")

local function sample(key)
    SlashCmdList.SOARINGUIGALLERY(key)
    return ns.gallery.samples.current.control
end
local function box(c,w,h)
    assert(c:GetWidth()==w and c:GetHeight()==h)
end
local bar=UI.createBar(UIParent,{w=300,bg="bgFooter",padding=12,leftWidth=110,rightWidth=64})
box(bar,300,40)
box(bar.center,86,40)
assert(bar.bg.fill==table.concat({UI.rgba("bgFooter")},","))
bar:SetSize(360,32)
bar:Layout()
box(bar.center,146,32)
assert(bar.right.point[2]==284)
local header=UI.createHeader(UIParent,{w=360,onClose=function() end,onSettings=function() end})
assert(header.right.point[2]+header.right:GetWidth()==360-68)
local horizontal=UI.addDivider(bar,"HORIZONTAL",{length=100,x=9,y=7,thickness=2})
box(horizontal,100,2)
assert(horizontal.point[2]==9 and horizontal.point[3]==-7)
local vertical=UI.addDivider(bar,"VERTICAL",{length=28})
box(vertical,1,28)
local anchored=UI.addDivider(bar,"VERTICAL",{x=72,insetBottom=5})
assert(anchored.point[1]=="BOTTOMLEFT" and anchored.point[2]==72 and anchored.point[3]==5)
print("PASS bar slots, header actions and divider anchors")
local bare=UI.createSurface(UIParent,{w=120,h=60})
assert(not bare.content and not bare.Layout)
local flush=UI.createSurface(UIParent,{w=120,h=60,padding=0})
box(flush.content,120,60)
local padded=UI.createSurface(UIParent,{w=120,h=60,padding=12})
local content=padded.content
padded:SetSize(180,90)
padded:Layout()
assert(padded.content==content)
box(content,156,66)

local function advance(dt)
    for _,f in ipairs(frames) do
        local visible=f
        while visible and visible:IsShown() do visible=visible:GetParent() end
        if not visible and f.OnUpdate then f:OnUpdate(dt) end
    end
end
local function fill(token) return table.concat({UI.rgba(token)},",") end
local win=UI.createWindow(UIParent,{name="TestBareWindow",w=300,h=160})
assert(not win.title and not win.close and not win.body.dragButton)
assert(win:GetFrameStrata()=="HIGH" and win.clamped and win.mouseEnabled)
assert(UISpecialFrames[#UISpecialFrames]=="TestBareWindow")
box(win.body,298,158)
assert(win.body.point[2]==1 and win.body.point[3]==-1)
win:SetSize(330,180)
win:OnSizeChanged(330,180)
box(win.face,330,180)
box(win.body,328,178)
local handle=UI.createHeader(win.body,{title="Test",onClose=function() win:Close() end})
win:BindDrag(handle)
assert(handle.dragButton=="LeftButton" and not win.body.dragButton)
handle:OnDragStart()
assert(win.moving)
handle:OnDragStop()
assert(not win.moving)
handle.close:OnClick()
advance(1)
assert(not win:IsShown())
win:Show()
advance(1)
assert(win:IsShown() and win:GetAlpha()==1)
local fixed=UI.createWindow(UIParent,{w=240,h=120,padding=0,movable=false,
    bg="bgToolbar",border="accentBorder",borderSize=3,corners=false})
fixed:BindDrag(fixed.body)
assert(not fixed.movable and not fixed.body.dragButton)
box(fixed.body,240,120)
assert(fixed.bg.fill==fill("bgToolbar") and fixed.border.top.fill==fill("accentBorder"))
assert(fixed.border.top:GetHeight()==3)
print("PASS bare window, custom drag handle, resize, close, reopen and appearance")
local b=sample("Button")
box(b,112,28)
assert(b.bg.fill==fill("bgControlActive"))
b:OnEnter()
advance(UI.motion.control)
assert(b.bg.fill==fill("bgPrimaryHover"))
b:OnLeave()
advance(UI.motion.control)
assert(b.bg.fill==fill("bgControlActive"))
local search=sample("Input")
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
box(dialog.face,312,136)
box(dialog.body,288,112)
assert(not dialog.confirm and not dialog.cancel and dialog.face.mouseEnabled)
dialog:OnMouseDown("LeftButton")
assert(not dialog:IsOpen() and not dialog:Close())
dialog:OnUpdate(UI.motion.dialog)
assert(not dialog:IsShown())
dialog=sample("Dialog")
dialog:OnUpdate(UI.motion.dialog)
assert(dialog:IsShown() and dialog:GetAlpha()==1)
local close
for _,frame in ipairs(frames) do
    if frame.parent==dialog.body and frame.OnClick then close=frame end
end
close:OnClick()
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
        box(c.face,312,136)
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
    elseif id=="Window" then
        box(c.body,344,136)
        assert(c.body.dragButton=="LeftButton")
    elseif id=="Surface" then
        box(c,312,112)
        box(c.content,296,96)
        assert(c.content.point[2]==8 and c.content.point[3]==-8)
        assert(c.border.top:GetHeight()==1 and c.border.left:GetWidth()==1)
        assert(c.bg.fill==table.concat({UI.rgba("bgFrame")},","))
        c:SetSurface("bgToolbar","accentBorder")
        assert(c.bg.fill==table.concat({UI.rgba("bgToolbar")},","))
        assert(c.border.top.fill==table.concat({UI.rgba("accentBorder")},","))
    elseif id=="Bar" then
        box(c.left,168,44)
        box(c.center,102,44)
        box(c.right,68,44)
        assert(c.left.point[2]==8 and c.center.point[2]==184 and c.right.point[2]==294)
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
    elseif id=="Icon" then
        assert(c._kind=="gearSix" and c.mask.texture==UI.media.gearSix)
    elseif id=="Text" then
        assert(c:GetText()=="黑石深渊 · 招募中" and c.fontSize==13)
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
print("PASS 29 runtime samples, popup geometry, active borders and row offsets")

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
