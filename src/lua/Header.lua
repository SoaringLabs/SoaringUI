function DS.createHeader(parent,o)
    o=o or {}
    local tail=8
    local reserved=(o.onClose and 30 or 0)+(o.onSettings and 30 or 0)
    local bar=makeBar(parent,o,L.header,"bgTitlebar",12,tail+reserved)
    local function action(name,callback)
        local b=DS.createButton(bar,{w=26,h=26,variant="ghost",icon=name,iconOnly=true,
            iconSize=name=="close" and 10 or 14,pressFeedback=true,onClick=callback})
        b:SetPoint("RIGHT",bar,"RIGHT",-tail,0)
        tail=tail+30
        return b
    end
    if o.onClose then bar.close=action("close",o.onClose) end
    if o.onSettings then bar.settings=action("gearSix",o.onSettings) end
    local x=0
    if o.logo then
        local logo=bar.left:CreateTexture(nil,"ARTWORK")
        logo:SetTexture(o.logo==true and DS.media.logo or o.logo)
        if o.logo==true then logo:SetVertexColor(DS.rgba("accentBright")) end
        logo:SetPoint("LEFT",0,0)
        logo:SetSize(18,18)
        bar.logo=logo
        x=26
    end
    bar.title=DS.createText(bar.left,{style="title",text=o.title,color="accentBright"})
    bar.title:SetPoint("TOPLEFT",x,0)
    bar.title:SetPoint("BOTTOMRIGHT",0,0)
    bar.subtitle=DS.createText(bar.center,{style="caption",color="textMuted",text=o.subtitle})
    bar.subtitle:SetAllPoints(bar.center)
    return bar
end
