-- Typography primitive
function DS.createText(parent, opts)
    opts = opts or {}
    local preset = DS.type[opts.style or "control"] or DS.type.control
    local fs = parent:CreateFontString(nil, opts.layer or "OVERLAY", "GameFontHighlight")
    if opts.x ~= nil or opts.y ~= nil then
        fs:SetPoint("TOPLEFT", opts.x or 0, -(opts.y or 0))
    end
    if opts.w and opts.h then
        fs:SetSize(opts.w, opts.h)
    end
    fs:SetJustifyH(opts.align or "LEFT")
    if fs.SetJustifyV then
        fs:SetJustifyV(opts.valign or "MIDDLE")
    end
    fs:SetWordWrap(opts.wrap == true)
    if opts.maxLines then fs:SetMaxLines(opts.maxLines) end
    if opts.spacing then fs:SetSpacing(opts.spacing) end
    fs:SetFont(FONT_PATH, opts.size or preset.size, "")
    DS.setTextColor(fs, opts.color or preset.color)
    fs:SetText(opts.text or "")
    return fs
end
