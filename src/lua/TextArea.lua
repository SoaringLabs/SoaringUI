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
