local function strip(parent,o,bg)
    return DS.createSurface(parent,{x=o.x or 0,y=o.y or 0,w=o.w or parent:GetWidth(),
        h=o.h or 36,bg=bg,border="borderSubtle"})
end

local function windowFrame(parent,o)
    local w,h=o.w or o.width or 600,o.h or o.height or 420
    local win=DS.createSurface(parent,{name=o.name,w=w,h=h})
    local face=DS.createSurface(win,{w=w,h=h,bg="bgFrame",border="borderFrame",corners=true})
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
    return win
end

local function bindDrag(win,bar)
    bar:EnableMouse(true)
    bar:RegisterForDrag("LeftButton")
    bar:SetScript("OnDragStart",function() win:StartMoving() end)
    bar:SetScript("OnDragStop",function() win:StopMovingOrSizing() end)
end

function DS.createWindow(parent,o)
    local win=windowFrame(parent,o)
    local w,h=win:GetWidth(),win:GetHeight()
    local bar=strip(win.face,{x=1,y=1,w=w-2,h=36},"bgTitlebar")
    if o.movable~=false then bindDrag(win,bar) end
    win.title=DS.createText(bar,{x=14,y=0,w=w-64,h=36,text=o.title,style="title",color="accentBright"})
    win.close=DS.createButton(bar,{pressFeedback=true,x=w-34,y=5,w=26,h=26,variant="ghost",icon="close",iconOnly=true,iconSize=10,
        onClick=function() win:Close() end})
    win.body=DS.createSurface(win.face,{x=1,y=37,w=w-2,h=h-38})
    return win
end

function DS.createDialog(parent,o)
    local shade=DS.createSurface(parent,{bg="bgShadow"})
    shade:SetAllPoints(parent)
    DS.raiseOverlay(shade)
    shade:EnableMouse(true)
    shade:Hide()
    shade:SetAlpha(0)
    local card=DS.createSurface(shade,{w=312,h=136,bg="bgFrame",border="borderDropdown",corners=true})
    DS.createText(card,{x=16,y=12,w=280,h=24,text=o.title,style="title",color="accentBright"})
    DS.createText(card,{x=16,y=38,w=280,h=44,text=o.message,style="body",wrap=true})
    local function escape(self,key)
        if InCombatLockdown() then return end
        self:SetPropagateKeyboardInput(key~="ESCAPE")
        if key=="ESCAPE" then self:Close() end
    end
    function shade:Open()
        if not InCombatLockdown() then
            self:SetPropagateKeyboardInput(true)
            self:SetScript("OnKeyDown",escape)
        end
        self.pending=nil
        self.confirm:EnableMouse(true)
        self.cancel:EnableMouse(true)
        DS.transitionDialog(self,card,self:GetAlpha(),1,nil,"dialog")
    end
    function shade:Close()
        if self.pending then return end
        self.pending=true
        self:SetScript("OnKeyDown",nil)
        self.confirm:EnableMouse(false)
        self.cancel:EnableMouse(false)
        DS.transitionDialog(self,card,self:GetAlpha(),0,function() self:Hide() end,"dialog")
    end
    shade.confirm=DS.createButton(card,{pressFeedback=true,x=216,y=92,w=80,h=28,label=o.confirm or ACCEPT or "OK",variant="primary",
        onClick=function()
            if shade.pending then return end
            shade:Close()
            if o.onConfirm then o.onConfirm() end
        end})
    shade.cancel=DS.createButton(card,{pressFeedback=true,x=128,y=92,w=80,h=28,label=o.cancel or CANCEL or "Cancel",
        onClick=function() shade:Close() end})
    shade:SetScript("OnHide",function(self)
        self.pending=nil
        self:SetScript("OnKeyDown",nil)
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

function DS.createSettingsPanel(parent,o)
    local frame=strip(parent,{x=o.x,y=o.y,w=o.w or 260,h=16+#o.items*32},"bgToolbar")
    frame.controls={}
    for i,label in ipairs(o.items) do
        frame.controls[i]=DS.createSwitch(frame,{x=12,y=8+(i-1)*32,w=frame:GetWidth()-24,label=label,
            value=o.values and o.values[i],onChange=function(v) if o.onChange then o.onChange(i,v) end end})
    end
    return frame
end
