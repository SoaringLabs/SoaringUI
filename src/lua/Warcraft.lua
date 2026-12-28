local function texture(parent,o)
    local t=parent:CreateTexture(nil,"ARTWORK")
    t:SetPoint("TOPLEFT",o.x or 0,-(o.y or 0))
    t:SetSize(o.size or 24,o.size or 24)
    return t
end
-- Preserve the texture-only API for decorative icons inside existing rows.
local function atlasIcon(parent,o)
    if not o.interactive then return texture(parent,o) end
    local size=o.size or 24
    local button=DS.createSurface(parent,{kind="Button",x=o.x,y=o.y,w=size,h=size})
    local face=emblem(button,o)
    local icon=texture(face,{x=2,y=2,size=size-4})
    button.icon=icon
    return icon,button
end
function DS.createRoleIcon(parent,o)
    local icon,button=atlasIcon(parent,o)
    icon:SetAtlas(DS.media.roleAtlas[o.role],false)
    return button or icon
end
function DS.createClassIcon(parent,o)
    local icon,button=atlasIcon(parent,o)
    icon:SetTexture("Interface\\GLUES\\CHARACTERCREATE\\UI-CHARACTERCREATE-CLASSES")
    local coords=CLASS_ICON_TCOORDS and CLASS_ICON_TCOORDS[o.class]
    if coords then icon:SetTexCoord(unpack(coords)) else icon:SetTexture(134400) end
    return button or icon
end
function DS.createClassText(parent,o)
    local text=DS.createText(parent,o)
    text:SetTextColor(DS.classRGB(o.class))
    return text
end
function DS.createQualityText(parent,o)
    local text=DS.createText(parent,o)
    local c=ITEM_QUALITY_COLORS and ITEM_QUALITY_COLORS[o.quality]
    if c then text:SetTextColor(c.r,c.g,c.b) end
    return text
end
function DS.createMoney(parent,o)
    local text=DS.createText(parent,o)
    function text:SetCopper(v)
        self:SetText(string.format("|cffffd36b%d|r %s  |cffc8c8c8%d|r %s  |cffc98153%d|r %s",
            math.floor(v/10000),o.gold or GOLD_AMOUNT_SYMBOL or "g",
            math.floor(v/100)%100,o.silver or SILVER_AMOUNT_SYMBOL or "s",v%100,o.copper or COPPER_AMOUNT_SYMBOL or "c"))
    end
    text:SetCopper(o.value or 0)
    return text
end
function DS.createItemIcon(parent,o)
    local size=o.size or 32
    local f=DS.createSurface(parent,{kind="Button",x=o.x,y=o.y,w=size,h=size})
    local face=emblem(f,o)
    local icon=texture(face,{x=1,y=1,size=size-2})
    f.icon=icon
    local function update()
        local get=C_Item and C_Item.GetItemInfoInstant or GetItemInfoInstant
        local _,_,_,_,id=get(o.item)
        icon:SetTexture(id or 134400)
        local info=C_Item and C_Item.GetItemInfo or GetItemInfo
        local _,link,q=info(o.item)
        local c=ITEM_QUALITY_COLORS and ITEM_QUALITY_COLORS[q]
        f.idleBorder=c and {c.r,c.g,c.b,1} or "borderControlHover"
        f:SetHovered(f.hovered,true)
        f.link=link
        if link then f:UnregisterEvent("GET_ITEM_INFO_RECEIVED") end
    end
    f:SetScript("OnEvent",function(_,_,id,ok)
        if id==o.item then
            f:UnregisterEvent("GET_ITEM_INFO_RECEIVED")
            if ok then update() end
        end
    end)
    f:RegisterEvent("GET_ITEM_INFO_RECEIVED")
    update()
    f:HookScript("OnEnter",function()
        GameTooltip:SetOwner(f,"ANCHOR_RIGHT")
        GameTooltip:SetHyperlink(f.link or "item:"..o.item)
        GameTooltip:Show()
    end)
    f:HookScript("OnLeave",function() if GameTooltip:IsOwned(f) then GameTooltip:Hide() end end)
    f:SetScript("OnClick",function() if f.link then HandleModifiedItemClick(f.link) end end)
    return f
end
