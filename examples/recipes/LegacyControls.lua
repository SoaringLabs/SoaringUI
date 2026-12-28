-- Optional bridge for addons that still use the old search field, controlled chip, empty view and status badge.
-- Load after SoaringUI.lua, before the addon's own UI files.
local _, ns = ...
local UI = ns.SoaringUI

function UI.createSearchBox(parent, opts)
    local input={w=238,h=26,maxLetters=64}
    for key,value in pairs(opts or {}) do input[key]=value end
    input.icon="search"
    input.clearable=true
    return UI.createInput(parent,input)
end

function UI.createToggleChip(parent, opts)
    local chip=UI.createCheckbox(parent,{
        variant="chip",x=opts.x,y=opts.y,w=opts.w or 112,h=opts.h,
        label=opts.label,animate=opts.animate,
    })
    chip.GetChecked=chip.GetValue
    chip._checked=chip:GetValue()
    function chip:SetChecked(value,snap)
        self:SetValue(value,snap)
        self._checked=self:GetValue()
    end
    chip:SetScript("OnClick",function() if opts.onClick then opts.onClick() end end)
    return chip
end

function UI.createEmptyState(parent, opts)
    local boxW,boxH = opts.w or 400,opts.h or 300
    local box = UI.createSurface(parent,{x=opts.x or 0,y=opts.y or 0,w=boxW,h=boxH})
    box:Hide()

    local padX = opts.padX or 40
    local textW = math.max(80, boxW - 2 * padX)
    local accentRule = box:CreateTexture(nil, "ARTWORK")
    accentRule:SetSize(28, 2)
    UI.setFill(accentRule, "accentDim")

    local title = UI.createText(box, {
        w = textW,
        h = 22,
        style = "body",
        color = "textSecondary",
        align = "CENTER",
    })

    local wrapSubtitle = opts.wrapSubtitle == true
    local subtitle = UI.createText(box, {
        w = textW,
        h = wrapSubtitle and 36 or 20,
        style = "caption",
        color = "textFaint",
        align = "CENTER",
        valign = wrapSubtitle and "TOP" or "MIDDLE",
        wrap = wrapSubtitle,
        maxLines = wrapSubtitle and 2 or nil,
        spacing = wrapSubtitle and 2 or nil,
    })
    box.title = title
    box.subtitle = subtitle

    local hasDetail = true
    local function layout(h)
        local centerY = math.floor(h / 2) - (hasDetail and 24 or 11)
        accentRule:ClearAllPoints()
        accentRule:SetPoint("TOP", 0, -(centerY - 12))
        title:ClearAllPoints()
        title:SetPoint("TOPLEFT", padX, -centerY)
        subtitle:ClearAllPoints()
        subtitle:SetPoint("TOPLEFT", padX, -(centerY + 24))
    end

    function box:SetBoxHeight(nextH)
        boxH = nextH
        self:SetHeight(nextH)
        layout(nextH)
    end

    function box:SetMessage(heading, detail)
        title:SetText(heading or "")
        subtitle:SetText(detail or "")
        local showDetail = detail ~= nil and detail ~= ""
        if hasDetail ~= showDetail then
            hasDetail = showDetail
            layout(boxH)
        end
    end

    layout(boxH)
    return box
end

-- Titlebar status badge (hides cleanly when empty)
function UI.createStatusBadge(parent, opts)
    local holder = CreateFrame("Frame", nil, parent)
    holder:SetPoint("TOPLEFT", opts.x or 0, -(opts.y or 0))
    holder:SetSize(opts.w or 360, opts.h or 24)
    holder:Hide()

    local dot = holder:CreateTexture(nil, "OVERLAY")
    dot:SetPoint("LEFT", 0, 0)
    dot:SetSize(5, 5)
    UI.setFill(dot, "textMuted")

    local text = UI.createText(holder, {
        x = 11,
        y = 0,
        w = math.max(1, (opts.w or 360) - 11),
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
        UI.setFill(dot, palette.dot)
        UI.setTextColor(text, palette.text)
        text:SetText(msg)
        self:Show()
    end

    holder.label = text
    return holder
end
