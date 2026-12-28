-- Text and multiline fields share the same hover/focus precedence.
local function fieldFeedback(box,edit,opts)
    local hovered,focused=false,false
    local tint=Motion.colors("control",function(edge) box.border:SetColor(edge) end)
    local function sync(snap)
        tint(snap or opts.animate==false,focused and "borderFocus" or hovered and "borderControlHover" or "borderControl")
    end
    local function hover() hovered=true; sync() end
    local function leave() hovered=false; sync() end
    box:EnableMouse(true)
    box:SetScript("OnMouseDown",function() edit:SetFocus() end)
    box:SetScript("OnEnter",hover)
    box:SetScript("OnLeave",leave)
    edit:SetScript("OnEnter",hover)
    edit:SetScript("OnLeave",leave)
    edit:SetScript("OnEditFocusGained",function() focused=true; sync() end)
    edit:SetScript("OnEditFocusLost",function() focused=false; sync() end)
    box:HookScript("OnHide",function()
        hovered,focused=false,false
        edit:ClearFocus()
        sync(true)
    end)
    sync(true)
end

function DS.createTextArea(parent, opts)
    local box = DS.createSurface(parent, {
        x=opts.x, y=opts.y, w=opts.w, h=opts.h, bg="bgInput", border="borderControl",
    })
    local hint = DS.createText(box, {
        x=10, y=9, w=opts.w-20, h=opts.h-18, wrap=true, valign="TOP",
        text=opts.placeholder, style="body", color="textFaint",
    })
    local edit = CreateFrame("EditBox", nil, box)
    edit:SetPoint("TOPLEFT", 10, -9)
    edit:SetSize(opts.w-20, opts.h-18)
    edit:SetAutoFocus(false)
    edit:SetMultiLine(true)
    edit:SetMaxLetters(opts.maxLetters or 240)
    edit:SetMaxBytes(opts.maxBytes or 720)
    edit:SetFont(FONT_PATH, DS.type.body.size, "")
    DS.setTextColor(edit, "textPrimary")
    fieldFeedback(box,edit,opts)
    local normalizing, lastText = false, nil
    edit:SetScript("OnTextChanged",function(self)
        if normalizing then return end
        local text = self:GetText() or ""
        if not opts.multiline and text:find("[\r\n]") then
            local pos = self.GetCursorPosition and self:GetCursorPosition()
            -- Cursor offsets are bytes. A pasted CRLF collapses to one space.
            if pos then pos = #(text:sub(1,pos):gsub("[\r\n]+"," ")) end
            normalizing = true
            local ok, err = pcall(self.SetText, self, (text:gsub("[\r\n]+"," ")))
            normalizing = false
            if not ok then error(err, 0) end
            text = self:GetText() or ""
            if pos and self.SetCursorPosition then self:SetCursorPosition(math.min(#text,pos)) end
        end
        hint:SetShown(text=="")
        if text == lastText then return end
        lastText = text
        if opts.onChange then opts.onChange(text) end
    end)
    if not opts.multiline then edit:SetScript("OnEnterPressed",function(self) self:ClearFocus() end) end
    edit:SetScript("OnEscapePressed",opts.onEscape or function(self) self:ClearFocus() end)
    return edit
end

-- Compact search input with icon, placeholder, inline clear button and focus framing
function DS.createSearchBox(parent, opts)
    opts = opts or {}
    local w = opts.w or 238
    local h = opts.h or 26
    local box = DS.createSurface(parent, {
        x = opts.x,
        y = opts.y,
        w = w,
        h = h,
        bg = "bgInput",
        border = "borderControl",
    })
    box:EnableMouse(true)
    box._focused = false
    box._hovered = false
    box._clearHover = false
    box._suppress = false

    local searchIcon = DS.createIcon(box, "search", {
        size = 11,
        color = "textFaint",
        point = "LEFT",
        relTo = box,
        relPoint = "LEFT",
        ox = 8,
    })

    local edit = CreateFrame("EditBox", nil, box)
    edit:SetPoint("TOPLEFT", box, "TOPLEFT", 26, 0)
    edit:SetPoint("BOTTOMRIGHT", box, "BOTTOMRIGHT", -24, 0)
    edit:SetSize(math.max(1, w - 50), h)
    edit:SetAutoFocus(false)
    edit:SetMaxLetters(opts.maxLetters or 64)
    edit:SetFont(FONT_PATH, opts.fontSize or DS.type.control.size, "")
    DS.setTextColor(edit, "textPrimary")

    local placeholder = DS.createText(box, {
        x = 26,
        y = 0,
        w = math.max(1, w - 50),
        h = h,
        style = "control",
        size = opts.fontSize,
        color = "textFaint",
        align = "LEFT",
        text = opts.placeholder or "",
    })

    local clearBtn
    local tint=Motion.colors("control",function(edge,ink)
        box.border:SetColor(edge)
        searchIcon:SetColor(ink)
    end)
    local function syncVisual(snap)
        local hover=box._hovered or box._clearHover
        tint(snap or opts.animate==false,
            box._focused and "borderFocus" or hover and "borderControlHover" or "borderControl",
            box._focused and "accent" or hover and "textMuted" or "textFaint")
    end

    clearBtn = DS.createButton(box, {
        w = 18,
        h = 18,
        variant = "ghost",
        icon = "close",
        iconSize = 9,
        iconOnly = true,
        onEnter = function() box._clearHover = true; syncVisual() end,
        onLeave = function() box._clearHover = false; syncVisual() end,
        onClick = function()
            box._clearHover = false
            box:SetValue("")
            if edit.SetFocus then edit:SetFocus() end
            syncVisual()
        end,
    })
    clearBtn:ClearAllPoints()
    clearBtn:SetPoint("RIGHT", box, "RIGHT", -4, 0)
    clearBtn:SetFrameLevel(edit:GetFrameLevel() + 2)
    clearBtn:Hide()

    local function syncEmpty()
        local text = edit:GetText() or ""
        local hasText = text ~= ""
        placeholder:SetShown(not hasText)
        if box._hasText~=hasText then
            box._hasText=hasText
            clearBtn:EnableMouse(hasText)
            if opts.animate==false then clearBtn:SetShown(hasText)
            elseif hasText then
                clearBtn:Show()
                DS.appear(clearBtn,"control")
            elseif clearBtn:IsShown() then DS.disappear(clearBtn,"control") end
        end
        if not hasText and box._clearHover then
            box._clearHover = false
            syncVisual()
        end
    end

    box:SetScript("OnEnter", function() box._hovered = true; syncVisual() end)
    box:SetScript("OnLeave", function() box._hovered = false; syncVisual() end)
    box:SetScript("OnMouseDown", function()
        if edit.SetFocus then edit:SetFocus() end
    end)

    edit:SetScript("OnEnter", function() box._hovered = true; syncVisual() end)
    edit:SetScript("OnLeave", function() box._hovered = false; syncVisual() end)
    edit:SetScript("OnEditFocusGained", function()
        box._focused = true
        syncVisual()
    end)
    edit:SetScript("OnEditFocusLost", function()
        box._focused = false
        syncVisual()
    end)
    edit:SetScript("OnTextChanged", function(self)
        syncEmpty()
        if not box._suppress and opts.onChange then
            opts.onChange(self:GetText() or "")
        end
    end)
    edit:SetScript("OnEscapePressed", function(self)
        self:ClearFocus()
        if opts.onEscape then opts.onEscape(self) end
    end)
    edit:SetScript("OnEnterPressed", function(self)
        self:ClearFocus()
    end)
    box:SetScript("OnHide", function()
        box._focused = false
        box._hovered = false
        box._clearHover = false
        edit:ClearFocus()
        syncVisual(true)
    end)

    function box:GetValue()
        return edit:GetText() or ""
    end

    function box:SetValue(text, silent)
        local value = text or ""
        if (edit:GetText() or "") == value then
            syncEmpty()
            return
        end
        box._suppress = silent == true
        edit:SetText(value)
        box._suppress = false
        syncEmpty()
    end

    function box:ClearFocus()
        edit:ClearFocus()
        box._focused = false
        syncVisual()
    end

    box.edit = edit
    box.placeholder = placeholder
    box.clearBtn = clearBtn
    box.icon = searchIcon
    syncEmpty()
    syncVisual()
    return box
end

-- Centered empty-state panel for zero-row views
