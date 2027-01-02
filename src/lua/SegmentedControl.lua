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

    local tint=Motion.colors("control",function(edge,indicator,lbg,link,rbg,rink)
        if edge then box.border:SetColor(edge) end
        if indicator then DS.setFill(dot,indicator) end
        if lbg then DS.setFill(left.bg,lbg) end
        if link then DS.setTextColor(leftLabel,link) end
        if rbg then DS.setFill(right.bg,rbg) end
        if rink then DS.setTextColor(rightLabel,rink) end
    end)
    local function sync(snap)
        local active,l,r=box._active,box._leftHover,box._rightHover
        local edge=active and (l and "success" or "successBorder")
            or ((l or r) and "borderControlHover" or "borderControl")
        local dotColor=active and (l and "successBright" or "success") or (l and "textMuted" or "textFaint")
        local bg=active and (l and "successHover" or "successBg") or (l and "ghostHover" or "transparent")
        tint(snap or opts.animate==false, edge, dotColor, bg, active and dotColor or (l and "textPrimary" or "textMuted"),
            r and "ghostHover" or "transparent",r and "textPrimary" or "textMuted")
    end
    local function bindHover(button,key)
        button:SetScript("OnEnter",function() box[key]=true; sync() end)
        button:SetScript("OnLeave",function() box[key]=false; sync() end)
        button:SetScript("OnHide",function() box[key]=false; sync(true) end)
    end
    bindHover(left,"_leftHover")
    bindHover(right,"_rightHover")
    left:SetScript("OnClick", function() if opts.onLeftClick then opts.onLeftClick() end end)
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
