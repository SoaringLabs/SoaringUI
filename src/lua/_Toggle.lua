-- Value controls share one contract. SetValue(value, true) never emits onChange.
local function bindToggle(b,o,render)
    function b:GetValue() return self.value end
    function b:SetValue(v,silent)
        v=not not v
        if v==self.value then return end
        self.value=v
        render(silent or o.animate==false)
        if not silent and o.onChange then o.onChange(v) end
    end
    b:SetScript("OnClick",function() b:SetValue(not b.value) end)
    b:SetValue(o.value,true)
    return b
end

local function toggle(parent, o, createCheck)
    local switch = not createCheck
    local h, width = o.h or DS.size.controlMd, switch and 30 or 14
    local b = DS.createSurface(parent,{kind="Button",x=o.x,y=o.y,w=o.w or 150,h=h})
    local y=math.floor((h-14)/2)
    local rail=DS.createSurface(b,{x=0,y=y,w=width,h=14,bg="bgInput",border="borderControl"})
    local mark
    if switch then
        mark=DS.createSurface(rail,{w=10,h=10,bg="textMuted"})
    else
        mark=createCheck(rail)
    end
    local label=DS.createText(b,{x=width+8,y=0,w=b:GetWidth()-width-8,h=h,style="control",text=o.label or ""})
    local progress=0
    local function paintValue(v)
        progress=math.max(0,math.min(1,v))
        if switch then
            mark:SetPoint("LEFT",2+16*v,0)
        else
            -- This frame owns the tween. Hiding it would prevent the next OnUpdate.
            mark:SetCheckProgress(progress)
        end
    end
    local colors=Motion.colors("control",function(bg,edge,text,thumb)
        rail:SetSurface(bg,edge)
        if text then DS.setTextColor(label,text) end
        if switch and thumb then mark:SetSurface(thumb) end
    end)
    local function paint(snap)
        local edge=b.value and (b.hover and "accent" or "segmentRim")
            or (b.hover and "borderFocus" or "borderControl")
        local thumb=b.value and (b.hover and "textPrimary" or "accentBright")
            or (b.hover and "textSecondary" or "textMuted")
        colors(snap or o.animate==false,b.value and "segmentGold" or b.hover and "bgControl" or "bgInput",
            edge,b.hover and "textPrimary" or "textSecondary",switch and thumb or "transparent")
    end
    b.rail=rail
    b.mark=mark
    b:SetScript("OnHide",function()
        Motion.stop(mark)
        paintValue(b.value and 1 or 0)
        b.hover=false
        paint(true)
    end)
    b:SetScript("OnEnter",function() b.hover=true; paint() end)
    b:SetScript("OnLeave",function() b.hover=false; paint() end)
    if not switch and o.animate~=false then
        rail:ClearAllPoints()
        local function scale(p)
            local k=1-(1-motionScales.checkPress)*p
            rail:SetScale(k)
            rail:SetPoint("LEFT",b,"LEFT",7*(1-k)/k,0)
        end
        scale(0)
        Motion.press(b,rail,scale)
    end
    return bindToggle(b,o,function(snap)
        paint(snap)
        Motion.tween(mark,switch and "switch" or "check",progress,b.value and 1 or 0,paintValue,nil,snap)
    end)
end
