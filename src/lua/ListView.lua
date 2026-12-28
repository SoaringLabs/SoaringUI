-- Only allocate visible rows + one partial row, even for very long lists.
function DS.createListView(parent,o)
    local rows,data={},{}
    local rh,w,h=o.rowHeight or 28,o.w or 260,o.h or 140
    local list
    local function render(offset)
        local first=math.floor(offset/rh)
        for i,row in ipairs(rows) do
            local n=first+i
            if row.index~=n then row._hovered=false end
            row.index=n
            row:SetShown(data[n]~=nil)
            if data[n]~=nil then
                row:ClearAllPoints()
                row:SetPoint("TOPLEFT",0,-(n-1)*rh)
                row:SetState(list.selected==n and "active" or "default",true)
                row:SetLabel(o.format and o.format(data[n],n) or tostring(data[n]))
            end
        end
    end
    list=DS.createScrollArea(parent,{x=o.x,y=o.y,w=w-6,h=h,step=rh,onScroll=render})
    for i=1,math.ceil(h/rh)+1 do
        rows[i]=DS.createButton(list.child,{w=w-6,h=rh,align="LEFT",padLeft=8,variant="menuItem",
            colorMotion="row",accentBar=not o.tableRows,onClick=function(row) list:Select(row.index) end})
    end
    list.rows=rows
    local scroll=list.ScrollTo
    function list:ScrollTo(offset) scroll(self,offset); render(self:GetScroll()) end
    function list:Select(index,silent)
        assert(index==nil or data[index]~=nil,"Invalid list index")
        self.selected=index
        for _,row in ipairs(rows) do
            row:SetState(index and row.index==index and "active" or "default",silent)
        end
        if not silent and index and o.onSelect then o.onSelect(data[index],index) end
    end
    function list:SetItems(items,selected)
        self.selected=selected
        for _,row in ipairs(rows) do row._hovered=false end
        data=items
        self:SetContentHeight(#items*rh)
        self:ScrollTo(0)
    end
    list:SetItems(o.items or {},o.value)
    return list
end
