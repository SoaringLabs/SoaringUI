-- Keep the full-color artwork independent of control tint and hover state.
function DS.createLogo(parent, size)
    local logo = parent:CreateTexture(nil, "ARTWORK")
    logo:SetTexture(DS.media.logo)
    logo:SetSize(size, size)
    logo:SetPoint("CENTER", parent, "CENTER", 0, 0)
    return logo
end
