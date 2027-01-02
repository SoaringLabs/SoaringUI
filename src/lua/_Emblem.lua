-- Separate hit rectangle from artwork, including native atlas textures.
local function emblem(button,opts,logo)
    local face=DS.createSurface(button,{bg="bgEmblem",border="borderControl"})
    face:SetAllPoints(button)
    face:EnableMouse(false)
    button.face,button.bg,button.border=face,face.bg,face.border
    local inner=CreateFrame("Frame",nil,face)
    inner:SetPoint("TOPLEFT",face,"TOPLEFT",1,-1)
    inner:SetPoint("BOTTOMRIGHT",face,"BOTTOMRIGHT",-1,1)
    local ring=DS.addBorder(inner,"transparent",1)
    local tint=Motion.colors("control",function(bg,edge,inset,ink)
        face:SetSurface(bg,edge)
        if inset then ring:SetColor(inset) end
        if logo and button.icon and ink then button.icon:SetVertexColor(DS.rgba(ink)) end
    end)
    function button:SetHovered(active,snap)
        self.hovered=active==true
        tint(snap or opts.animate==false,active and "bgControl" or "bgEmblem",
            active and "borderFocus" or self.idleBorder or "borderControl",
            active and "accentTint" or "transparent",active and "textPrimary" or "accentBright")
    end
    button:SetScript("OnEnter",function(self) self:SetHovered(true) end)
    button:SetScript("OnLeave",function(self) self:SetHovered(false) end)
    button:HookScript("OnHide",function(self) self:SetHovered(false,true) end)
    button:SetHovered(false,true)
    if opts.animate~=false then Motion.press(button,face) end
    if opts.onClick then button:SetScript("OnClick",opts.onClick) end
    return face
end
