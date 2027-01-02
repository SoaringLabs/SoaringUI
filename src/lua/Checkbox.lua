local function chipCheckbox(parent, opts)
    local w = opts.w or 150
    local h = opts.h or DS.size.controlMd
    local b=DS.createSurface(parent,{kind="Button",x=opts.x,y=opts.y,w=w,h=h})
    local face=DS.createSurface(b,{w=w,h=h})
    face:SetPoint("TOPLEFT",b,"TOPLEFT",0,0)
    face:EnableMouse(false)
    b.face=face
    b.bg=DS.addFill(b,"bgInput")
    b.bg:ClearAllPoints()
    b.bg:SetAllPoints(face)
    b.border=DS.addBorder(b,"borderControl",1,nil,face)
    b._hovered=false

    local checkBox = DS.createSurface(face, {
        w = 12,
        h = 12,
        bg = "bgControlSubtle",
        border = "borderControlHover",
    })
    checkBox:EnableMouse(false)
    checkBox:SetPoint("RIGHT", face, "RIGHT", -10, 0)

    local checkMark = DS.createIcon(checkBox, "check", {
        size = 9,
        thickness = 1.45,
        color = "accentBright",
        point = "CENTER",
    })
    checkMark:SetCheckProgress(0)
    b.checkMark=checkMark

    local label = DS.createText(b, {
        w = w - 38,
        h = h,
        style = "control",
        align = "LEFT",
        text = opts.label or "",
    })
    label:SetPoint("LEFT", face, "LEFT", 10, 0)

    local tint=Motion.colors("control",function(bg,rim,box,edge,text,ink)
        b:SetSurface(bg,rim)
        checkBox:SetSurface(box,edge)
        if text then DS.setTextColor(label,text) end
        if ink then checkMark:SetColor(ink) end
    end)
    local function sync(snap)
        local hover=b._hovered
        if b.value then
            tint(snap,hover and "accentSoft" or "accentTint",hover and "borderFocus" or "accentBorder",
                "bgControlActive","accent",hover and "textPrimary" or "accentBright",hover and "textPrimary" or "accentBright")
        else
            tint(snap,hover and "bgControl" or "bgInput",hover and "borderControlHover" or "borderControl",
                "bgControlSubtle",hover and "borderControlHover" or "borderControl",hover and "textSecondary" or "textMuted","accentBright")
        end
    end
    local progress=0
    local function draw(v)
        progress=math.max(0,math.min(1,v))
        checkMark:SetCheckProgress(progress)
    end
    local function paint(snap)
        sync(snap)
        Motion.tween(checkMark,"check",progress,b.value and 1 or 0,draw,nil,snap)
    end
    b:SetScript("OnEnter",function() b._hovered=true; sync(opts.animate==false) end)
    b:SetScript("OnLeave",function() b._hovered=false; sync(opts.animate==false) end)
    b:SetScript("OnHide",function() b._hovered=false; paint(true) end)
    if opts.animate~=false then Motion.press(b,face) end
    return bindToggle(b,opts,paint)
end

local function createCheck(rail)
    return DS.createIcon(rail,"check",{size=10,color="accentBright",point="CENTER"})
end

function DS.createCheckbox(parent,o)
    if o.variant=="chip" then return chipCheckbox(parent,o) end
    return toggle(parent,o,createCheck)
end
