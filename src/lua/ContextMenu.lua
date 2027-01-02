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
    local colorMotion=opts.colorMotion
    if colorMotion==nil then colorMotion="row" end

    function menu:AddItem(spec)
        local btn
        btn = DS.createButton(menu, {
            colorMotion = colorMotion,
            animate = opts.animate,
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
            -- Host-owned counters can be read or repainted during the event.
            -- Include them in the row transition only on explicit opt-in.
            local metaTint=opts.colorMotion and opts.animate~=false and
                Motion.colors(colorMotion,function(ink) DS.setTextColor(btn.meta,ink) end)
            function btn:ApplyStyle(instant)
                baseApply(self,instant)
                local ink=self._hovered and self._enabled and not self._suppressHover
                    and "textSecondary" or "textMuted"
                if metaTint then metaTint(instant,ink)
                else DS.setTextColor(self.meta,ink) end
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
            if item._hovered or item.meta then
                item._hovered = false
                item:ApplyStyle(true)
            end
        end
        if self._onHide then self._onHide(self) end
    end

    function menu:Close()
        if not self:IsOpen() then return end
        self.closing = true
        deactivate(self)
        for _, item in ipairs(items) do item:EnableMouse(false) end
        if opts.animate==false then self:Hide()
        else DS.disappear(self, "menu", self.position) end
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
        if opts.animate==false then self.position(0)
        else DS.appear(self, "menu", self.position) end
    end

    attachMenu(menu,opts)
    return menu
end
