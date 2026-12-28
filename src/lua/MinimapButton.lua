function DS.createMinimapButton(opts)
    opts=opts or {}
    local mini=CreateFrame("Button",opts.name,Minimap)
    mini:SetSize(30,30)
    mini:SetFrameStrata("MEDIUM")
    mini:SetFrameLevel(Minimap:GetFrameLevel()+12)
    local face=emblem(mini,opts,DS.media.logo:match("UsersThree%.tga$"))
    mini.icon=DS.createLogo(face,24)
    mini:SetHovered(false,true)
    return mini
end
