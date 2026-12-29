function DS.createDialog(parent,o)
    o=o or {}
    local shade=DS.createSurface(parent,{bg="bgShadow"})
    shade:SetAllPoints(parent)
    DS.raiseOverlay(shade)
    shade:EnableMouse(true)
    shade:EnableMouseWheel(true)
    shade:Hide()
    shade:SetAlpha(0)
    local card=DS.createSurface(shade,{
        w=o.w or 312,h=o.h or 136,padding=o.padding or 12,
        bg=o.bg or "bgFrame",border=o.border or "borderDropdown",borderSize=o.borderSize,
        corners=o.corners~=false,cornerColor=o.cornerColor,cornerLen=o.cornerLen,
    })
    card:EnableMouse(true)
    shade.face,shade.body=card,card.content
    local open=false
    function shade:IsOpen() return open end
    function shade:Open()
        if open then return end
        open=true
        if not o.stack then bindEscape(self,o.closeOnEscape~=false) end
        DS.transitionDialog(self,card,self:GetAlpha(),1,nil,"dialog")
        if o.stack then o.stack:Raise(self) end
    end
    function shade:Close()
        if not open then return false end
        open=false
        if not o.stack then bindEscape(self,false) end
        DS.transitionDialog(self,card,self:GetAlpha(),0,function() self:Hide() end,"dialog")
        return true
    end
    if o.closeOnBackdrop then
        shade:SetScript("OnMouseDown",function(self,button)
            if button=="LeftButton" and (not o.stack or o.stack:Top()==self) then self:Close() end
        end)
    end
    shade:SetScript("OnHide",function(self)
        open=false
        if not o.stack then bindEscape(self,false) end
        Motion.stop(self)
        self:SetAlpha(0)
        if self:IsShown() then self:Hide() end
    end)
    if o.stack then o.stack:Attach(shade,o) end
    return shade
end
