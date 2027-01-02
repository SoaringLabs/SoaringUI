-- Text and multiline fields share the same hover/focus precedence.
local function fieldFeedback(box,edit,opts,icon)
    local hovered,focused=false,false
    local tint=Motion.colors("control",function(edge,ink)
        if edge then box.border:SetColor(edge) end
        if icon and ink then icon:SetColor(ink) end
    end)
    local function sync(snap)
        local over=hovered or box._clearHover
        tint(snap or opts.animate==false,
            focused and "borderFocus" or over and "borderControlHover" or "borderControl",
            focused and "accent" or over and "textMuted" or "textFaint")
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
        hovered,focused,box._clearHover=false,false,false
        edit:ClearFocus()
        sync(true)
    end)
    sync(true)
    return sync
end

-- Keep the native EditBox accessible, including on the legacy TextArea return value.
local function fieldValue(control,edit,opts)
    local silent=false
    control.edit=edit
    function control:GetValue() return edit:GetText() or "" end
    function control:SetValue(value,quiet)
        value=value or ""
        if self:GetValue()==value then return end
        local previous=silent
        silent=quiet==true
        edit:SetText(value)
        silent=previous
    end
    if control~=edit then
        function control:SetFocus() edit:SetFocus() end
        function control:ClearFocus() edit:ClearFocus() end
    end
    return function(text)
        if not silent and opts.onChange then opts.onChange(text) end
    end
end
