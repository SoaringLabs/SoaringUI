function DS.createTabs(parent,o)
    local tabs
    tabs=DS.createSlidingSegments(parent,{x=o.x,y=o.y,width=o.width or 88,h=o.h or 28,
        labels=o.items,animate=o.animate,pressFeedback=o.animate~=false,onSelect=function(i)
            tabs:Select(i)
            if o.onChange then o.onChange(i,o.items[i]) end
        end})
    tabs:Select(o.value or 1,true)
    return tabs
end
