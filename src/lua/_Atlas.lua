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
