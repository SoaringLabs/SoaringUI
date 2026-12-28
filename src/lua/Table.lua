function DS.createTable(parent,o)
    local w,h=o.w or 300,o.h or 168
    local f=DS.createSurface(parent,{x=o.x,y=o.y,w=w,h=h,bg="bgInput"})
    local data={}
    local cols=#o.columns
    local cw=math.floor((w-6)/cols)
    f.list=DS.createListView(f,{x=0,y=28,w=w,h=h-28,tableRows=true,onSelect=o.onSelect})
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
        self.desc=self.column==i and not self.desc or false
        self.column=i
        table.sort(data,function(a,b)
            if self.desc then return a[i]>b[i] end
            return a[i]<b[i]
        end)
        local index
        for n,item in ipairs(data) do if item==selected then index=n; break end end
        self.list:SetItems(data,index)
        for n,header in ipairs(self.headers) do
            local active=n==i
            header.arrow:SetColor(active and "accentBright" or "textMuted")
            header.arrow:SetAlpha(active and 1 or 0.28)
            local goal=active and self.desc and 0 or 1
            Motion.tween(header.arrow,"control",header.progress,goal,function(v)
                header.progress=v
                header.arrow:SetChevronProgress(v)
            end,nil,o.animate==false)
            header:ApplyStyle()
        end
    end
    for i,label in ipairs(o.columns) do
        local b=DS.createButton(f,{x=(i-1)*cw,y=0,w=cw,h=28,label=label,align="LEFT",padLeft=8,
            padRight=22,variant="menuItem",onClick=function() f:Sort(i) end})
        b.arrow=DS.createIcon(b,"chevron",{point="RIGHT",ox=-8,size=10,direction="up"})
        b.arrow:SetAlpha(0.28)
        b.progress=1
        local tint=Motion.colors("control",function(bg,ink)
            b:SetSurface(bg)
            DS.setTextColor(b.caption,ink)
        end)
        function b:ApplyStyle(snap)
            local active=self._hovered or f.column==i
            tint(snap or o.animate==false,active and "ghostHover" or "bgColHead",active and "textPrimary" or "textMuted")
        end
        b:ApplyStyle()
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
