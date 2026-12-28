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
