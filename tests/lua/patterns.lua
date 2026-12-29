-- Run the same interactions in the Gallery and with just the recipe manifest.
local frames=dofile("tests/lua/mock.lua")
local ns={}
local standalone=arg[1]
assert(loadfile(standalone or "dist/SoaringUIGallery/SoaringUI.lua"))("SoaringUIGallery",ns)
ns.SoaringUI.setReducedMotion(true)
if not standalone then
    for _,file in ipairs({"Samples","Gallery"}) do
        assert(loadfile("dist/SoaringUIGallery/"..file..".lua"))("SoaringUIGallery",ns)
    end
end
local function open(name)
    if standalone then
        return assert(loadfile("examples/patterns/"..name..".lua"))("Example",ns)
    end
    SlashCmdList.SOARINGUIGALLERY(name)
    assert(ns.gallery.nav.selected==9)
end
local function find(predicate)
    for i=#frames,1,-1 do if predicate(frames[i]) then return frames[i] end end
    error("Missing pattern control")
end
local function button(text)
    return find(function(f) return f.caption and f.caption:GetText()==text end)
end
local function label(text)
    return find(function(f) return f:GetText()==text end)
end
if not standalone or arg[2]=="Layers" then
    open("Layers")
    local keys=find(function(f) return f.OnKeyDown and f.events.PLAYER_REGEN_ENABLED end)
    local drawer=button("恢复默认"):GetParent():GetParent():GetParent()
    local reset=button("恢复默认")
    local dialog=button("确定"):GetParent():GetParent():GetParent()
    local alert=label("满员提醒"):GetParent()
    assert(drawer:IsOpen() and not dialog:IsOpen() and alert:GetValue())
    local trigger=button("招募设置")
    trigger:OnClick()
    assert(not drawer:IsOpen() and not keys.OnKeyDown)
    trigger:OnClick()
    assert(drawer:IsOpen() and keys.OnKeyDown)
    reset:OnClick()
    assert(dialog:IsOpen())
    keys:OnKeyDown("ESCAPE")
    assert(drawer:IsOpen() and not dialog:IsOpen() and alert:GetValue())
    keys:OnKeyDown("ESCAPE")
    assert(not drawer:IsShown() and not keys.OnKeyDown)
    button("招募设置"):OnClick()
    reset:OnClick()
    button("确定"):OnClick()
    assert(drawer:IsOpen() and not dialog:IsOpen() and not alert:GetValue())
end
if not standalone or arg[2]=="Rows" then
    open("Rows")
    local first=button("01    晨星长剑")
    local root=first:GetParent()
    local status=label("已选中  晨星长剑")
    first:OnMouseDown()
    root:OnMouseWheel(-100)
    first:OnClick()
    assert(first.caption:GetText()=="08    林地法杖" and status:GetText()=="已选中  晨星长剑")
    first:OnMouseDown()
    first:OnClick()
    root:OnMouseWheel(100)
    assert(status:GetText()=="已选中  林地法杖" and first._state=="default")
end
if not standalone then
    local n=#frames
    for i=1,25 do open("Layers"); open("Rows") end
    assert(#frames==n)
end
print("PASS interactive patterns",arg[2] or "Gallery navigation and reuse")
