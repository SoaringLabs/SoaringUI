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
        if currentW~=w then thumb:SetWidth(w) end
        currentW = w
        current = x
        thumb:SetPoint("TOPLEFT", x, -inset)
    end
    local function finish()
        Motion.stop(thumb)
        place(goal, goalW)
    end
    local function slide(progress)
        place(origin + (goal-origin)*progress, originW + (goalW-originW)*progress)
    end
    thumb:Show()
    local buttons = {}
    for i, label in ipairs(opts.labels) do
        local button = DS.createButton(track, {
            x=offsets[i], y=0, w=widths[i], h=height, label=label,
            fontSize=12, variant="segment",colorMotion="control",
            animate=opts.animate,pressFeedback=opts.pressFeedback~=false,
            onClick=function() opts.onSelect(i) end,
        })
        button:SetFrameLevel(thumb:GetFrameLevel()+1)
        buttons[i] = button
    end
    track.buttons = buttons
    function track:SetControlEnabled(enabled)
        for _, button in ipairs(buttons) do button:SetControlEnabled(enabled) end
    end
    local tint=Motion.colors("segment",function(bg,rim) thumb:SetSurface(bg,rim) end)
    local function style(index,snap)
        local neutral = index == 1 and opts.neutralFirst ~= false
        tint(snap,neutral and "segmentIdle" or "segmentGold",
            neutral and "borderControlHover" or "segmentRim")
    end
    thumb:SetScript("OnHide",function()
        finish()
        if track.selected then style(track.selected,true) end
    end)
    function track:Select(index, snap)
        snap=snap or opts.animate==false
        if self.selected==index and not snap then return end
        local previous = self.selected
        snap = snap or not previous
        self.selected = index
        style(index,snap)
        if snap then
            for i,button in ipairs(buttons) do button:SetState(i == index and "active" or "default",true) end
        else
            buttons[previous]:SetState("default")
            buttons[index]:SetState("active")
        end
        origin, goal = current, offsets[index]
        originW, goalW = currentW, widths[index]
        if snap or (origin == goal and originW == goalW) then finish()
        else Motion.tween(thumb,"segment",0,1,slide) end
    end
    return track
end
