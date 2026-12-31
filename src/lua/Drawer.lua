-- Only the sliding face moves. The viewport clips both edges to the host.
function DS.createDrawer(parent, o)
    o = o or {}
    local left = o.side == "left"
    assert(not o.side or left or o.side == "right", "Drawer side must be left or right")
    local w, h = o.w or 260, o.h or parent:GetHeight()
    local distance = o.distance or w
    assert(distance>=0 and distance<=w, "Drawer distance must be between zero and its width")
    local anchor = left and "TOPLEFT" or "TOPRIGHT"
    local panel = DS.createSurface(parent, {w=w, h=h})
    panel:SetPoint(anchor, parent, anchor, o.x or 0, -(o.y or 0))
    panel:SetClipsChildren(true)
    DS.raiseOverlay(panel)
    panel:Hide()
    local face = DS.createSurface(panel, {
        w=w, h=h, padding=o.padding or 12, bg=o.bg or "bgFrame",
        border=o.border or "borderDropdown", borderSize=o.borderSize,
    })
    face:EnableMouse(true)
    face:EnableMouseWheel(true)
    panel.face, panel.body = face, face.content
    local interaction = {
        stack=o.stack, closeOnEscape=o.closeOnEscape, anchor=o.anchor,
        closeOnOutside=o.closeOnOutside == true,
    }
    local open, progress = false, 0
    local function paint(value)
        progress = value
        face:SetPoint("TOPLEFT", panel, "TOPLEFT", (left and -distance or distance)*(1-value), 0)
        if distance<w then face:SetAlpha(value) end
    end
    local function finish()
        if not open then panel:Hide() end
    end
    function panel:IsOpen() return open end
    function panel:SetOpen(value, instant)
        value = not not value
        if value == open and not instant then return false end
        local changed = value ~= open
        open = value
        if open then self:Show() end
        watchMenu(self, interaction, open)
        Motion.tween(self, "drawer", progress, open and 1 or 0, paint, finish, instant)
        return changed
    end
    function panel:Open(instant) return self:SetOpen(true, instant) end
    function panel:Close(instant) return self:SetOpen(false, instant) end
    panel:SetScript("OnHide", function(self)
        open = false
        Motion.stop(self)
        watchMenu(self, interaction, false)
        paint(0)
        if self:IsShown() then self:Hide() end
    end)
    if o.stack then o.stack:Attach(panel, interaction) end
    paint(0)
    return panel
end
