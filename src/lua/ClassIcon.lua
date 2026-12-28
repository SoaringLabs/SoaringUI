function DS.createClassIcon(parent,o)
    local icon,button=atlasIcon(parent,o)
    icon:SetTexture("Interface\\GLUES\\CHARACTERCREATE\\UI-CHARACTERCREATE-CLASSES")
    local coords=CLASS_ICON_TCOORDS and CLASS_ICON_TCOORDS[o.class]
    if coords then icon:SetTexCoord(unpack(coords)) else icon:SetTexture(134400) end
    return button or icon
end
