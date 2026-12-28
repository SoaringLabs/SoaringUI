function DS.createToast(parent,o)
    -- Keep the host's anchors intact while the notification moves.
    local w,h=o.w or 200,o.h or 36
    local t=DS.createSurface(parent,{x=o.x or 0,y=o.y or 0,w=w,h=h})
    DS.raiseOverlay(t)
    local card=DS.createSurface(t,{kind="Button",w=w,h=h,bg="bgTooltip",border="borderSubtle"})
    t.card=card
    t.label=DS.createText(card,{x=12,y=0,w=w-24,h=h,valign="MIDDLE",color="accentBright"})
    local bar=card:CreateTexture(nil,"ARTWORK")
    t.bar=bar
    bar:SetPoint("BOTTOMLEFT",1,1)
    bar:SetHeight(2)
    DS.setFill(bar,"accentBorder")
    local function position(remaining)
        card:SetPoint("CENTER",t,"CENTER",0,Motion.transform(card,"toast",remaining))
    end
    local function paint(ratio,reduced)
        bar:SetShown(not reduced and ratio>0)
        if ratio>0 and not reduced then bar:SetWidth((w-2)*ratio) end
    end
    local function pause(value)
        t.paused=value
        if t.pauseTimer then t.pauseTimer(value) end
    end
    local function dismiss()
        if not t:IsShown() or t.closing then return end
        t.closing=true
        t.pauseTimer=nil
        Motion.stop(t)
        card:EnableMouse(false)
        DS.disappear(t,"toast",position)
    end
    function t:Dismiss() dismiss() end
    card:SetScript("OnEnter",function() pause(true) end)
    card:SetScript("OnLeave",function() pause(false) end)
    card:SetScript("OnClick",dismiss)
    t:SetScript("OnHide",function(self)
        self.pauseTimer=nil
        Motion.stop(self)
        DS.fade(self,0)
        self.paused=false
        if self:IsShown() then self:Hide() end
    end)
    t:Hide()
    function t:Notify(text)
        self.label:SetText(text)
        local enter=not self:IsShown() or self.closing
        self.closing=false
        if enter then
            self.paused=false
            card:EnableMouse(true)
            self:Show()
            DS.appear(self,"toast",position)
        end
        self.pauseTimer=Motion.after(self,o.duration or 2,dismiss,paint)
        if self.paused then self.pauseTimer(true) end
    end
    return t
end
