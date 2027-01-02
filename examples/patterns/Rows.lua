local _, ns = ...
local UI = ns.SoaringUI
local root = UI.createSurface(UIParent, {w=456, h=224, bg="bgFrame", border="borderFrame"})
root:SetPoint("CENTER")
local items = {
    "晨星长剑", "寒霜指环", "远行斗篷", "石刃护腕", "暗影腰带", "熔岩战靴",
    "星光护符", "林地法杖", "烬火肩铠", "静水长弓", "冬青头盔", "风行者之盾",
}
local visible, selected = 5, 1
UI.createText(root, {x=16, y=6, w=230, h=28, text="副本掉落", style="title", color="accentBright"})
local range = UI.createText(root, {x=300, y=6, w=140, h=28, align="RIGHT", color="textMuted"})
local detail = UI.createText(root, {x=16, y=188, w=424, h=28, color="accent"})
local pool, bar
local function render(offset)
    pool:Update(items, offset+1)
    range:SetText((offset+1).." – "..(offset+visible).." / "..#items)
    detail:SetText("已选中  "..items[selected])
end
pool = UI.createRowPool(root, {
    count=visible,
    create=function(parent, slot)
        local pressed
        return UI.createButton(parent, {
            x=16, y=40+(slot-1)*28, w=408, h=28, variant="menuItem",
            align="LEFT", padLeft=10, accentBar=true, colorMotion="row",
            onMouseDown=function(row) pressed=pool:Token(row) end,
            onClick=function(row)
                local _, index = pool:Get(row, pressed)
                pressed=nil
                if index then selected=index; render(bar:GetValue()) end
            end,
        })
    end,
    bind=function(row, item, index)
        row:SetLabel(string.format("%02d    %s", index, item))
        row:SetState(selected==index and "active" or "default", row.itemIndex~=index)
        row.itemIndex=index
    end,
    reset=function(row)
        if GameTooltip:IsOwned(row) then GameTooltip:Hide() end
        row:Hide() -- clear any hover tint before the pool shows the next item
    end,
})
bar = UI.createScrollbar(root, {
    x=436, y=40, h=140, animate=true, visible=visible, total=#items, onChange=render,
})
root:EnableMouseWheel(true)
root:SetScript("OnMouseWheel", function(_, delta) bar:Wheel(delta) end)
render(0)
return root
