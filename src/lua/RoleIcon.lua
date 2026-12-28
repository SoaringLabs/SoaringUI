function DS.createRoleIcon(parent,o)
    local icon,button=atlasIcon(parent,o)
    icon:SetAtlas(DS.media.roleAtlas[o.role],false)
    return button or icon
end
