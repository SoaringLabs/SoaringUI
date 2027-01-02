function DS.createTable(parent,o)
    local w,h=o.w or 300,o.h or 168
    local f=DS.createSurface(parent,{x=o.x,y=o.y,w=w,h=h,bg="bgInput"})
    local data={}
    local cols=#o.columns
    local cw=math.floor((w-6)/cols)
    f.list=DS.createListView(f,{x=0,y=28,w=w,h=h-28,tableRows=true,animate=o.animate,onSelect=o.onSelect})
    for _,row in ipairs(f.list.rows) do
        local cells={}
        for i=1,cols do
            cells[i]=DS.createText(row,{x=(i-1)*cw+8,y=0,w=cw-12,h=28,color="textSecondary"})
        end
        row.cells=cells
        DS.addDivider(row,"HORIZONTAL",{y=27,color="borderRow"})
        function row:SetLabel()
            for i,cell in ipairs(cells) do cell:SetText(tostring(data[self.index][i] or "")) end
        end
    end
    f.headers={}
    function f:Sort(i)
        local selected=data[self.list.selected]
        local previous=self.column
        self.desc=self.column==i and not self.desc or false
        self.column=i
        table.sort(data,function(a,b)
            if self.desc then return a[i]>b[i] end
            return a[i]<b[i]
        end)
        local index
        for n,item in ipairs(data) do if item==selected then index=n; break end end
        self.list:SetItems(data,index)
        if previous and previous~=i then self.headers[previous]:UpdateSort() end
        self.headers[i]:UpdateSort()
    end
    for i,label in ipairs(o.columns) do
        local b=DS.createButton(f,{x=(i-1)*cw,y=0,w=cw,h=28,label=label,align="LEFT",padLeft=8,
            padRight=22,variant="menuItem",animate=false,onClick=function() f:Sort(i) end})
        b.arrow=DS.createIcon(b,"chevron",{point="RIGHT",ox=-8,size=10,direction="up"})
        b.progress=1
        local tint=Motion.colors("control",function(bg,ink,arrow)
            if bg then b:SetSurface(bg) end
            if ink then DS.setTextColor(b.caption,ink) end
            if arrow then b.arrow:SetColor(arrow) end
        end)
        function b:ApplyStyle(snap)
            local active=self._hovered or f.column==i
            local bg=self._hovered and f.column==i and "accentSoft" or active and "ghostHover" or "bgColHead"
            tint(snap or o.animate==false,bg,
                active and "textPrimary" or "textMuted",f.column==i and "accentBright" or "textMuted")
        end
        local function rotate(v)
            b.progress=v
            b.arrow:SetChevronProgress(v)
        end
        function b:UpdateSort(snap)
            local active=f.column==i
            self.arrow:SetAlpha(active and 1 or 0.28)
            local goal=active and f.desc and 0 or 1
            Motion.tween(self.arrow,"control",self.progress,goal,rotate,nil,snap or o.animate==false)
            self:ApplyStyle(snap)
        end
        b:HookScript("OnHide",function() b:UpdateSort(true) end)
        b:UpdateSort(true)
        f.headers[i]=b
    end
    function f:SetItems(items)
        data={}
        for i,row in ipairs(items) do data[i]=row end
        self.list:SetItems(data)
        if self.column then
            self.desc=not self.desc
            self:Sort(self.column)
        end
    end
    f:SetItems(o.items)
    return f
end
