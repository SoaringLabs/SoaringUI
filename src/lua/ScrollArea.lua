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
