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
        b:SetSurface(bg,edge)
        DS.setTextColor(b.caption,text)
        if b.icon then b.icon:SetColor(icon) end
        if b.cells then
            for _,cell in ipairs(b.cells) do DS.setTextColor(cell,text) end
        end
    end
    local tint
    if opts.animate~=false and (opts.pressFeedback or opts.colorMotion) then
        tint=Motion.colors(opts.colorMotion or "control",paint)
    end
    function b:ApplyStyle(instant)
        local p=resolvePalette()
        local bg,text=p.bg,p.text
        -- Only the sliding indicator paints a sidebar background.
        if opts.movingSelection then bg="transparent" end
        if self.cells then
            if self._state=="active" then text="accentBright"
            elseif self._hovered then bg="rowHover" end
        end
        if tint then tint(instant,bg,p.border,text,p.icon or text)
        else paint(bg,p.border,text,p.icon or text) end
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
        if not tint and opts.animate~=false and not self._suppressHover then DS.appear(self.bg, "control") end
        if opts.onEnter then opts.onEnter(self) end
    end)
    b:SetScript("OnLeave", function(self)
        self._hovered = false
        self:ApplyStyle()
        if opts.onLeave then opts.onLeave(self) end
    end)
    b:SetScript("OnHide", function(self)
        if self._hovered or tint then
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

function DS.createSlidingSegments(parent, opts)
    local height, inset = opts.h, 2
    local widths, offsets, total = {}, {}, 0
    for i in ipairs(opts.labels) do
        widths[i] = opts.widths and opts.widths[i] or opts.width
        offsets[i] = inset + total
        total = total + widths[i]
    end
    local track = DS.createSurface(parent, {
        x=opts.x, y=opts.y, w=total + 2*inset, h=height,
        bg="bgInput", border="borderControl",
    })
    local thumb = DS.createSurface(track, {
        w=widths[1], h=height-2*inset, bg="segmentIdle", border="borderControlHover",
    })
    track.thumb = thumb
    thumb:EnableMouse(false)
    local current, origin, goal = inset, inset, inset
    local currentW, originW, goalW = widths[1], widths[1], widths[1]
    local function place(x, w)
        currentW = w
        thumb:SetWidth(w)
        current = x
        thumb:ClearAllPoints()
        thumb:SetPoint("TOPLEFT", x, -inset)
    end
    local function finish()
        Motion.stop(thumb)
        place(goal, goalW)
    end
    local function slide(progress)
        place(origin + (goal-origin)*progress, originW + (goalW-originW)*progress)
    end
    thumb:SetScript("OnHide", finish)
    thumb:Show()
    local buttons = {}
    for i, label in ipairs(opts.labels) do
        local button = DS.createButton(track, {
            x=offsets[i], y=0, w=widths[i], h=height, label=label,
            fontSize=12, variant="segment",
            pressFeedback=opts.pressFeedback,
            onMouseDown=not opts.pressFeedback and function(b) b.caption:SetPoint("TOPLEFT",0,-1) end or nil,
            onClick=function() opts.onSelect(i) end,
        })
        button:SetFrameLevel(thumb:GetFrameLevel()+1)
        if not opts.pressFeedback then
            local function reset(b) b.caption:SetPoint("TOPLEFT",0,0) end
            button:SetScript("OnMouseUp",reset)
            button:HookScript("OnHide",reset)
        end
        buttons[i] = button
    end
    track.buttons = buttons
    function track:SetControlEnabled(enabled)
        for _, button in ipairs(buttons) do button:SetControlEnabled(enabled) end
    end
    local tint=Motion.colors("segment",function(bg,rim) thumb:SetSurface(bg,rim) end)
    function track:Select(index, snap)
        if self.selected == index then
            if snap then finish() end
            return
        end
        local initial = self.selected == nil
        self.selected = index
        local neutral = index == 1 and opts.neutralFirst ~= false
        tint(initial or snap or not opts.pressFeedback,neutral and "segmentIdle" or "segmentGold",
            neutral and "borderControlHover" or "segmentRim")
        for i, button in ipairs(buttons) do
            button:SetState(i == index and "active" or "default",initial or snap)
        end
        origin, goal = current, offsets[index]
        originW, goalW = currentW, widths[index]
        if initial or snap or origin == goal then finish()
        else Motion.tween(thumb,"segment",0,1,slide) end
    end
    return track
end

-- Segmented two-part toggle + cycle control (e.g. Auto-Refresh ON/OFF | 15s)
function DS.createSegmentedControl(parent, opts)
    local h = opts.h or DS.size.controlSm
    local leftW = opts.leftW or 96
    local rightW = opts.rightW or 56
    local box = DS.createSurface(parent, {
        x = opts.x,
        y = opts.y,
        w = leftW + rightW,
        h = h,
        bg = "bgControlSubtle",
        border = "borderControl",
    })

    local left = CreateFrame("Button", nil, box)
    left:SetPoint("TOPLEFT", 1, -1)
    left:SetSize(leftW - 1, h - 2)
    left.bg = DS.addFill(left, "transparent")

    local dot = left:CreateTexture(nil, "OVERLAY")
    dot:SetPoint("LEFT", 9, 0)
    dot:SetSize(5, 5)
    DS.setFill(dot, "textFaint")

    local leftLabel = DS.createText(left, {
        x = 20,
        y = 0,
        w = leftW - 24,
        h = h - 2,
        style = "caption",
        size = 11,
        align = "LEFT",
        text = opts.leftLabel or "",
    })

    DS.addDivider(box, "VERTICAL", { x = leftW, insetTop = 3, insetBottom = 3, color = "borderSubtle" })

    local right = CreateFrame("Button", nil, box)
    right:SetPoint("TOPLEFT", leftW + 1, -1)
    right:SetSize(rightW - 2, h - 2)
    right.bg = DS.addFill(right, "transparent")

    local rightLabel = DS.createText(right, {
        x = 0,
        y = 0,
        w = rightW - 2,
        h = h - 2,
        style = "caption",
        size = 11,
        align = "CENTER",
        text = opts.rightLabel or "",
    })

    box._active = false
    box._leftHover = false
    box._rightHover = false

    local function sync()
        if box._active then
            box.border:SetColor(box._leftHover and "success" or "successBorder")
            DS.setFill(dot, box._leftHover and "successBright" or "success")
            DS.setFill(left.bg, box._leftHover and "successHover" or "successBg")
            DS.setTextColor(leftLabel, box._leftHover and "successBright" or "success")
            DS.setFill(right.bg, box._rightHover and "ghostHover" or "transparent")
            DS.setTextColor(rightLabel, box._rightHover and "textPrimary" or "textSecondary")
        else
            box.border:SetColor((box._leftHover or box._rightHover) and "borderControlHover" or "borderControl")
            DS.setFill(dot, box._leftHover and "textMuted" or "textFaint")
            DS.setFill(left.bg, box._leftHover and "ghostHover" or "transparent")
            DS.setTextColor(leftLabel, box._leftHover and "textPrimary" or "textMuted")
            DS.setFill(right.bg, box._rightHover and "ghostHover" or "transparent")
            DS.setTextColor(rightLabel, box._rightHover and "textPrimary" or "textMuted")
        end
    end

    left:SetScript("OnEnter", function() box._leftHover = true; sync(); DS.appear(left.bg, "control") end)
    left:SetScript("OnLeave", function() box._leftHover = false; sync() end)
    left:SetScript("OnClick", function() if opts.onLeftClick then opts.onLeftClick() end end)

    right:SetScript("OnEnter", function() box._rightHover = true; sync(); DS.appear(right.bg, "control") end)
    right:SetScript("OnLeave", function() box._rightHover = false; sync() end)
    right:SetScript("OnClick", function() if opts.onRightClick then opts.onRightClick() end end)

    function box:SetActive(active)
        self._active = active == true
        sync()
    end
    function box:SetRightLabel(text)
        rightLabel:SetText(text or "")
    end

    sync()
    return box
end

-- Toggle chip with geometric checkbox indicator
function DS.createToggleChip(parent, opts)
    local w = opts.w or 112
    local h = opts.h or DS.size.controlMd
    local b=DS.createSurface(parent,{kind="Button",x=opts.x,y=opts.y,w=w,h=h})
    local face=DS.createSurface(b,{w=w,h=h})
    face:SetPoint("TOPLEFT",b,"TOPLEFT",0,0)
    face:EnableMouse(false)
    b.face=face
    b.bg=DS.addFill(b,"bgInput")
    b.bg:ClearAllPoints()
    b.bg:SetAllPoints(face)
    b.border=DS.addBorder(b,"borderControl",1,nil,face)
    b._checked,b._hovered=false,false

    local checkBox = DS.createSurface(face, {
        w = 12,
        h = 12,
        bg = "bgControlSubtle",
        border = "borderControlHover",
    })
    checkBox:EnableMouse(false)
    checkBox:SetPoint("RIGHT", face, "RIGHT", -10, 0)

    local checkMark = DS.createIcon(checkBox, "check", {
        size = 9,
        thickness = 1.45,
        color = "accentBright",
        point = "CENTER",
    })
    checkMark:SetCheckProgress(0)
    b.checkMark=checkMark

    local label = DS.createText(b, {
        w = w - 38,
        h = h,
        style = "control",
        align = "LEFT",
        text = opts.label or "",
    })
    label:SetPoint("LEFT", face, "LEFT", 10, 0)

    local tint=Motion.colors("control",function(bg,rim,box,edge,text,ink)
        b:SetSurface(bg,rim)
        checkBox:SetSurface(box,edge)
        DS.setTextColor(label,text)
        checkMark:SetColor(ink)
    end)
    local function sync(snap)
        local hover=b._hovered
        if b._checked then
            tint(snap,hover and "accentSoft" or "accentTint",hover and "borderFocus" or "accentBorder",
                "bgControlActive","accent",hover and "textPrimary" or "accentBright",hover and "textPrimary" or "accentBright")
        else
            tint(snap,hover and "bgControl" or "bgInput",hover and "borderControlHover" or "borderControl",
                "bgControlSubtle",hover and "borderControlHover" or "borderControl",hover and "textSecondary" or "textMuted","accentBright")
        end
    end
    local progress=0
    local function draw(v)
        progress=math.max(0,math.min(1,v))
        checkMark:SetCheckProgress(progress)
    end
    function b:GetChecked() return self._checked end
    function b:SetChecked(checked,snap)
        self._checked=checked==true
        sync(snap or opts.animate==false)
        Motion.tween(checkMark,"check",progress,self._checked and 1 or 0,draw,nil,snap or opts.animate==false)
    end
    b:SetScript("OnEnter",function() b._hovered=true; sync(opts.animate==false) end)
    b:SetScript("OnLeave",function() b._hovered=false; sync(opts.animate==false) end)
    b:SetScript("OnClick",function() if opts.onClick then opts.onClick() end end)
    b:SetScript("OnHide",function() b._hovered=false; b:SetChecked(b._checked,true) end)
    if opts.animate~=false then Motion.press(b,face) end
    sync(true)
    return b
end

-- Dropdown trigger with inline clear action & frameless thin-line chevron on a shared vertical centerline
function DS.createSelectTrigger(parent, opts)
    local w = opts.w or 206
    local h = opts.h or DS.size.controlMd
    local b = DS.createSurface(parent, {
        kind = "Button",
        x = opts.x,
        y = opts.y,
        w = w,
        h = h,
        bg = "bgInput",
        border = "borderControl",
    })
    b._open = false
    b._hovered = false
    b._clearHover = false
    b._hasValue = false

    local label = DS.createText(b, {
        w = w - 34,
        h = h,
        style = "control",
        align = "LEFT",
        text = opts.placeholder or "",
    })
    label:SetPoint("LEFT", b, "LEFT", 10, 0)

    -- Independently centered against RIGHT edge of trigger; never affected by text baseline/length
    local chevron = DS.createIcon(b, "chevron", {
        size = 10,
        thickness = 1.4,
        direction = "down",
        color = "textMuted",
        point = "RIGHT",
        relTo = b,
        relPoint = "RIGHT",
        ox = -9,
        oy = 0,
    })

    local tint=Motion.colors("control",function(bg,edge,arrow,ink)
        b:SetSurface(bg,edge)
        chevron:SetColor(arrow)
        DS.setTextColor(label,ink)
    end)
    local function sync(snap)
        local hover=b._hovered or b._clearHover
        tint(snap or not opts.colorMotion,b._open and "bgControlSubtle" or hover and "bgControl" or "bgInput",
            b._open and "borderFocus" or hover and "borderControlHover" or "borderControl",
            b._open and "accentBright" or hover and "textPrimary" or "textMuted",
            b._hasValue and "textPrimary" or "textMuted")
    end

    -- Shares exact RIGHT/CENTER vertical centerline (oy = 0) with chevron
    local clearBtn = DS.createButton(b, {
        w = 18,
        h = 18,
        variant = "ghost",
        icon = "close",
        iconSize = 9,
        iconOnly = true,
        onEnter = function() b._clearHover = true; sync() end,
        onLeave = function() b._clearHover = false; sync() end,
        onClick = function()
            if opts.onClear then opts.onClear() end
        end,
    })
    clearBtn:ClearAllPoints()
    clearBtn:SetPoint("RIGHT", b, "RIGHT", -24, 0)
    clearBtn:SetFrameLevel(b:GetFrameLevel() + 2)
    clearBtn:Hide()

    b:SetScript("OnEnter", function() b._hovered = true; sync(); if not opts.colorMotion then DS.appear(b.bg, "control") end end)
    b:SetScript("OnLeave", function() b._hovered = false; sync() end)
    b:SetScript("OnClick", function() if opts.onClick then opts.onClick() end end)

    function b:SetValue(text, iconWidth, trailingWidth)
        self._hasValue = text ~= nil and text ~= ""
        label:SetText(self._hasValue and text or (opts.placeholder or ""))
        local showClear = self._hasValue and opts.onClear ~= nil
        if iconWidth then
            label:ClearAllPoints()
            label:SetPoint("LEFT", b, "LEFT", 10 + iconWidth, 0)
        end
        label:SetWidth(w - (showClear and 56 or 34) - (iconWidth or 0) - (trailingWidth or 0))
        clearBtn:SetShown(showClear)
        sync()
    end

    function b:SetOpen(open,instant)
        self._open = open == true
        sync(instant)
    end

    function b:SetOpenProgress(value)
        chevron:SetChevronProgress(value)
    end

    b.caption = label
    b.chevron = chevron
    b.clearBtn = clearBtn
    b:SetValue(nil)
    return b
end

-- Titlebar status badge (hides cleanly when empty)
function DS.createStatusBadge(parent, opts)
    local holder = CreateFrame("Frame", nil, parent)
    holder:SetPoint("TOPLEFT", opts.x or 0, -(opts.y or 0))
    holder:SetSize(opts.w or 360, opts.h or 24)
    holder:Hide()

    DS.addDivider(holder, "VERTICAL", { x = 0, insetTop = 5, insetBottom = 5, color = "borderSubtle" })

    local dot = holder:CreateTexture(nil, "OVERLAY")
    dot:SetPoint("LEFT", 10, 0)
    dot:SetSize(5, 5)
    DS.setFill(dot, "textMuted")

    local text = DS.createText(holder, {
        x = 21,
        y = 0,
        w = (opts.w or 360) - 24,
        h = opts.h or 24,
        style = "caption",
        size = 11,
        color = "textMuted",
        align = "LEFT",
    })

    local TONES = {
        success = { dot = "success", text = "success" },
        info    = { dot = "textMuted", text = "textMuted" },
        busy    = { dot = "accent",    text = "accentBright" },
        warning = { dot = "warning",   text = "warning" },
        danger  = { dot = "danger",    text = "danger" },
    }

    function holder:SetStatus(msg, tone)
        if not msg or msg == "" then
            text:SetText("")
            self:Hide()
            return
        end
        local palette = TONES[tone or "info"] or TONES.info
        DS.setFill(dot, palette.dot)
        DS.setTextColor(text, palette.text)
        text:SetText(msg)
        self:Show()
    end

    holder.label = text
    return holder
end

-- Reusable ScrollArea with slim bronze thumb that hides when content fits
function DS.createScrollArea(parent, opts)
    local x = opts.x or 0
    local y = opts.y or 0
    local w = opts.w or 300
    local h = opts.h or 300
    local step = opts.step or DS.size.rowHeight
    local trackOffset = opts.trackOffset or 2

    local view = CreateFrame("ScrollFrame", nil, parent)
    view:SetPoint("TOPLEFT", x, -y)
    view:SetSize(w, h)

    local child = CreateFrame("Frame", nil, view)
    child:SetSize(w, h)
    view:SetScrollChild(child)
    view:EnableMouseWheel(true)

    local track = DS.createSurface(parent, {
        x = x + w + trackOffset,
        y = y,
        w = DS.size.scrollW,
        h = h,
        bg = "scrollTrack",
    })
    local thumb = DS.createSurface(track, {
        x = 0,
        y = 0,
        w = DS.size.scrollW,
        h = h,
        bg = "scrollThumb",
    })
    track:Hide()

    local viewHeight = h
    local contentHeight = h

    local function syncThumb(offset)
        local range = math.max(0, contentHeight - viewHeight)
        if range <= 0 then
            track:Hide()
            return
        end
        track:Show()
        local thumbH = math.max(28, math.floor(viewHeight * viewHeight / contentHeight))
        local maxTravel = math.max(1, viewHeight - thumbH)
        local ratio = math.max(0, math.min(1, (offset or 0) / range))
        thumb:SetHeight(thumbH)
        thumb:ClearAllPoints()
        thumb:SetPoint("TOP", 0, -math.floor(ratio * maxTravel))
    end

    view:SetScript("OnMouseWheel", function(self, delta)
        local range = self.GetVerticalScrollRange and self:GetVerticalScrollRange()
            or math.max(0, contentHeight - viewHeight)
        local nextY = math.max(0, math.min(range, self:GetVerticalScroll() - delta * step))
        self:SetVerticalScroll(nextY)
        syncThumb(nextY)
        if opts.onScroll then opts.onScroll(nextY) end
    end)

    view:SetScript("OnVerticalScroll", function(_, offset)
        syncThumb(offset)
    end)

    local api = { view = view, child = child, track = track, thumb = thumb }

    function api:SetViewportHeight(nextH)
        viewHeight = nextH
        view:SetHeight(nextH)
        track:SetHeight(nextH)
        syncThumb(view:GetVerticalScroll())
    end

    function api:SetContentHeight(nextH)
        contentHeight = math.max(viewHeight, nextH)
        child:SetHeight(contentHeight)
        syncThumb(view:GetVerticalScroll())
    end

    function api:ScrollTo(offset)
        local range = math.max(0, contentHeight - viewHeight)
        local clamped = math.max(0, math.min(range, offset or 0))
        view:SetVerticalScroll(clamped)
        syncThumb(clamped)
    end

    function api:GetScroll()
        return view:GetVerticalScroll()
    end

    return api
end

