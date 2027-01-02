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

    local progress
    local tint,tintKey=Motion.colors("control",function(bg,edge,arrow,ink)
        b:SetSurface(bg,edge)
        if arrow then chevron:SetColor(arrow) end
        if ink then DS.setTextColor(label,ink) end
    end)
    local function sync(snap)
        local hover=b._hovered or b._clearHover
        tint(snap or opts.animate==false or opts.colorMotion==false,b._open and "bgControlSubtle" or hover and "bgControl" or "bgInput",
            b._open and "borderFocus" or hover and "borderControlHover" or "borderControl",
            b._open and "accentBright" or hover and "textPrimary" or "textMuted",
            b._hasValue and "textPrimary" or "textMuted")
        -- The host can update the label after starting a menu exit. Keep
        -- that new palette on the same timeline as the moving chevron.
        local goal=b._open and 1 or 0
        if progress and progress~=goal then Motion.matchDuration(tintKey,"menu",progress,goal) end
    end

    -- Shares exact RIGHT/CENTER vertical centerline (oy = 0) with chevron
    local clearBtn = DS.createButton(b, {
        w = 18,
        h = 18,
        variant = "ghost",
        icon = "close",
        iconSize = 9,
        iconOnly = true,
        animate = opts.animate,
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

    b:SetScript("OnEnter", function() b._hovered = true; sync() end)
    b:SetScript("OnHide", function()
        b._hovered,b._clearHover=false,false
        sync(true)
    end)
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
        if not showClear then self._clearHover=false end
        sync()
    end

    function b:SetOpen(open,instant)
        self._open = open == true
        local goal=self._open and 1 or 0
        sync(instant or progress==goal or DS.motion.menu==0)
    end

    function b:SetOpenProgress(value)
        if value==progress then return end
        progress=value
        chevron:SetChevronProgress(value)
    end

    b.caption = label
    b.chevron = chevron
    b.clearBtn = clearBtn
    b:SetValue(nil)
    return b
end
