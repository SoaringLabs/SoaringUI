-- Only allocate visible rows + one partial row, even for very long lists.
function DS.createListView(parent,o)
    local data = {}
    local rh,w,h = o.rowHeight or 28,o.w or 260,o.h or 140
    local pool
    local function render(offset)
        pool:Update(data, math.floor(offset/rh)+1)
    end
    local list=DS.createScrollArea(parent,{x=o.x,y=o.y,w=w-6,h=h,step=rh,onScroll=render})
    pool=DS.createRowPool(list.child,{
        count=math.ceil(h/rh)+1, key=o.key,
        create=function(container)
            local pressed
            return DS.createButton(container,{
                w=w-6,h=rh,align="LEFT",padLeft=8,variant="menuItem",
                colorMotion="row",accentBar=not o.tableRows,
                onMouseDown=function(row) pressed=pool:Token(row) end,
                onClick=function(row)
                    local _,index=pool:Get(row,pressed)
                    pressed=nil
                    if index then list:Select(index) end
                end,
            })
        end,
        reset=function(row,item,index)
            row._hovered=false
            row.index=nil
            row:SetState("default",true)
            if o.onReset then o.onReset(row,item,index) end
        end,
        bind=function(row,item,index)
            row.index=index
            row:ClearAllPoints()
            row:SetPoint("TOPLEFT",0,-(index-1)*rh)
            row:SetState(list.selected==index and "active" or "default",true)
            row:SetLabel(o.format and o.format(item,index) or tostring(item))
        end,
    })
    list.rows=pool.rows
    local scroll=list.ScrollTo
    function list:ScrollTo(offset) scroll(self,offset); render(self:GetScroll()) end
    function list:Select(index,silent)
        assert(index==nil or data[index]~=nil,"Invalid list index")
        self.selected=index
        for _,row in ipairs(self.rows) do
            row:SetState(index and row.index==index and "active" or "default",silent)
        end
        if not silent and index and o.onSelect then o.onSelect(data[index],index) end
    end
    function list:SetItems(items,selected)
        self.selected=selected
        data=items
        self:SetContentHeight(#items*rh)
        self:ScrollTo(0)
    end
    list:SetItems(o.items or {},o.value)
    return list
end
