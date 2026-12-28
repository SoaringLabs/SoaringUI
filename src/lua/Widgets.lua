-- Value controls share one contract. SetValue(value, true) never emits onChange.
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
    function b:GetValue() return self.value end
    function b:SetValue(v,silent)
        v=not not v
        if v==self.value then return end
        self.value=v
        paint(silent)
        Motion.tween(mark,switch and "switch" or "check",progress,v and 1 or 0,paintValue,nil,silent or o.animate==false)
        if not silent and o.onChange then o.onChange(v) end
    end
    b:SetScript("OnClick",function() b:SetValue(not b.value) end)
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
    b:SetValue(o.value,true)
    return b
end

function DS.createCheckbox(parent,o) return toggle(parent,o,false) end
function DS.createSwitch(parent,o) return toggle(parent,o,true) end

function DS.createInput(parent,o)
    local box=DS.createSurface(parent,{x=o.x,y=o.y,w=o.w or 200,h=o.h or 28,bg="bgInput",border="borderControl"})
    local edit=CreateFrame("EditBox",nil,box)
    box.edit=edit
    edit:SetPoint("TOPLEFT",8,0)
    edit:SetPoint("BOTTOMRIGHT",-8,0)
    edit:SetFont(FONT_PATH,DS.type.control.size,"")
    edit:SetMaxLetters(o.maxLetters or 128)
    edit:SetAutoFocus(false)
    DS.setTextColor(edit,"textPrimary")
    local hint=DS.createText(box,{x=8,y=0,w=box:GetWidth()-16,h=box:GetHeight(),
        text=o.placeholder or "",style="control",color="textFaint"})
    fieldFeedback(box,edit,o)
    edit:SetScript("OnEscapePressed",function() edit:ClearFocus() end)
    edit:SetScript("OnEnterPressed",function()
        edit:ClearFocus()
        if o.onSubmit then o.onSubmit(edit:GetText()) end
    end)
    edit:SetScript("OnTextChanged",function()
        local v=edit:GetText() or ""
        hint:SetShown(v=="")
        if not box.silent and o.onChange then o.onChange(v) end
    end)
    function box:SetValue(v,silent) self.silent=silent; edit:SetText(v or ""); self.silent=nil end
    function box:GetValue() return edit:GetText() or "" end
    box:SetValue(o.value,true)
    return box
end

function DS.createDropdown(parent,o)
    local items,w,h=o.items,o.w or 180,o.h or 28
    local b,pop
    b=DS.createSelectTrigger(parent,{x=o.x,y=o.y,w=w,h=h,placeholder=o.placeholder,colorMotion=o.animate~=false,
        onClick=function() pop:SetOpen(not pop:IsOpen()) end})
    pop=DS.createPopover(b,{x=0,y=h+4,w=w,h=#items*26+8,trigger=b,centerMotion=true})
    b.menu=pop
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
        rows[i]=DS.createButton(pop,{x=4,y=4+(i-1)*26,w=w-8,h=26,variant="menuItem",
            label=label,align="LEFT",padLeft=8,padRight=25,colorMotion="row",onClick=function() b:Select(i) end})
        rows[i].check=DS.createIcon(rows[i],"check",{point="RIGHT",ox=-8,size=9,color="accentBright"})
    end
    pop.rows=rows
    pop:SetScript("OnShow",function(self)
        self:RegisterEvent("GLOBAL_MOUSE_DOWN")
        if not InCombatLockdown() then
            self:SetPropagateKeyboardInput(true)
            self:SetScript("OnKeyDown",function(menu,key)
                if InCombatLockdown() then return end
                menu:SetPropagateKeyboardInput(key~="ESCAPE")
                if key=="ESCAPE" then menu:SetOpen(false) end
            end)
        end
    end)
    pop:SetScript("OnHide",function(self) self:UnregisterEvent("GLOBAL_MOUSE_DOWN"); self:SetScript("OnKeyDown",nil) end)
    pop:SetScript("OnEvent",function()
        if not b:IsMouseOver() and not pop:IsMouseOver() then pop:SetOpen(false) end
    end)
    b:HookScript("OnHide",function() pop:SetOpen(false,true) end)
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
