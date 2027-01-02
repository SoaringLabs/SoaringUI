-- Elevated popover surface (dropdown menus, floating overlays)
function DS.createPopover(parent, opts)
    local pop = DS.createSurface(parent, {
        x = opts.x,
        y = opts.y,
        w = opts.w,
        h = opts.h,
        bg = "bgDropdown",
        border = "borderDropdown",
    })
    local anchor=opts.anchor or (opts.centerMotion and parent)
    local position,above
    pop:ClearAllPoints()
    pop:SetClampedToScreen(true)
    DS.raiseOverlay(pop)
    local progress, goal = 0, 0
    local function render(value)
        progress = value
        pop:SetAlpha(value)
        if position then
            position(1-value)
        elseif anchor then
            local y=Motion.transform(pop,"menu",1-value)
            if above then
                pop:SetPoint("BOTTOM",anchor,"TOP",0,4/pop:GetScale()-y)
            else
                pop:SetPoint("TOP",anchor,"BOTTOM",0,y-4/pop:GetScale())
            end
        else
            pop:SetPoint("TOPLEFT",parent,"TOPLEFT",opts.x or 0,-(opts.y or 0)+motionDistances.overlayY*(1-value))
        end
        if opts.trigger and opts.trigger.SetOpenProgress then opts.trigger:SetOpenProgress(value) end
    end
    local function finish()
        if goal == 0 then pop:Hide() end
    end
    function pop:IsOpen() return goal == 1 end
    function pop:SetOpen(open, instant)
        instant=instant or opts.animate==false
        if open == self:IsOpen() then
            if instant and self:IsShown() then Motion.stop(self); render(goal); finish() end
            return
        end
        goal = open and 1 or 0
        if open and opts.atCursor then
            position=cursorPosition(self,parent,opts,opts.edge or 6)
        elseif open and anchor then
            local bottom,top=anchor:GetBottom(),anchor:GetTop()
            if bottom and top then
                local scale=anchor:GetEffectiveScale()
                local below=bottom*scale
                local available=UIParent:GetHeight()*UIParent:GetEffectiveScale()-top*scale
                above=below<(self:GetHeight()+4)*parent:GetEffectiveScale() and available>below
            end
        end
        if opts.trigger and opts.trigger.SetOpen then opts.trigger:SetOpen(open,instant) end
        watchMenu(self,opts,open)
        self:EnableMouse(open)
        if self.SetItemsEnabled then self:SetItemsEnabled(open) end
        if open then self:Show() end
        Motion.tween(self,"menu",progress,goal,render,finish,instant)
    end
    function pop:Open() self:SetOpen(true) end
    function pop:Close() self:SetOpen(false) end
    pop:HookScript("OnHide",function(self)
        if goal==1 then
            self:SetOpen(false,true)
        elseif progress>0 then
            -- The owner can disappear before a closing tween reaches zero.
            Motion.stop(self)
            render(0)
        end
    end)
    render(0)
    pop:Hide()
    attachMenu(pop,opts)
    return pop
end
