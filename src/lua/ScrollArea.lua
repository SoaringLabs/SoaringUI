-- A native pixel viewport using the same thumb as standalone row-based lists.
function DS.createScrollArea(parent, opts)
    opts = opts or {}
    local x, y = opts.x or 0, opts.y or 0
    local w, h = opts.w or 300, opts.h or 300
    local view = CreateFrame("ScrollFrame", nil, parent)
    view:SetPoint("TOPLEFT", x, -y)
    view:SetSize(w, h)
    local child = CreateFrame("Frame", nil, view)
    child:SetSize(w, h)
    view:SetScrollChild(child)
    view:EnableMouseWheel(true)

    local track = DS.createScrollbar(parent, {
        x=x+w+(opts.trackOffset or 2), y=y, h=h,
        minThumb=28, animate=opts.animate~=false, step=opts.step or DS.size.rowHeight, snap=false,
        onChange=function(value)
            view:SetVerticalScroll(value)
            if opts.onScroll then opts.onScroll(value) end
        end,
    })
    local api = {view=view, child=child, track=track, thumb=track.thumb}
    local contentHeight, hidden = h, false
    local function layout()
        child:SetHeight(math.max(h, contentHeight))
        local value = track:SetRange(h, contentHeight, view:GetVerticalScroll())
        if value ~= view:GetVerticalScroll() then view:SetVerticalScroll(value) end
        if hidden then track:Hide() end
    end
    view:SetScript("OnMouseWheel", function(_, delta) track:Wheel(delta) end)
    view:SetScript("OnVerticalScroll", function(_, value) track:SetValue(value, true) end)
    view:HookScript("OnHide", function() hidden=true; track:Hide() end)
    view:HookScript("OnShow", function() hidden=false; layout() end)

    function api:SetViewportHeight(nextH)
        h = nextH
        view:SetHeight(h)
        track:SetHeight(h)
        layout()
    end

    function api:SetContentHeight(nextH)
        contentHeight = nextH
        layout()
    end

    function api:ScrollTo(offset)
        track:SetValue(offset or 0, true)
        view:SetVerticalScroll(track:GetValue())
    end

    function api:GetScroll()
        return view:GetVerticalScroll()
    end

    return api
end
