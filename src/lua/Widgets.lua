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

local function toggle(parent, o, switch)
    local h, width = o.h or DS.size.controlMd, switch and 30 or 14
    local b = DS.createSurface(parent,{kind="Button",x=o.x,y=o.y,w=o.w or 150,h=h})
    local y=math.floor((h-14)/2)
    local rail=DS.createSurface(b,{x=0,y=y,w=width,h=14,bg="bgInput",border="borderControl"})
    local mark
    if switch then
        mark=DS.createSurface(rail,{w=10,h=10,bg="textMuted"})
    else
        mark=DS.createIcon(rail,"check",{size=10,color="accentBright",point="CENTER"})
    end
    local label=DS.createText(b,{x=width+8,y=0,w=b:GetWidth()-width-8,h=h,style="control",text=o.label or ""})
    local progress=0
    local function paintValue(v)
        progress=math.max(0,math.min(1,v))
        if switch then
            mark:ClearAllPoints()
            mark:SetPoint("LEFT",2+16*v,0)
        else
            -- This frame owns the tween. Hiding it would prevent the next OnUpdate.
            mark:SetCheckProgress(progress)
        end
    end
    local colors=Motion.colors(switch and "switch" or "check",function(bg,edge,text,thumb)
        rail:SetSurface(bg,edge)
        DS.setTextColor(label,text)
        if switch then mark:SetSurface(thumb) end
    end)
    local function paint(snap)
        colors(snap or o.animate==false,b.value and "segmentGold" or "bgInput",
            b.value and "segmentRim" or b.hover and "borderFocus" or "borderControl",
            b.hover and "textPrimary" or "textSecondary",b.value and "accentBright" or "textMuted")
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
        DS.setTextColor(label,text)
        checkMark:SetColor(ink)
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

function DS.createCheckbox(parent,o)
    if o.variant=="chip" then return chipCheckbox(parent,o) end
    return toggle(parent,o,false)
end
function DS.createSwitch(parent,o) return toggle(parent,o,true) end

function DS.createDropdown(parent,o)
    local items,w,h=o.items,o.w or 180,o.h or 28
    local custom=o.buildContent
    assert((type(items)=="table" and not custom) or (not items and type(custom)=="function"),
        "Dropdown expects either items or buildContent")
    if custom then assert(type(o.menuHeight)=="number" and o.menuHeight>0,"Custom dropdown requires menuHeight") end
    local menuWidth=o.menuWidth or w
    local b,pop
    b=DS.createSelectTrigger(parent,{x=o.x,y=o.y,w=w,h=h,placeholder=o.placeholder,colorMotion=o.animate~=false,
        onClick=function() pop:SetOpen(not pop:IsOpen()) end})
    pop=DS.createPopover(b,{anchor=b,w=menuWidth,h=custom and o.menuHeight or #items*26+8,trigger=b})
    b.menu=pop
    b:HookScript("OnHide",function() pop:SetOpen(false,true) end)
    if custom then
        local content=DS.createSurface(pop,{x=0,y=0,w=menuWidth,h=o.menuHeight})
        function pop:SetItemsEnabled(enabled) content:SetShown(enabled) end
        custom(content,b)
        return b
    end
    local rows={}
    function pop:SetItemsEnabled(enabled)
        for _,row in ipairs(rows) do row:EnableMouse(enabled) end
    end
    function b:GetValue() return self.index end
    function b:Select(index,silent)
        assert(index==nil or items[index],"Invalid dropdown index")
        pop:SetOpen(false)
        self.index=index
        self:SetValue(items[index])
        for i,row in ipairs(rows) do
            row:SetState(i==index and "active" or "default",true)
            row.check:SetShown(i==index)
        end
        if not silent and o.onChange then o.onChange(index,items[index]) end
    end
    for i,label in ipairs(items) do
        rows[i]=DS.createButton(pop,{x=4,y=4+(i-1)*26,w=menuWidth-8,h=26,variant="menuItem",
            label=label,align="LEFT",padLeft=8,padRight=25,colorMotion="row",onClick=function() b:Select(i) end})
        rows[i].check=DS.createIcon(rows[i],"check",{point="RIGHT",ox=-8,size=9,color="accentBright"})
    end
    pop.rows=rows
    b:Select(o.value,true)
    return b
end

function DS.createSlider(parent,o)
    local lo,hi,step=o.min or 0,o.max or 100,o.step or 1
    assert(hi>lo and step>0,"Invalid slider range")
    local w,h=o.w or 200,o.h or 24
    local f=DS.createSurface(parent,{x=o.x,y=o.y,w=w,h=h})
    local rail=DS.createSurface(f,{x=0,y=math.floor(h/2)-2,w=w-44,h=4,bg="borderControlHover"})
    local fill=rail:CreateTexture(nil,"ARTWORK")
    fill:SetPoint("LEFT",0,0)
    fill:SetHeight(4)
    f.fill=fill
    local label=DS.createText(f,{x=w-40,y=0,w=40,h=h,style="control",align="RIGHT",color="accentBright"})
    local s=CreateFrame("Slider",nil,f)
    s:SetSize(w-44,h)
    s:SetPoint("LEFT",0,0)
    s:SetOrientation("HORIZONTAL")
    s:SetMinMaxValues(lo,hi)
    s:SetValueStep(step)
    s:SetObeyStepOnDrag(true)
    local thumb=s:CreateTexture(nil,"OVERLAY")
    thumb:SetSize(8,14)
    -- Native slider owns input and stepping. Paint the fill and thumb together.
    DS.setFill(thumb,"transparent")
    s:SetThumbTexture(thumb)
    local knob=DS.createSurface(s,{w=8,h=14,bg="accent",border="accentBright"})
    knob:EnableMouse(false)
    f.knob=knob
    local current=0
    local function draw(ratio)
        current=ratio
        fill:SetShown(ratio>0)
        if ratio>0 then fill:SetWidth((w-44)*ratio) end
        knob:SetPoint("LEFT",s,"LEFT",(w-52)*ratio,0)
    end
    local halo=knob:CreateTexture(nil,"BACKGROUND",nil,-1)
    halo:SetPoint("TOPLEFT",-2,2)
    halo:SetPoint("BOTTOMRIGHT",2,-2)
    local tint=Motion.colors("control",function(track,thumbColor,glow)
        DS.setFill(fill,track)
        knob:SetSurface(thumbColor)
        DS.setFill(halo,glow)
    end)
    local dragging,inside=false,false
    local function highlight(hover,snap)
        tint(snap or o.animate==false,hover and "accent" or "accentDim",hover and "accentBright" or "accent",
             hover and "accentSoft" or "transparent")
    end
    highlight(false)
    s:HookScript("OnEnter",function() inside=true; highlight(true) end)
    s:HookScript("OnLeave",function() inside=false; highlight(dragging) end)
    s:HookScript("OnMouseDown",function() dragging=true; highlight(true) end)
    s:HookScript("OnMouseUp",function() dragging=false; highlight(inside) end)
    s:SetScript("OnHide",function()
        Motion.stop(knob)
        dragging,inside=false,false
        highlight(false,true)
        draw((f.value-lo)/(hi-lo))
    end)
    local function update(_,v)
        if v==f.value then return end
        f.value=v
        Motion.tween(knob,"slider",current,(v-lo)/(hi-lo),draw,nil,not f.programmatic or f.silent or o.animate==false,1)
        label:SetText(string.format("%.4g",v))
        if not f.silent and o.onChange then o.onChange(v) end
    end
    s:SetScript("OnValueChanged",update)
    function f:GetValue() return self.value end
    function f:SetValue(v,silent)
        self.silent=silent
        v=math.min(hi,math.max(lo,lo+math.floor((v-lo)/step+0.5)*step))
        f.programmatic=true
        s:SetValue(v)
        update(s,v)
        f.programmatic=nil
        self.silent=nil
    end
    f:SetValue(o.value or lo,true)
    f.slider=s
    return f
end
