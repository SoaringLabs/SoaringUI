function DS.createDropdown(parent,o)
    local items,w,h=o.items,o.w or 180,o.h or 28
    local custom=o.buildContent
    assert((type(items)=="table" and not custom) or (not items and type(custom)=="function"),
        "Dropdown expects either items or buildContent")
    if custom then assert(type(o.menuHeight)=="number" and o.menuHeight>0,"Custom dropdown requires menuHeight") end
    local menuWidth=o.menuWidth or w
    local b,pop
    b=DS.createSelectTrigger(parent,{x=o.x,y=o.y,w=w,h=h,placeholder=o.placeholder,animate=o.animate,
        onClick=function() pop:SetOpen(not pop:IsOpen()) end})
    pop=DS.createPopover(b,{anchor=b,stack=o.stack,closeOnEscape=o.closeOnEscape,closeOnOutside=o.closeOnOutside,
        w=menuWidth,h=custom and o.menuHeight or #items*26+8,trigger=b,animate=o.animate})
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
        self.index=index
        self:SetValue(items[index])
        pop:SetOpen(false)
        for i,row in ipairs(rows) do
            row:SetState(i==index and "active" or "default",true)
            row.check:SetShown(i==index)
        end
        if not silent and o.onChange then o.onChange(index,items[index]) end
    end
    for i,label in ipairs(items) do
        rows[i]=DS.createButton(pop,{x=4,y=4+(i-1)*26,w=menuWidth-8,h=26,variant="menuItem",
            label=label,align="LEFT",padLeft=8,padRight=25,colorMotion="row",animate=o.animate,onClick=function() b:Select(i) end})
        rows[i].check=DS.createIcon(rows[i],"check",{point="RIGHT",ox=-8,size=9,color="accentBright"})
    end
    pop.rows=rows
    b:Select(o.value,true)
    return b
end
