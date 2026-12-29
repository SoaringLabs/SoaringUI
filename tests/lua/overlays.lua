local frames = dofile("tests/lua/mock.lua")
local ns = {}
assert(loadfile("dist/SoaringUI/SoaringUI.lua"))("StackTest", ns)
local UI = ns.SoaringUI
local function tick(dt)
    for _, frame in ipairs(frames) do
        if frame.OnUpdate and frame:IsShown() then frame:OnUpdate(dt) end
    end
end
local host = UI.createWindow(UIParent, {name="StackTestWindow", w=560, h=400})
local stack = UI.createOverlayStack(host)
local keys = frames[#frames]
local customEvent
host:SetScript("OnEvent", function(_,event) customEvent=event end)
local drawer = UI.createDrawer(host.body, {stack=stack, w=230, h=300, padding=10})
local dialog = UI.createDialog(drawer.body, {stack=stack, w=166, h=110, closeOnBackdrop=true})
local drop = UI.createDropdown(dialog.body, {stack=stack, items={"One","Two"}, w=120})
local edit = UI.createInput(dialog.body, {y=40, w=120})
local function escape()
    assert(keys.OnKeyDown)
    keys:OnKeyDown("ESCAPE")
    assert(keys.propagate == false)
end
assert(not stack:Top() and not keys.OnKeyDown and not stack:Dismiss())
assert(not drawer:IsOpen() and not drawer:IsShown() and drawer.clipsChildren)
assert(drawer.point[1]=="TOPRIGHT" and drawer.body:GetWidth()==210 and drawer.body:GetHeight()==280)
assert(drawer:Open() and not drawer:Open())
assert(drawer.face.point[4]==230 and stack:Top()==drawer)
tick(UI.motion.drawer/2)
local x = drawer.face.point[4]
assert(x>0 and x<230)
assert(drawer:Close() and not drawer:Close() and drawer.face.point[4]==x)
tick(.01)
assert(drawer.face.point[4]>x)
x=drawer.face.point[4]
drawer:Open()
assert(drawer.face.point[4]==x)
tick(1)
assert(drawer.face.point[4]==0 and not drawer.OnUpdate)
dialog:Open()
drop:OnClick()
tick(1)
assert(stack:Top()==drop.menu and not drop.menu.OnKeyDown and not drop.menu._outside)
assert(not dialog.OnKeyDown and not drawer.OnKeyDown)
assert(drop.menu:GetFrameLevel()>dialog:GetFrameLevel() and dialog:GetFrameLevel()>drawer:GetFrameLevel())
keys:OnKeyDown("ENTER")
assert(keys.propagate and drop.menu:IsOpen())
drop.over=true
keys:OnEvent("GLOBAL_MOUSE_DOWN")
assert(drop.menu:IsOpen())
drop.over=false
dialog:OnMouseDown("LeftButton")
assert(dialog:IsOpen()) -- The menu owns the next dismissal.
keys:OnEvent("GLOBAL_MOUSE_DOWN")
assert(not drop.menu:IsOpen() and drop.menu:IsShown())
escape()
assert(dialog:IsOpen() and stack:Top()==drop.menu)
tick(1)
assert(stack:Top()==dialog and not drop.menu:IsShown())
edit:SetFocus()
function GetCurrentKeyBoardFocus() if edit.edit.focused then return edit.edit end end
escape()
assert(not edit.edit.focused and dialog:IsOpen())
function GetCurrentKeyBoardFocus() return UIParent end
keys:OnKeyDown("ESCAPE")
assert(keys.propagate and dialog:IsOpen()) -- Do not steal chat input.
GetCurrentKeyBoardFocus=nil
escape()
escape()
assert(not dialog:IsOpen() and drawer:IsOpen() and stack:Top()==dialog)
tick(1)
escape()
escape()
assert(not drawer:IsOpen() and host:IsShown() and drawer:IsShown())
tick(1)
assert(host:IsShown() and not stack:Top() and not keys.OnKeyDown)
print("PASS one Escape per layer, focus, anchor, backdrop, repeat during fade, reversible drawer")

local locked = UI.createDialog(host.body,{stack=stack,closeOnEscape=false})
locked:Open()
escape()
assert(locked:IsOpen())
locked:Hide()
local combat=true
function InCombatLockdown() return combat end
local propagate=keys.SetPropagateKeyboardInput
function keys:SetPropagateKeyboardInput(value)
    assert(not combat, "changed propagation in combat")
    propagate(self,value)
end
drawer:Open(true)
assert(not keys.OnKeyDown and not stack:Dismiss() and drawer:IsOpen())
combat=false
keys:OnEvent("PLAYER_REGEN_ENABLED")
assert(keys.OnKeyDown)
combat=true
keys:OnEvent("PLAYER_REGEN_DISABLED")
assert(not keys.OnKeyDown and not stack:Dismiss())
combat=false
keys:OnEvent("PLAYER_REGEN_ENABLED")
dialog:Open()
drop:OnClick()
tick(1)
drop.menu:Close()
tick(.01)
assert(drop.menu.OnUpdate and drop.menu:IsShown())
host:Hide()
assert(not drop.menu.OnUpdate and drop.menu:GetAlpha()==0)
assert(not stack:Top() and not keys.OnKeyDown and not keys.events.GLOBAL_MOUSE_DOWN)
assert(not keys.events.PLAYER_REGEN_ENABLED and not drawer:IsShown() and not dialog:IsShown())
assert(not drop.menu:IsShown() and not drop.menu:IsOpen() and not drawer.OnUpdate)
host:Show()
host:OnEvent("HOST_EVENT")
assert(customEvent=="HOST_EVENT" and not stack:Top())
local menu=UI.createContextMenu(host.body,{stack=stack})
menu:AddItem({label="Details"})
-- Reopening a still-visible, fading layer does not fire OnShow again.
locked:Open()
tick(1)
locked:Close()
menu:Open({title="Actions",atCursor=false})
assert(stack:Top()==menu)
locked:Open()
assert(stack:Top()==locked and locked:GetFrameLevel()>menu:GetFrameLevel())
local level=locked:GetFrameLevel()
for i=1,100 do stack:Raise(menu); stack:Raise(locked) end
assert(locked:GetFrameLevel()==level)
locked:Hide()
assert(stack:Top()==menu)
menu:Open({title="Actions",atCursor=false})
tick(1)
assert(stack:Top()==menu)
escape()
assert(not menu:IsOpen() and menu:IsShown())
menu:Open({title="New",atCursor=false})
tick(1)
assert(menu:IsOpen() and stack:Top()==menu)
stack:Clear()
assert(not menu:IsShown() and not stack:Top())
local manual=UI.createOverlayStack(host,{keyboard=false})
local listener=frames[#frames]
local custom=UI.createSurface(host,{w=200,h=100})
local calls=0
manual:Attach(custom,{onDismiss=function(frame) calls=calls+1; frame:Hide() end})
assert(manual:Top()==custom and not listener.OnKeyDown)
assert(manual:Dismiss() and not manual:Dismiss() and calls==1)
assert(not pcall(manual.Attach,manual,custom))
assert(not pcall(manual.Attach,manual,UIParent))
UI.setReducedMotion(true)
local left=UI.createDrawer(host.body,{side="left",stack=stack,closeOnOutside=true})
assert(left.face.point[4]<0)
left:Open()
assert(left.face.point[4]==0 and not left.OnUpdate)
keys:OnEvent("GLOBAL_MOUSE_DOWN")
assert(not left:IsShown() and not stack:Top())
local n=#frames
for i=1,100 do
    drawer:Open()
    dialog:Open()
    drop:OnClick()
    escape()
    escape()
    escape()
    assert(not stack:Top() and not keys.OnKeyDown)
end
assert(#frames==n)
print("PASS combat handoff, owner cleanup, custom and disabled dismissal, reduced motion, 100 reopens")
