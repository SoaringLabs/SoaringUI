local function texture(parent,o)
    local t=parent:CreateTexture(nil,"ARTWORK")
    t:SetPoint("TOPLEFT",o.x or 0,-(o.y or 0))
    t:SetSize(o.size or 24,o.size or 24)
    return t
end
