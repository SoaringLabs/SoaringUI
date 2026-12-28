-- Text and multiline fields share the same hover/focus precedence.
local function fieldFeedback(box,edit,opts,icon)
    local hovered,focused=false,false
    local tint=Motion.colors("control",function(edge,ink)
        box.border:SetColor(edge)
        if icon then icon:SetColor(ink) end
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
    local changed=fieldValue(edit,edit,opts)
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
        changed(text)
    end)
    if not opts.multiline then edit:SetScript("OnEnterPressed",function(self) self:ClearFocus() end) end
    edit:SetScript("OnEscapePressed",opts.onEscape or function(self) self:ClearFocus() end)
    edit:SetValue(opts.value,true)
    return edit
end

function DS.createInput(parent, opts)
    opts=opts or {}
    local w,h=opts.w or 200,opts.h or 28
    local left,right=opts.icon and 26 or 8,opts.clearable and 24 or 8
    local box=DS.createSurface(parent,{x=opts.x,y=opts.y,w=w,h=h,bg="bgInput",border="borderControl"})
    if opts.icon then
        box.icon=DS.createIcon(box,opts.icon,{size=11,color="textFaint",point="LEFT",ox=8})
    end
    local edit=CreateFrame("EditBox",nil,box)
    edit:SetPoint("TOPLEFT",box,"TOPLEFT",left,0)
    edit:SetPoint("BOTTOMRIGHT",box,"BOTTOMRIGHT",-right,0)
    edit:SetAutoFocus(false)
    edit:SetMaxLetters(opts.maxLetters or 128)
    edit:SetFont(FONT_PATH,opts.fontSize or DS.type.control.size,"")
    DS.setTextColor(edit,"textPrimary")
    box.placeholder=DS.createText(box,{
        x=left,y=0,w=math.max(1,w-left-right),h=h,text=opts.placeholder or "",
        style="control",size=opts.fontSize,color="textFaint",
    })
    local sync=fieldFeedback(box,edit,opts,box.icon)
    local changed=fieldValue(box,edit,opts)
    local clear
    if opts.clearable then
        clear=DS.createButton(box,{
            w=18,h=18,variant="ghost",icon="close",iconSize=9,iconOnly=true,
            onEnter=function() box._clearHover=true; sync() end,
            onLeave=function() box._clearHover=false; sync() end,
            onClick=function()
                box:SetValue("")
                box:SetFocus()
            end,
        })
        clear:SetPoint("RIGHT",box,"RIGHT",-4,0)
        clear:SetFrameLevel(edit:GetFrameLevel()+2)
        clear:EnableMouse(false)
        clear:Hide()
        box.clearBtn=clear
    end
    local hasText=false
    edit:SetScript("OnTextChanged",function()
        local text=box:GetValue()
        local filled=text~=""
        box.placeholder:SetShown(not filled)
        if clear and filled~=hasText then
            hasText=filled
            clear:EnableMouse(filled)
            if not filled then box._clearHover=false; sync() end
            if opts.animate==false then clear:SetShown(filled)
            elseif filled then clear:Show(); DS.appear(clear,"control")
            else DS.disappear(clear,"control") end
        end
        changed(text)
    end)
    edit:SetScript("OnEscapePressed",function()
        edit:ClearFocus()
        if opts.onEscape then opts.onEscape(edit) end
    end)
    edit:SetScript("OnEnterPressed",function()
        edit:ClearFocus()
        if opts.onSubmit then opts.onSubmit(box:GetValue()) end
    end)
    box:SetValue(opts.value,true)
    return box
end
