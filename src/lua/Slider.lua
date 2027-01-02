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
        if track then DS.setFill(fill,track) end
        if thumbColor then knob:SetSurface(thumbColor) end
        if glow then DS.setFill(halo,glow) end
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
