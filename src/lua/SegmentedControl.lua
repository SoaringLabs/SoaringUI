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
