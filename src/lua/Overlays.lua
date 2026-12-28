local function closeOnEscape(self,key)
    if InCombatLockdown() then return end
    self:SetPropagateKeyboardInput(key~="ESCAPE")
    if key=="ESCAPE" then self:Close() end
end

local function bindEscape(frame,enabled)
    if enabled and not InCombatLockdown() then
        frame:SetPropagateKeyboardInput(true)
        frame:SetScript("OnKeyDown",closeOnEscape)
    else
        frame:SetScript("OnKeyDown",nil)
    end
end

local function watchMenu(frame,opts,active)
    bindEscape(frame,active and opts.closeOnEscape~=false)
    if opts.closeOnOutside==false then return end
    -- Hosts may already handle game events on the menu itself.
    if active then
        if not frame._outside then
            local listener=CreateFrame("Frame",nil,frame)
            frame._outside=listener
            listener:SetScript("OnEvent",function()
                local anchor=opts.anchor or opts.trigger
                if not frame:IsMouseOver() and not (anchor and anchor:IsMouseOver()) then frame:Close() end
            end)
        end
        frame._outside:RegisterEvent("GLOBAL_MOUSE_DOWN")
    elseif frame._outside then
        frame._outside:UnregisterEvent("GLOBAL_MOUSE_DOWN")
    end
end

local function cursorPosition(frame,parent,spec,edge)
    local w,h=frame:GetWidth(),frame:GetHeight()
    local parentW = parent:GetWidth() or 940
    local parentH = parent:GetHeight() or 560
    local x, anchorY = spec.fallbackX or edge, spec.fallbackY or edge
    local usedCursor = false
    if spec.atCursor ~= false and GetCursorPosition then
        local scale = parent:GetEffectiveScale()
        local left, top = parent:GetLeft(), parent:GetTop()
        if scale and scale > 0 and left and top then
            local cx, cy = GetCursorPosition()
            if cx and cy then
                local lx = cx / scale - left
                local ly = top - cy / scale
                if lx >= 0 and lx <= parentW and ly >= 0 and ly <= parentH then
                    x, anchorY = lx, ly
                    usedCursor = true
                end
            end
        end
    end

    local gap = usedCursor and 2 or 0
    local posX = x + gap
    if posX + w > parentW - edge then
        posX = x - w - gap
    end
    posX = math.max(edge, math.min(parentW - edge - w, math.floor(posX + 0.5)))

    local flippedUp = false
    local posY = anchorY + gap
    if posY + h > parentH - edge then
        posY = anchorY - h - gap
        flippedUp = true
    end
    posY = math.max(edge, math.min(parentH - edge - h, math.floor(posY + 0.5)))

    local sign = flippedUp and -1 or 1
    return function(rem)
        frame:ClearAllPoints()
        local shift=Motion.transform(frame,"menu",rem)
        local scale=frame:GetScale()
        frame:SetPoint("TOPLEFT",parent,"TOPLEFT",(posX+w*(1-scale)/2)/scale,-posY/scale+sign*shift)
    end
end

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
        if goal==1 then self:SetOpen(false,true) end
    end)
    render(0)
    pop:Hide()
    return pop
end

-- Compact elevated context menu (dynamic sizing, edge-flipping, menu motion, ESC close)
function DS.createContextMenu(parent, opts)
    opts = opts or {}
    local minW = opts.minW or 176
    local maxW = opts.maxW or 264
    local padX = opts.padX or 12
    local padTop = opts.padTop or 8
    local padBottom = opts.padBottom or 4
    local rowH = opts.rowH or 28
    local edge = opts.edge or 6

    local menu = DS.createSurface(parent, {
        w = minW,
        h = 40,
        bg = "bgDropdown",
        border = "borderDropdown",
    })
    DS.raiseOverlay(menu)
    menu:SetClampedToScreen(true)
    menu:EnableMouse(true)
    menu:EnableMouseWheel(true)
    menu:Hide()

    local topAccent = menu:CreateTexture(nil, "ARTWORK")
    topAccent:SetPoint("TOPLEFT", 1, -1)
    topAccent:SetPoint("TOPRIGHT", -1, -1)
    topAccent:SetHeight(1)
    DS.setFill(topAccent, "accentBorder")

    menu.title = DS.createText(menu, {
        x = padX,
        y = padTop,
        w = minW - 2 * padX,
        h = 18,
        style = "body",
        color = "textPrimary",
        align = "LEFT",
        valign = "TOP",
        wrap = true,
        maxLines = 2,
        spacing = 2,
    })
    if menu.title.SetNonSpaceWrap then menu.title:SetNonSpaceWrap(true) end

    local divider = DS.addDivider(menu, "HORIZONTAL", {
        insetLeft = 8,
        insetRight = 8,
        color = "borderSubtle",
    })

    local items = {}
    menu.items = items

    function menu:AddItem(spec)
        local btn
        btn = DS.createButton(menu, {
            colorMotion = opts.colorMotion,
            x = 1,
            y = 0,
            w = minW - 2,
            h = rowH,
            variant = spec.variant or "menuItem",
            textStyle = "control",
            align = "LEFT",
            padLeft = padX - 1,
            padRight = spec.hasMeta and 38 or (padX - 1),
            icon = spec.icon,
            iconSize = spec.iconSize or 12,
            iconGap = spec.iconGap or 7,
            label = spec.label or "",
            onClick = function(...)
                if menu:IsOpen() and spec.onClick then spec.onClick(...) end
            end,
        })
        if spec.hasMeta then
            btn.meta = DS.createText(btn, {
                w = 34,
                h = rowH,
                style = "caption",
                align = "RIGHT",
                color = "textMuted",
            })
            btn.meta:SetPoint("RIGHT", btn, "RIGHT", -(padX - 1), 0)
            local baseApply = btn.ApplyStyle
            function btn:ApplyStyle()
                baseApply(self)
                DS.setTextColor(self.meta, (self._hovered and self._enabled and not self._suppressHover)
                    and "textSecondary" or "textMuted")
            end
            btn:ApplyStyle()
        end
        btn:Show()
        items[#items + 1] = btn
        return btn
    end

    local function measureWidth(fs)
        return (fs.GetUnboundedStringWidth and fs:GetUnboundedStringWidth()) or fs:GetStringWidth() or 0
    end

    function menu:IsOpen()
        return self:IsShown() and not self.closing
    end

    local function deactivate(self)
        watchMenu(self,opts,false)
        for _, item in ipairs(items) do
            if item._hovered then
                item._hovered = false
                item:ApplyStyle()
            elseif item.meta then
                DS.setTextColor(item.meta, "textMuted")
            end
        end
        if self._onHide then self._onHide(self) end
    end

    function menu:Close()
        if not self:IsOpen() then return end
        self.closing = true
        deactivate(self)
        for _, item in ipairs(items) do item:EnableMouse(false) end
        DS.disappear(self, "menu", self.position)
    end

    menu:SetScript("OnHide", function(self)
        DS.fade(self, 1)
        if not self.closing then deactivate(self) end
        self.closing = false
        self:SetScale(1)
    end)

    function menu:Open(spec)
        self.closing = false
        for _, item in ipairs(items) do item:EnableMouse(true) end
        spec = spec or {}
        self.title:SetWidth(0)
        self.title:SetHeight(0)
        self.title:SetText(spec.title or "")
        if spec.titleRGB then
            self.title:SetTextColor(spec.titleRGB[1], spec.titleRGB[2], spec.titleRGB[3])
        else
            DS.setTextColor(self.title, spec.titleColor or "accentBright")
        end

        local neededW = math.ceil(measureWidth(self.title)) + 2 * padX + 2
        for _, item in ipairs(items) do
            if item:IsShown() ~= false then
                local labelW = math.ceil(measureWidth(item.caption))
                local textX = (padX - 1) + (item.icon and (item._iconSize + item._iconGap) or 0)
                local metaText = item.meta and item.meta:GetText()
                local metaW = metaText and metaText ~= "" and math.ceil(measureWidth(item.meta)) or 0
                local rightPad = metaW > 0 and (metaW + padX + 8) or (padX - 1)
                item._nextPadR = rightPad
                neededW = math.max(neededW, 2 + textX + labelW + rightPad + 4)
            end
        end

        local w = math.max(minW, math.min(maxW, math.ceil(neededW)))
        local contentW = w - 2 * padX
        self.title:ClearAllPoints()
        self.title:SetPoint("TOPLEFT", self, "TOPLEFT", padX, -padTop)
        self.title:SetWidth(contentW)
        self.title:SetHeight(0)
        local titleH = math.max(18, math.min(38, math.ceil(self.title:GetStringHeight() or 0)))
        self.title:SetHeight(titleH)

        local divY = padTop + titleH + 6
        divider:ClearAllPoints()
        divider:SetPoint("TOPLEFT", self, "TOPLEFT", 8, -divY)
        divider:SetPoint("TOPRIGHT", self, "TOPRIGHT", -8, -divY)

        local y = divY + 1 + 4
        for _, item in ipairs(items) do
            if item:IsShown() ~= false then
                item:ClearAllPoints()
                item:SetPoint("TOPLEFT", self, "TOPLEFT", 1, -y)
                item:SetButtonWidth(w - 2, item._nextPadR)
                y = y + rowH
            end
        end

        local h = y + padBottom
        self:SetSize(w, h)

        self.position = cursorPosition(self,parent,spec,edge)
        self:Show()
        watchMenu(self,opts,true)
        DS.appear(self, "menu", self.position)
    end

    return menu
end

-- A single chat message that wraps visually and normalizes pasted line breaks.
