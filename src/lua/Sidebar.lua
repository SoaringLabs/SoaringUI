function DS.createSidebar(parent,o)
    local rh=30
    local group=DS.createSurface(parent,{x=o.x,y=o.y,w=o.w or 152,h=#o.items*rh,bg="bgToolbar",border="borderSubtle"})
    local thumb=DS.createSurface(group,{w=group:GetWidth(),h=rh,bg="accentSoft"})
    thumb.accentBar=DS.addAccentBar(thumb,2)
    thumb.accentBar:SetAccent("accent")
    thumb:EnableMouse(false)
    group.indicator=thumb
    group.buttons={}
    local changedHandler=o.onChange
    function group:SetOnChange(callback) changedHandler=callback end
    local y=0
    local function place(offset)
        y=offset
        thumb:SetPoint("TOPLEFT",0,-offset)
    end
    thumb:SetScript("OnHide",function()
        Motion.stop(thumb)
        if group.selected then place((group.selected-1)*rh) end
    end)
    function group:Select(i,silent)
        assert(self.buttons[i],"Invalid sidebar index")
        local previous=self.selected
        self.selected=i
        if silent then
            for n,b in ipairs(self.buttons) do b:SetState(n==i and "active" or "default",true) end
        elseif previous~=i then
            if previous then self.buttons[previous]:SetState("default") end
            self.buttons[i]:SetState("active")
        end
        if previous~=i or silent then
            Motion.tween(thumb,"segment",y,(i-1)*rh,place,nil,silent or o.animate==false,1)
        end
        if not silent and changedHandler then changedHandler(i,o.items[i]) end
    end
    for i,label in ipairs(o.items) do
        local b=DS.createButton(group,{x=0,y=(i-1)*rh,w=group:GetWidth(),h=rh,align="LEFT",
            padLeft=12,label=label,variant="menuItem",movingSelection=true,animate=o.animate,colorMotion="row",onClick=function() group:Select(i) end})
        b:SetFrameLevel(thumb:GetFrameLevel()+1)
        group.buttons[i]=b
    end
    group:Select(o.value or 1,true)
    return group
end
