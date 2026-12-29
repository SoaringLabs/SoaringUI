local frames = dofile("tests/lua/mock.lua")
local ns = {}
assert(loadfile("dist/SoaringUI/SoaringUI.lua"))("ListTest", ns)
local UI = ns.SoaringUI

-- LootBook-style integer rows: drag from inside the thumb at a non-unit UI scale.
local pointer, down = 0, true
function GetCursorPosition() return 0, (500-pointer)*0.75 end
function IsMouseButtonDown(button) assert(button=="LeftButton"); return down end
local changes = {}
local bar = UI.createScrollbar(UIParent,{h=120, visible=5, total=25, step=2,
    onChange=function(v) changes[#changes+1]=v end})
function bar:GetEffectiveScale() return 0.75 end
assert(bar:IsShown() and bar.thumb:GetHeight()==24 and bar.thumb.point[3]==0)
assert(not bar.OnUpdate and not bar:Wheel(1) and #changes==0)
bar:Wheel(-1)
assert(bar:GetValue()==2 and changes[1]==2 and bar.thumb.point[3]==-10)
bar:SetValue(0,true)
bar:OnEnter()
assert(bar.thumb.bg.fill==table.concat({UI.rgba("scrollThumbHover")},","))
pointer=6
bar:OnMouseDown("RightButton")
assert(not bar.OnUpdate)
bar:OnMouseDown("LeftButton")
bar:OnLeave()
pointer=54
bar:OnUpdate()
assert(bar:GetValue()==10 and #changes==2 and bar.thumb.point[3]==-48)
bar:OnUpdate()
assert(#changes==2)
pointer=300
bar:OnUpdate()
assert(bar:GetValue()==20 and bar.thumb.point[3]==-96)
down=false
bar:OnUpdate()
assert(not bar.OnUpdate and bar.thumb.bg.fill==table.concat({UI.rgba("scrollThumb")},","))
down=true
pointer=60
bar:OnMouseDown("LeftButton")
assert(bar:GetValue()==10) -- A track click centers the thumb.
bar:OnMouseUp("LeftButton")
assert(not bar.OnUpdate)
bar:OnMouseDown("LeftButton")
local calls=#changes
assert(bar:SetRange(5,7)==2 and bar:GetValue()==2 and #changes==calls)
assert(not bar.OnUpdate)
bar:SetRange(5,4)
assert(not bar:IsShown() and bar:GetValue()==0)
bar:SetRange(0,7)
assert(not bar:IsShown())
bar:SetRange(10,10000,337)
pointer=5
bar:OnMouseDown("LeftButton")
bar:OnUpdate()
assert(bar:GetValue()==337 and #changes==calls, "stationary grip jumped on a long list")
bar:Hide()
assert(not bar.OnUpdate)
bar:SetSize(4,8)
bar:OnSizeChanged()
assert(bar.thumb:GetHeight()<8 and bar.thumb:GetHeight()>0)
print("PASS scaled thumb drag, wheel, track jump, release outside, short track and range changes")

local y, count = nil, 0
local view = UI.createScrollArea(UIParent,{w=220,h=100,step=32,
    onScroll=function(value) y=value; count=count+1 end})
function view.track:GetEffectiveScale() return 0.75 end
view:SetContentHeight(400)
assert(view.track:IsShown() and view.thumb==view.track.thumb and view.thumb:GetHeight()==28)
view.view:OnMouseWheel(-2)
assert(y==64 and count==1 and view:GetScroll()==64 and view.track:GetValue()==64)
view:ScrollTo(1000)
assert(count==1 and view:GetScroll()==300)
pointer=80
view.track:OnMouseDown("LeftButton")
pointer=8
view.track:OnUpdate()
assert(y==0 and count==2 and view:GetScroll()==0)
view.track:OnMouseUp("LeftButton")
view:ScrollTo(151.5)
assert(view:GetScroll()==151.5)
view:SetViewportHeight(390)
assert(view:GetScroll()==10 and view.child:GetHeight()==400)
view:SetContentHeight(10)
assert(view:GetScroll()==0 and not view.track:IsShown() and view.child:GetHeight()==390)
view:SetViewportHeight(50)
assert(not view.track:IsShown() and view.child:GetHeight()==50)
view:SetContentHeight(80)
assert(view.track:IsShown())
view.view:Hide()
view:SetContentHeight(150)
assert(not view.track:IsShown())
view.view:Show()
assert(view.track:IsShown())
print("PASS native viewport clamping, drag callback, resizing and silent programmatic scroll")

local data, resets, binds = {}, 0, 0
for i=1,10000 do data[i]={id=i,name="Team "..i} end
local pool = UI.createRowPool(UIParent,{
    count=8, key=function(item) return item.id end,
    create=function(parent,slot)
        local row=CreateFrame("Button",nil,parent)
        row.slot=slot
        return row
    end,
    bind=function(row,item,index,slot)
        binds=binds+1
        assert(slot==row.slot)
        row.name=item.name
    end,
    reset=function(row,previous,index)
        assert(previous and index)
        row.tooltip=nil
        resets=resets+1
    end,
})
local n=#frames
pool:Update(data)
local row=pool.rows[1]
local token=pool:Token(row)
assert(not pool:Get(pool.rows[2],token))
row.tooltip="Team 1"
data[1]={id=1,name="Updated"}
pool:Update(data)
assert(row.name=="Updated" and resets==0 and pool:Get(row,token)==data[1])
data[1].id=77
pool:Update(data)
assert(resets==1 and not row.tooltip and not pool:Get(row,token))
token=pool:Token(row)
pool:Update(data,2)
pool:Update(data,1)
assert(not pool:Get(row,token))
for i=1,1000 do pool:Update(data,i) end
assert(#frames==n and binds==1005*8)
pool:Update(data,10000)
assert(row.name=="Team 10000" and not pool.rows[2]:IsShown())
assert(not pool:Get(pool.rows[2]) and not pool:Token(pool.rows[2]))
pool:Clear()
local previous=resets
pool:Clear()
assert(resets==previous and not row:IsShown() and not pool:Get(row))
assert(not pcall(pool.Update,pool,data,0))

local picked,resetCount=nil,0
local list=UI.createListView(UIParent,{items=data,h=84,key=function(item) return item.id end,
    format=function(item) return item.name end,
    onReset=function(row) resetCount=resetCount+1; row.tooltip=nil end,
    onSelect=function(item) picked=item end})
local first=list.rows[1]
first:OnEnter()
first.tooltip="Details"
first:OnMouseDown("LeftButton")
list:ScrollTo(28)
first:OnClick()
assert(not picked and not first._hovered and not first.tooltip and resetCount==4)
first:OnMouseDown("LeftButton")
first:OnClick()
assert(picked==data[2])
first:OnMouseDown("LeftButton")
list:SetItems({{id=999, name="Replacement"}})
first:OnClick()
assert(picked==data[2] and list.selected==nil)
assert(not list.rows[2].index and not list.rows[2]:IsShown())
print("PASS 10,000 records, stable identities, no new frames over 1,000 scrolls and stale-click rejection")
