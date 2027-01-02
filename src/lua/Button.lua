function DS.createButton(parent, opts)
    opts = opts or {}
    local btnW = opts.w or 60
    local btnH = opts.h or DS.size.controlSm
    local b = DS.createSurface(parent, {
        kind = "Button", x = opts.x, y = opts.y, w = btnW, h = btnH,
    })
    b._variant = opts.variant or "secondary"
    local standard = b._variant=="primary" or b._variant=="secondary"
        or b._variant=="ghost" or b._variant=="danger"
    local press = opts.pressFeedback
    if press==nil then press=standard and (opts.align or "CENTER")=="CENTER" and not opts.onMouseDown end

    -- Move the entire face together. The outer button remains the hit target.
    local face=b
    if press and opts.animate~=false then
        face=CreateFrame("Frame",nil,b)
        face:EnableMouse(false)
        face:SetPoint("TOPLEFT",b,"TOPLEFT",0,0)
        face:SetPoint("BOTTOMRIGHT",b,"BOTTOMRIGHT",0,0)
    end
    b.face=face
    b.bg=DS.addFill(b,"transparent")
    if face~=b then b.bg:ClearAllPoints(); b.bg:SetAllPoints(face) end
    b.border=DS.addBorder(b,"transparent",nil,nil,face)
    b._state = opts.state or "default"
    b._enabled = true
    b._hovered = false
    b._parentHovered = false
    b._iconOnly = opts.iconOnly == true
    b._iconShown = opts.icon ~= nil and (opts.iconShown ~= false)
    b._iconSize = opts.iconSize or 12
    b._iconGap = opts.iconGap or 5
    b._align = opts.align or "CENTER"

    local padL = opts.padLeft or 0
    local padR = opts.padRight or 0
    b._padL = padL
    b._padR = padR
    b.caption = DS.createText(b, {
        x = padL,
        y = 0,
        w = math.max(1, btnW - padL - padR),
        h = btnH,
        style = opts.textStyle or "control",
        size = opts.fontSize,
        align = b._align,
        text = opts.label or "",
    })
    if face~=b then
        b.caption:ClearAllPoints()
        b.caption:SetPoint("TOPLEFT",face,"TOPLEFT",padL,0)
    end
    if b._iconOnly then
        b.caption:Hide()
    end

    if opts.icon then
        b.icon = DS.createIcon(b, opts.icon, {
            size = b._iconSize,
            thickness = opts.iconThickness,
            color = opts.iconColor or "textMuted",
            point = "CENTER",
        })
        b.icon:SetShown(b._iconShown)
    end

    local function layoutContent()
        local w = b:GetWidth() or btnW
        local leftPad, rightPad = b._padL, b._padR
        if not b.icon then
            b.caption:SetSize(math.max(1, w - leftPad - rightPad), btnH)
            return
        end
        if b._iconOnly then
            b.icon:ClearAllPoints()
            b.icon:SetPoint("CENTER", face, "CENTER", 0, 0)
            b.icon:SetShown(b._iconShown)
            return
        end
        if not b._iconShown then
            b.icon:Hide()
            b.caption:ClearAllPoints()
            b.caption:SetPoint("TOPLEFT", face, "TOPLEFT", leftPad, 0)
            b.caption:SetSize(math.max(1, w - leftPad - rightPad), btnH)
            b.caption:SetJustifyH(b._align)
            return
        end
        b.icon:Show()
        if b._align == "LEFT" then
            local iconX = leftPad > 0 and leftPad or 8
            local textX = iconX + b._iconSize + b._iconGap
            b.icon:ClearAllPoints()
            b.icon:SetPoint("LEFT", face, "LEFT", iconX, opts.iconOffsetY or 0)
            b.caption:ClearAllPoints()
            b.caption:SetPoint("LEFT", face, "LEFT", textX, 0)
            b.caption:SetSize(math.max(1, w - textX - rightPad), btnH)
            b.caption:SetJustifyH("LEFT")
        else
            b.caption:SetWidth(w)
            local textW = b.caption:GetStringWidth() or 0
            if textW <= 0 then
                textW = opts.fallbackTextW or 24
            end
            textW = math.min(textW, math.max(1, w - b._iconSize - b._iconGap - 8))
            local totalW = b._iconSize + b._iconGap + textW
            local startX = math.max(5, math.floor((w - totalW) / 2 + 0.5))
            local textX = startX + b._iconSize + b._iconGap
            b.icon:ClearAllPoints()
            b.icon:SetPoint("LEFT", face, "LEFT", startX, opts.iconOffsetY or 0)
            b.caption:ClearAllPoints()
            b.caption:SetPoint("LEFT", face, "LEFT", textX, 0)
            b.caption:SetSize(math.max(1, w - textX - 4), btnH)
            b.caption:SetJustifyH("LEFT")
        end
    end

    if opts.accentBar then
        b.accentBar = DS.addAccentBar(face, 2, opts.accentInset or 0)
    end
    if opts.underline then
        b.underline = face:CreateTexture(nil, "OVERLAY")
        b.underline:SetPoint("BOTTOMLEFT", padL, 0)
        b.underline:SetPoint("BOTTOMRIGHT", -padR, 0)
        b.underline:SetHeight(2)
        b.underline:Hide()
    end

    local function resolvePalette()
        local map = BUTTON_STYLES[b._variant] or BUTTON_STYLES.secondary
        if b._state == "disabled" then return map.disabled or map.default end
        if not b._enabled then
            if b.underline and map.disabled then return map.disabled or map.default end
            return map[b._state] or map.disabled or map.default
        end
        if b._suppressHover then return map[b._state] or map.default end
        if b._state == "contacted" then
            if b._hovered or b._parentHovered then
                return map.contactedHover or map.contacted
            end
            return map.contacted
        end
        if b._state == "active" then
            if b._hovered and map.activeHover then return map.activeHover end
            return map.active or map.default
        end
        if b._state == "busy" then
            return map.busy or map.default
        end
        if b._hovered then return map.hover or map.default end
        if b._parentHovered and map.parentHover then return map.parentHover end
        return map.default
    end

    local function paint(bg,edge,text,icon)
        if bg or edge then b:SetSurface(bg,edge) end
        if text then DS.setTextColor(b.caption,text) end
        if b.icon and icon then b.icon:SetColor(icon) end
        if text and b.cells then
            for _,cell in ipairs(b.cells) do DS.setTextColor(cell,text) end
        end
    end
    local tint,tintKey
    -- Hosts can paint a row themselves between ApplyStyle calls. Our own
    -- row controls request a tint explicitly so a late tick cannot overwrite it.
    if opts.animate~=false and opts.colorMotion~=false and (standard or opts.pressFeedback or opts.colorMotion) then
        tint,tintKey=Motion.colors(opts.colorMotion or "control",paint)
    end
    function b:ApplyStyle(instant)
        local p=resolvePalette()
        local bg,text=p.bg,p.text
        -- Selection belongs to the moving indicator. The hover wash is independent.
        if opts.movingSelection then
            bg=self._enabled and self._hovered and not self._suppressHover and "ghostHover" or "transparent"
        end
        if self.cells then
            if self._state=="active" then text="accentBright"
            elseif self._hovered then bg="rowHover" end
        end
        local icon=b.icon and (p.icon or text) or "transparent"
        if tint then tint(instant,bg,p.border,text,icon)
        else paint(bg,p.border,text,icon) end
        if self.accentBar then
            self.accentBar:SetAccent(self._state == "active" and "accent" or nil)
        end
        if self.underline then
            DS.setFill(self.underline, self._enabled and "accent" or "accentDim")
            self.underline:SetShown(self._state == "active")
        end
    end

    function b:SetLabel(text)
        self.caption:SetText(text or "")
        -- Text-only controls may reserve space for a separate level label.
        if self.icon then layoutContent() end
    end

    function b:SetButtonWidth(width, rightPad)
        if rightPad ~= nil then self._padR = rightPad end
        self:SetWidth(width)
        layoutContent()
    end

    function b:SetIconShown(shown)
        if not self.icon then return end
        local flag = shown == true
        if self._iconShown == flag then return end
        self._iconShown = flag
        layoutContent()
    end

    function b:SetVariant(variant)
        self._variant = variant
        self:ApplyStyle()
    end

    function b:SetState(state, instant)
        self._state = state or "default"
        if self.icon and self.icon.SetBusy then self.icon:SetBusy(self._state == "busy", instant) end
        -- Preserve synchronous programmatic updates on ordinary host buttons.
        if instant==nil and standard and not opts.colorMotion and not opts.pressFeedback then instant=true end
        self:ApplyStyle(instant)
    end

    function b:SetParentHovered(flag, suppressHover)
        self._suppressHover = suppressHover == true
        self._parentHovered = flag == true and not self._suppressHover
        self:ApplyStyle()
    end

    function b:SetControlEnabled(enabled)
        self._enabled = enabled ~= false
        self:SetEnabled(self._enabled)
        if not self._enabled then self._hovered = false end
        self:ApplyStyle()
    end

    b:SetScript("OnEnter", function(self)
        self._hovered = true
        self:ApplyStyle()
        if opts.onEnter then opts.onEnter(self) end
    end)
    b:SetScript("OnLeave", function(self)
        self._hovered = false
        self:ApplyStyle()
        if opts.onLeave then opts.onLeave(self) end
    end)
    b:SetScript("OnHide", function(self)
        if self._hovered or (tintKey and Motion.pending(tintKey)) then
            self._hovered = false
            self:ApplyStyle(true)
        end
    end)
    if opts.onMouseDown then b:SetScript("OnMouseDown",opts.onMouseDown) end
    if face~=b then Motion.press(b,face) end
    if opts.pulseOnClick and b.icon and b.icon.SetBusy and opts.animate~=false then
        local clock=CreateFrame("Frame",nil,b)
        clock:SetSize(1,1)
        clock:SetPoint("CENTER")
        local function settle()
            if b._state~="busy" then b.icon:SetBusy(false) end
        end
        clock:SetScript("OnHide",function()
            Motion.stop(clock)
            if b._state~="busy" then b.icon:SetBusy(false,true) end
        end)
        b:SetScript("OnClick",function(self,...)
            self.icon:SetBusy(true)
            Motion.after(clock,DS.motion.refreshPulse,settle)
            if opts.onClick then opts.onClick(self,...) end
        end)
    elseif opts.onClick then
        b:SetScript("OnClick", opts.onClick)
    end

    layoutContent()
    b:ApplyStyle()
    return b
end
