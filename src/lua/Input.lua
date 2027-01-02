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
            w=18,h=18,animate=opts.animate,variant="ghost",icon="close",iconSize=9,iconOnly=true,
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
