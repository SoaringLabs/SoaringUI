local function strip(parent,o,bg)
    return DS.createSurface(parent,{x=o.x or 0,y=o.y or 0,w=o.w or parent:GetWidth(),
        h=o.h or 36,bg=bg,border="borderSubtle"})
end

function DS.createWindow(parent,o)
    o=o or {}
    local w,h=o.w or o.width or 600,o.h or o.height or 420
    local win=DS.createSurface(parent,{name=o.name,w=w,h=h})
    local face=DS.createSurface(win,{
        w=w,h=h,padding=o.padding or 1,
        bg=o.bg or "bgFrame",border=o.border or "borderFrame",borderSize=o.borderSize,
        corners=o.corners~=false,cornerColor=o.cornerColor,cornerLen=o.cornerLen,
    })
    win.body=face.content
    win:HookScript("OnSizeChanged",function(self,width,height)
        face:SetSize(width,height)
        face:Layout()
    end)
    face:SetPoint("CENTER",win,"CENTER",0,0)
    win.face,win.bg,win.border=face,face.bg,face.border
    local function position(rem)
        face:SetPoint("CENTER",win,"CENTER",0,Motion.transform(face,"panel",rem))
    end
    win:SetPoint("CENTER",parent,"CENTER",o.x or 0,-(o.y or 0))
    win:SetFrameStrata("HIGH")
    win:SetMovable(o.movable~=false)
    win:EnableMouse(true)
    win:SetClampedToScreen(true)
    function win:Close() DS.disappear(self,"panel",position) end
    if o.name then table.insert(UISpecialFrames,o.name) end
    win:HookScript("OnShow",function() DS.appear(win,"panel",position) end)
    function win:BindDrag(handle)
        if o.movable==false then return end
        handle:EnableMouse(true)
        handle:RegisterForDrag("LeftButton")
        handle:HookScript("OnDragStart",function()
            if self:IsMovable() then self:StartMoving() end
        end)
        handle:HookScript("OnDragStop",function() self:StopMovingOrSizing() end)
    end
    return win
end

function DS.createDialog(parent,o)
    o=o or {}
    local shade=DS.createSurface(parent,{bg="bgShadow"})
    shade:SetAllPoints(parent)
    DS.raiseOverlay(shade)
    shade:EnableMouse(true)
    shade:EnableMouseWheel(true)
    shade:Hide()
    shade:SetAlpha(0)
    local card=DS.createSurface(shade,{
        w=o.w or 312,h=o.h or 136,padding=o.padding or 12,
        bg=o.bg or "bgFrame",border=o.border or "borderDropdown",borderSize=o.borderSize,
        corners=o.corners~=false,cornerColor=o.cornerColor,cornerLen=o.cornerLen,
    })
    card:EnableMouse(true)
    shade.face,shade.body=card,card.content
    local open=false
    function shade:IsOpen() return open end
    function shade:Open()
        if open then return end
        open=true
        bindEscape(self,o.closeOnEscape~=false)
        DS.transitionDialog(self,card,self:GetAlpha(),1,nil,"dialog")
    end
    function shade:Close()
        if not open then return false end
        open=false
        bindEscape(self,false)
        DS.transitionDialog(self,card,self:GetAlpha(),0,function() self:Hide() end,"dialog")
        return true
    end
    if o.closeOnBackdrop then
        shade:SetScript("OnMouseDown",function(self,button)
            if button=="LeftButton" then self:Close() end
        end)
    end
    shade:SetScript("OnHide",function(self)
        open=false
        bindEscape(self,false)
        Motion.stop(self)
        self:SetAlpha(0)
        if self:IsShown() then self:Hide() end
    end)
    return shade
end

function DS.createToast(parent,o)
    -- Keep the host's anchors intact while the notification moves.
    local w,h=o.w or 200,o.h or 36
    local t=DS.createSurface(parent,{x=o.x or 0,y=o.y or 0,w=w,h=h})
    DS.raiseOverlay(t)
    local card=DS.createSurface(t,{kind="Button",w=w,h=h,bg="bgTooltip",border="borderSubtle"})
    t.card=card
    t.label=DS.createText(card,{x=12,y=0,w=w-24,h=h,valign="MIDDLE",color="accentBright"})
    local bar=card:CreateTexture(nil,"ARTWORK")
    t.bar=bar
    bar:SetPoint("BOTTOMLEFT",1,1)
    bar:SetHeight(2)
    DS.setFill(bar,"accentBorder")
    local function position(remaining)
        card:SetPoint("CENTER",t,"CENTER",0,Motion.transform(card,"toast",remaining))
    end
    local function paint(ratio,reduced)
        bar:SetShown(not reduced and ratio>0)
        if ratio>0 and not reduced then bar:SetWidth((w-2)*ratio) end
    end
    local function pause(value)
        t.paused=value
        if t.pauseTimer then t.pauseTimer(value) end
    end
    local function dismiss()
        if not t:IsShown() or t.closing then return end
        t.closing=true
        t.pauseTimer=nil
        Motion.stop(t)
        card:EnableMouse(false)
        DS.disappear(t,"toast",position)
    end
    function t:Dismiss() dismiss() end
    card:SetScript("OnEnter",function() pause(true) end)
    card:SetScript("OnLeave",function() pause(false) end)
    card:SetScript("OnClick",dismiss)
    t:SetScript("OnHide",function(self)
        self.pauseTimer=nil
        Motion.stop(self)
        DS.fade(self,0)
        self.paused=false
        if self:IsShown() then self:Hide() end
    end)
    t:Hide()
    function t:Notify(text)
        self.label:SetText(text)
        local enter=not self:IsShown() or self.closing
        self.closing=false
        if enter then
            self.paused=false
            card:EnableMouse(true)
            self:Show()
            DS.appear(self,"toast",position)
        end
        self.pauseTimer=Motion.after(self,o.duration or 2,dismiss,paint)
        if self.paused then self.pauseTimer(true) end
    end
    return t
end

function DS.createTabs(parent,o)
    local tabs
    tabs=DS.createSlidingSegments(parent,{x=o.x,y=o.y,width=o.width or 88,h=o.h or 28,
        labels=o.items,pressFeedback=o.animate~=false,onSelect=function(i)
            tabs:Select(i)
            if o.onChange then o.onChange(i,o.items[i]) end
        end})
    tabs:Select(o.value or 1,true)
    return tabs
end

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
        local changed=self.selected~=i
        self.selected=i
        for n,b in ipairs(self.buttons) do b:SetState(n==i and "active" or "default",silent or o.animate==false) end
        if changed or silent then
            Motion.tween(thumb,"segment",y,(i-1)*rh,place,nil,silent or o.animate==false,1)
        end
        if not silent and changedHandler then changedHandler(i,o.items[i]) end
    end
    for i,label in ipairs(o.items) do
        local b=DS.createButton(group,{x=0,y=(i-1)*rh,w=group:GetWidth(),h=rh,align="LEFT",
            padLeft=12,label=label,variant="menuItem",movingSelection=true,colorMotion="row",onClick=function() group:Select(i) end})
        b:SetFrameLevel(thumb:GetFrameLevel()+1)
        group.buttons[i]=b
    end
    group:Select(o.value or 1,true)
    return group
end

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
