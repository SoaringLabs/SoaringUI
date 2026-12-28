function DS.createQualityText(parent,o)
    local text=DS.createText(parent,o)
    local c=ITEM_QUALITY_COLORS and ITEM_QUALITY_COLORS[o.quality]
    if c then text:SetTextColor(c.r,c.g,c.b) end
    return text
end
