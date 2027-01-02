-- Zero-based offsets. The units may be whole rows or pixels; the thumb only
-- needs a visible extent and a total, independent of the host's data model.
function DS.createScrollbar(parent, o)
    o = o or {}
    local w, h = o.w or DS.size.scrollW, o.h or 140
    local bar = DS.createSurface(parent, {x=o.x, y=o.y, w=w, h=h, bg="scrollTrack"})
    local thumb = DS.createSurface(bar, {w=w, h=h, bg="scrollThumb"})
    bar.thumb = thumb
    local visible, total, value, limit = 0, 0, 0, 0
    local travel, offset, grab, hovered = 0, nil, nil, false

    -- Standalone host scrollbars expose their grip state synchronously.
    -- Composite scroll areas opt into tinting without delaying native dragging.
    local color=o.animate and Motion.colors("control",function(bg) thumb:SetSurface(bg) end)
    local function tint(snap)
        local bg=(hovered or grab) and "scrollThumbHover" or "scrollThumb"
        if color then color(snap,bg) else thumb:SetSurface(bg) end
    end
    if color then tint(true) end
    local function stop(snap)
        grab = nil
        bar:SetScript("OnUpdate", nil)
        tint(snap)
    end
    local function position()
        local nextOffset = limit > 0 and math.floor(value / limit * travel + 0.5) or 0
        if offset==nextOffset then return end
        offset=nextOffset
        thumb:SetPoint("TOP", 0, -offset)
    end
    function bar:GetValue() return value end
    function bar:SetValue(nextValue, silent)
        if o.snap ~= false then nextValue = math.floor(nextValue + 0.5) end
        nextValue = math.max(0, math.min(limit, nextValue))
        if nextValue == value then return false end
        value = nextValue
        position()
        if not silent and o.onChange then o.onChange(value) end
        return true
    end
    local function layout()
        local height = bar:GetHeight()
        local size = total > 0 and math.floor(height * visible / total) or height
        -- Leave travel even in very short viewports.
        size = math.min(math.max(o.minThumb or 20, size), math.max(1, height-1))
        travel = math.max(0, height-size)
        thumb:SetSize(bar:GetWidth(), size)
        position()
        if limit <= 0 or travel == 0 then stop(); bar:Hide() else bar:Show() end
    end
    function bar:SetRange(page, count, nextValue)
        assert(page >= 0 and count >= 0, "Scrollbar extents must be non-negative")
        if visible ~= page or total ~= count then stop() end
        visible, total = page, count
        limit = page > 0 and math.max(0, count-page) or 0
        self:SetValue(nextValue or value, true)
        layout()
        return value
    end
    function bar:Wheel(delta)
        return self:SetValue(value - delta * (o.step or 1))
    end

    local function cursor()
        local top, scale = bar:GetTop(), bar:GetEffectiveScale()
        if not top or not scale or scale <= 0 then return end
        local _, y = GetCursorPosition()
        if y then return top - y / scale end
    end
    local function drag()
        if IsMouseButtonDown and not IsMouseButtonDown("LeftButton") then stop(); return end
        local y = cursor()
        if not y or not grab or travel <= 0 then stop(); return end
        bar:SetValue((y - grab) * limit / travel)
    end
    if bar.SetHitRectInsets then bar:SetHitRectInsets(-2, -2, 0, 0) end
    bar:EnableMouse(true)
    bar:EnableMouseWheel(true)
    bar:SetScript("OnMouseWheel", bar.Wheel)
    bar:SetScript("OnMouseDown", function(self, button)
        if button ~= "LeftButton" or travel <= 0 or limit <= 0 then return end
        local y = cursor()
        if not y then return end
        local size = thumb:GetHeight()
        grab = y >= offset and y <= offset+size and (y - value/limit*travel) or size/2
        tint()
        self:SetScript("OnUpdate", drag)
        if y < offset or y > offset+size then drag() end
    end)
    bar:SetScript("OnMouseUp", function(_, button) if button == "LeftButton" then stop() end end)
    bar:SetScript("OnEnter", function() hovered=true; tint() end)
    bar:SetScript("OnLeave", function() hovered=false; tint() end)
    bar:SetScript("OnHide", function() hovered=false; stop(true) end)
    bar:SetScript("OnSizeChanged", function() stop(); layout() end)
    bar:SetRange(o.visible or 0, o.total or 0, o.value or 0)
    return bar
end
