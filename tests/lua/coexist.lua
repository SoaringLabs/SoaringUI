-- Load two hosts in the same VM, in either order and at either version.
dofile("tests/lua/mock.lua")
local firstName = arg[5] == "LootBook" and "RallyCall" or "LootBook"
local left, right = {}, {}
assert(loadfile(arg[1]))(firstName, left)
assert(loadfile(arg[2]))(arg[5], right)
local a, b = left.SoaringUI, right.SoaringUI
assert(a == left.DS and b == right.DS and a ~= b)
assert(a.version == arg[3] and b.version == arg[4])
assert(a.color ~= b.color and a.media ~= b.media and a.getTooltip() ~= b.getTooltip())
assert(a.media.logo:find(firstName, 1, true) and b.media.logo:find(arg[5], 1, true))
a.setReducedMotion(true)
if a.isReducedMotion then assert(a.isReducedMotion()) end
if b.isReducedMotion then assert(not b.isReducedMotion()) end
if a.transition and b.transition then
    local x,y=CreateFrame("Frame"),CreateFrame("Frame")
    a.transition(x,0,1,.1,function(v) x:SetAlpha(v) end)
    b.transition(y,0,1,.1,function(v) y:SetAlpha(v) end)
    assert(x:GetAlpha()==1 and not x.OnUpdate and y:GetAlpha()==0 and y.OnUpdate)
    y:OnUpdate(.1)
    assert(y:GetAlpha()==1 and not y.OnUpdate)
end
local first = a.createPopover(UIParent, {w=80,h=50})
local second = b.createPopover(UIParent, {w=80,h=50})
first:Open()
second:Open()
assert(not first.OnUpdate and second.OnUpdate)
second:OnKeyDown("ESCAPE")
assert(first:IsOpen() and not second:IsOpen())
print("PASS private runtimes, media, motion, dismissal and tooltip", firstName, a.version, arg[5], b.version)
