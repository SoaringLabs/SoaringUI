-- lua5.1 tests/lua/motion_bench.lua [runtime.lua] [repetitions]
-- CPU and Lua heap only. No GPU, client input latency or FPS is measured here.
local runtime=arg[1] or "dist/SoaringUI/SoaringUI.lua"
local runs=tonumber(arg[2]) or 5
assert(runs>=1 and runs%1==0,"Expected a positive number of repetitions")
local frames=dofile("tests/lua/mock.lua")
local ns={SoaringButtonMotionPreview=true} -- reproduce the previous Gallery baseline
assert(loadfile(runtime))("SoaringUIGallery",ns)
local UI=ns.SoaringUI

-- Counting writes avoids measuring string building in the visual assertions.
local methods=getmetatable(UIParent).__index
local writes=0
local function count() writes=writes+1 end
methods.SetColorTexture,methods.SetTextColor,methods.SetVertexColor=count,count,count
methods.SetPoint,methods.ClearAllPoints=count,count
methods.SetStartPoint,methods.SetEndPoint=count,count
local active={}
local setScript=methods.SetScript
function methods:SetScript(key,handler)
    if key=="OnUpdate" then active[self]=handler end
    setScript(self,key,handler)
end
local function tick(dt)
    for f,step in pairs(active) do if f:IsShown() then step(f,dt) end end
end

local primary=UI.createButton(UIParent,{variant="primary",pressFeedback=true})
local sidebar=UI.createSidebar(UIParent,{items={"A","B","C","D","E","F","G","H"}})
local tabs=UI.createTabs(UIParent,{items={"A","B","C"}})
local input=UI.createInput(UIParent,{icon="search"})
local drop=UI.createDropdown(UIParent,{items={"One","Two","Three"}})
local toggle=UI.createSwitch(UIParent,{value=true})
local check=UI.createCheckbox(UIParent,{value=true})
local items={}
for i=1,10000 do items[i]="Row "..i end
local list=UI.createListView(UIParent,{items=items,h=280})
local mixed={primary,sidebar.buttons[2],tabs.buttons[2],input.edit,drop,toggle,check,list.rows[1]}
local function hover(b,n)
    b:OnEnter()
    for i=1,n do tick(1/60) end
    b:OnLeave()
    for i=1,n do tick(1/60) end
end
local function measure(label,n,step)
    for i=1,64 do step(i) end
    tick(1)
    local nodes=#frames
    local times={}
    for k=1,runs do
        collectgarbage("collect")
        local start=os.clock()
        for i=1,n do step(i) end
        times[k]=(os.clock()-start)*1e6/n
        tick(1)
    end
    table.sort(times)
    collectgarbage("collect")
    collectgarbage("stop")
    writes=0
    local mem=collectgarbage("count")
    for i=1,256 do step(i) end
    local bytes=(collectgarbage("count")-mem)*1024/256
    local calls=writes/256
    collectgarbage("restart")
    tick(1)
    assert(#frames==nodes,"frames allocated after warmup")
    for f in pairs(active) do assert(not f:IsShown(),"idle update in "..label) end
    print(string.format("%-18s %8.2f us/op %8.1f B/op %6.1f writes/op",label,times[math.ceil(runs/2)],bytes,calls))
end

measure("button hover",1000,function() hover(primary,12) end)
measure("mixed hover",1600,function(i) hover(mixed[(i-1)%#mixed+1],12) end)
measure("rapid reversal",2400,function(i) hover(mixed[(i-1)%#mixed+1],2) end)
measure("button tap",1200,function()
    primary:OnMouseDown()
    primary:OnMouseUp()
    for i=1,16 do tick(1/60) end
end)
measure("select sidebar",1000,function(i)
    sidebar:Select(i%8+1)
    for j=1,12 do tick(1/60) end
end)
measure("select tab",900,function(i)
    tabs:Select(i%3+1)
    for j=1,12 do tick(1/60) end
end)
measure("switch",1000,function()
    toggle:OnClick()
    for j=1,12 do tick(1/60) end
end)
measure("checkbox",1000,function()
    check:OnClick()
    for j=1,12 do tick(1/60) end
end)
measure("dropdown",800,function()
    drop:OnClick()
    for j=1,12 do tick(1/60) end
    drop:OnClick()
    for j=1,12 do tick(1/60) end
end)
measure("scroll 10k",1000,function(i) list:ScrollTo(i*28) end)
measure("idle 60 ticks",2000,function() for j=1,60 do tick(1/60) end end)

-- Separate retained heap from temporary allocations. Keep every widget alive.
local function heap()
    collectgarbage("collect")
    collectgarbage("collect")
    return collectgarbage("count")
end
local buttons={}
local function visit()
    for _,b in ipairs(buttons) do
        b:OnEnter()
        b:OnMouseDown()
        tick(.09)
        b:OnLeave()
        b:OnMouseUp()
        tick(.20)
    end
end
local start=heap()
for i=1,200 do buttons[i]=UI.createButton(UIParent,{variant="primary",pressFeedback=true}) end
local cold=heap()
visit()
local warm,nodes=heap(),#frames
for i=1,100 do visit() end
local final=heap()
assert(#frames==nodes,"additional frames on repeat visits")
for f in pairs(active) do assert(not f:IsShown(),"idle update after repeat visits") end
print(string.format("200 buttons, retained KiB  initial %.1f  warm %.1f  after 20,000 visits %.1f",
    cold-start,warm-start,final-start))
