-- Drive real widgets through one deterministic clock, including interrupted states.
local frames=dofile("tests/lua/mock.lua")
local ns={}
assert(loadfile("dist/SoaringUI/SoaringUI.lua"))("InteractionTests",ns)
local UI=ns.SoaringUI
local function tick(dt)
    for i=1,#frames do
        local f=frames[i]
        if f:IsShown() and f.OnUpdate then f:OnUpdate(dt) end
    end
end
local function idle()
    for _,f in ipairs(frames) do
        assert(not f:IsShown() or not f.OnUpdate,"unexpected idle animation")
    end
end
local function near(x,y) assert(math.abs(x-y)<1e-6,x.." ~= "..y) end
local function fill(token) return table.concat({UI.rgba(token)},",") end
local function hover(name,widget,texture)
    tick(1)
    local normal=texture.fill
    widget:OnEnter()
    assert(texture.fill==normal,name.." jumped on enter")
    tick(.04)
    local mid=texture.fill
    assert(mid~=normal,name.." missing hover")
    widget:OnLeave()
    assert(texture.fill==mid,name.." jumped on reversal")
    tick(.04)
    assert(texture.fill~=mid and texture.fill~=normal,name.." missing exit")
    widget:OnEnter()
    tick(.16)
    local hot=texture.fill
    assert(hot~=mid and hot~=normal,name.." did not settle")
    widget:OnLeave()
    assert(texture.fill==hot,name.." jumped on leave")
    tick(.16)
    assert(texture.fill==normal,name.." did not reset")
    idle()
    UI.setReducedMotion(true)
    widget:OnEnter()
    assert(texture.fill==hot,name.." reduced hover")
    widget:OnLeave()
    assert(texture.fill==normal,name.." reduced leave")
    UI.setReducedMotion(false)
    idle()
end

local button=UI.createButton(UIParent,{variant="primary"})
hover("primary",button,button.bg)
button:OnEnter()
tick(.08)
local a=tonumber(button.bg.fill:match("([^,]+)$"))
near(a,1+(.24-1)*.75)
button:OnMouseDown()
tick(.04)
near(button.face.point[5],-.75)
tick(.04)
near(button.face.point[5],-1)
button:OnMouseUp()
tick(.07)
near(button.face.point[5],-.25)
tick(.07)
near(button.face.point[5],0)
button:OnLeave()
tick(1)
local normal=button.bg.fill
button:OnEnter()
button:OnLeave()
assert(button.bg.fill==normal)
idle()
button:OnEnter()
button:OnMouseDown()
tick(.08)
button:OnLeave()
tick(.07)
near(button.face.point[5],-.25)
button:OnMouseUp() -- mouse-up outside must not restart the return
tick(.07)
near(button.face.point[5],0)
assert(not button.face.OnUpdate)
tick(1)
idle()

-- Whichever palette paints first retargets the other before its turn.
-- The incoming transition must not consume the frame that caused it.
local pair={button,UI.createButton(UIParent,{variant="primary"})}
local interrupted,old
for _,b in ipairs(pair) do b:OnEnter() end
tick(.04)
for i,b in ipairs(pair) do
    local set=b.bg.SetColorTexture
    function b.bg:SetColorTexture(...)
        set(self,...)
        if not interrupted then
            interrupted=pair[3-i]
            old=interrupted.bg.fill
            interrupted:OnLeave()
        end
    end
end
tick(.04)
assert(interrupted.bg.fill==old)
for _,b in ipairs(pair) do
    b.bg.SetColorTexture=nil
    b:OnLeave()
end
tick(.04)
assert(interrupted.bg.fill~=old and interrupted.bg.fill~=normal)
tick(1)
idle()

local refresh=UI.createButton(UIParent,{icon="refresh",iconOnly=true})
refresh:SetState("busy")
tick(.1)
refresh:SetState("default")
assert(refresh.icon.OnUpdate,"hover synchronization cut the refresh stop short")
tick(1)
idle()
local tabs=UI.createTabs(UIParent,{items={"A","B","C"}})
hover("inactive tab",tabs.buttons[2],tabs.buttons[2].bg)
hover("active tab",tabs.buttons[1],tabs.buttons[1].bg)
tabs:Select(3)
tick(.05)
local x=tabs.thumb.point[2]
tabs:Select(1)
near(tabs.thumb.point[2],x)
tick(1)
near(tabs.thumb.point[2],2)
local nav=UI.createSidebar(UIParent,{items={"A","B","C"}})
hover("sidebar",nav.buttons[2],nav.buttons[2].bg)
hover("selected sidebar",nav.buttons[1],nav.buttons[1].bg)
assert(nav.selected==1 and nav.indicator.point[3]==0)
print("PASS shared hover, fixed press and reversible navigation")

for _,value in ipairs({false,true}) do
    for _,create in ipairs({UI.createSwitch,UI.createCheckbox}) do
        local b=create(UIParent,{value=value})
        hover("toggle border",b,b.rail.border.top)
        assert(b:GetValue()==value)
    end
    local chip=UI.createCheckbox(UIParent,{variant="chip",value=value})
    hover("chip",chip,chip.bg)
end
local segmented=UI.createSegmentedControl(UIParent,{})
local halves=0
for _,b in ipairs(frames) do
    if b.parent==segmented and b.kind=="Button" then
        halves=halves+1
        hover("two-part control",b,b.bg)
        b:OnEnter()
        tick(.04)
        b:Hide()
        b:Show()
        assert(b.bg.fill==fill("transparent"))
        idle()
    end
end
assert(halves==2)
local field=UI.createInput(UIParent,{icon="search",clearable=true})
hover("input",field.edit,field.border.top)
field.edit:OnEditFocusGained()
field.edit:OnEnter()
field.edit:OnLeave()
tick(.16)
assert(field.border.top.fill==fill("borderFocus"))
field.edit:OnEditFocusLost()
tick(1)
local trigger=UI.createSelectTrigger(UIParent,{})
hover("trigger",trigger,trigger.bg)
trigger:OnEnter()
tick(.04)
trigger:Hide()
trigger:Show()
assert(trigger.bg.fill==fill("bgInput"))
idle()
local drop=UI.createDropdown(UIParent,{items={"A","B"}})
hover("dropdown",drop,drop.bg)
local closed=drop.bg.fill
drop:OnClick()
tick(.03)
local opening=drop.bg.fill
assert(opening~=closed)
drop:OnClick()
assert(drop.bg.fill==opening and drop.menu:IsShown())
tick(.015)
assert(drop.bg.fill~=closed and drop.bg.fill~=opening)
tick(.035)
assert(not drop.menu:IsShown() and drop.bg.fill==closed)
idle()
drop.menu:Open()
tick(1)
hover("menu",drop.menu.rows[2],drop.menu.rows[2].bg)
drop.menu:Close()
drop:SetValue("Updated by host")
tick(.05)
assert(drop.menu:IsShown() and drop.bg.fill~=closed)
tick(.06)
assert(not drop.menu:IsShown() and drop.bg.fill==closed)
idle()
drop.menu:Open()
tick(1)
drop.menu.rows[2]:OnClick()
tick(.11)
assert(not drop.menu:IsShown() and drop:GetValue()==2 and drop.bg.fill==closed)
idle()
drop.menu:Open()
tick(1)
hover("selected menu item",drop.menu.rows[2],drop.menu.rows[2].bg)
drop.menu:Close()
tick(1)
local bar=UI.createScrollbar(UIParent,{visible=5,total=50,animate=true})
hover("scrollbar",bar,bar.thumb.bg)
local pointer,down=5,true
function GetCursorPosition() return 0,500-pointer end
function IsMouseButtonDown() return down end
bar:OnEnter()
bar:OnMouseDown("LeftButton")
bar:OnLeave()
pointer=130
tick(.16)
assert(bar:GetValue()==45 and bar.thumb.bg.fill==fill("scrollThumbHover"))
down=false
tick(.01)
assert(not bar.OnUpdate and bar.thumb.bg.fill~=fill("scrollThumb"))
tick(.16)
assert(bar.thumb.bg.fill==fill("scrollThumb"))
idle()
local slider=UI.createSlider(UIParent,{value=35})
hover("slider",slider.slider,slider.fill)
slider:SetValue(100)
tick(.02)
slider.slider:OnMouseDown()
slider.slider:SetValue(60)
slider.slider:OnLeave()
assert(not slider.knob.OnUpdate and slider:GetValue()==60)
near(slider.knob.point[4],(200-52)*.60)
tick(.16)
assert(slider.fill.fill==fill("accent"))
slider.slider:OnMouseUp()
tick(.16)
assert(slider.fill.fill==fill("accentDim"))
idle()
local icon=UI.createClassIcon(UIParent,{class="MAGE",interactive=true})
hover("class icon",icon,icon.face.border.top)
print("PASS fields, selections, icons and drag controls with reduced motion")

local grid=UI.createTable(UIParent,{columns={"A","B"},items={{2,3},{1,2},{3,4}},h=56})
hover("header",grid.headers[1],grid.headers[1].bg)
hover("row",grid.list.rows[1],grid.list.rows[1].bg)
local row=grid.list.rows[1]
local before=row.bg.fill
row:OnEnter()
tick(.05)
row:OnLeave()
grid.list:ScrollTo(28)
assert(row.index==2 and row.bg.fill==before and not row._hovered)
idle()
grid.list:Select(2)
tick(.05)
grid.list:Select(3)
tick(.03)
grid.list:ScrollTo(0)
assert(row.index==1 and row.bg.fill==before and row.cells[1].textColor==row.caption.textColor)
idle()
grid:Sort(1)
grid:Sort(1)
tick(.04)
local header=grid.headers[1]
header:Hide()
assert(header.progress==0 and not header.arrow.OnUpdate)
header:Show()
idle()
hover("sorted header",header,header.bg)
grid.list:Select(1,true)
hover("selected row",row,row.bg)
assert(grid.list.selected==1 and row.bg.fill==fill("accentSoft"))

-- Rebinding inactive rows only changes the position and the displayed data.
local records={}
for i=1,10000 do records[i]="Row "..i end
local list=UI.createListView(UIParent,{items=records,h=140})
local frameCount=#frames
local writes=0
for _,b in ipairs(list.rows) do
    for _,texture in ipairs({b.bg,b.border.top}) do
        function texture:SetColorTexture() writes=writes+1 end
    end
end
for i=1,1000 do list:ScrollTo(i*28) end
assert(writes==0 and #frames==frameCount and list.rows[1].index==1001)
idle()

local menu=UI.createContextMenu(UIParent,{colorMotion="row"})
local item=menu:AddItem({label="Open",hasMeta=true})
menu:Open({atCursor=false})
hover("context menu",item,item.bg)
local muted=item.meta.textColor
item:OnEnter()
assert(item.meta.textColor==muted)
tick(.04)
assert(item.meta.textColor~=muted)
menu:Close()
assert(item.meta.textColor==muted)
tick(1)
idle()
local counts=UI.createContextMenu(UIParent,{})
local counter=counts:AddItem({label="Manage",hasMeta=true})
counts:Open({atCursor=false})
tick(1)
counter:OnEnter()
assert(counter.meta.textColor~=muted and counter.bg.fill==fill("transparent"))
counts:Close()
assert(counter.meta.textColor==muted)
tick(1)
idle()
local quick=UI.createContextMenu(UIParent,{animate=false})
local quickItem=quick:AddItem({label="Open",hasMeta=true})
quick:Open({atCursor=false})
assert(quick:GetAlpha()==1 and quick:IsShown())
quickItem:OnEnter()
assert(quickItem.bg.fill==fill("ghostHover"))
quick:Close()
assert(not quick:IsShown())
idle()
local still=UI.createTabs(UIParent,{items={"One","Two"},animate=false})
still:Select(2)
near(still.thumb.point[2],90)
assert(not still.thumb.OnUpdate)
local off=UI.createDropdown(UIParent,{items={"A","B"},animate=false})
off:OnClick()
assert(off.menu:IsShown() and off.menu:GetAlpha()==1 and not off.menu.OnUpdate)
off.menu.rows[2]:OnClick()
assert(not off.menu:IsShown())
idle()
print("PASS recycled rows, inactive animation options and idle cleanup")
