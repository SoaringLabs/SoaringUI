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
