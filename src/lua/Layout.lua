-- Slots are ordinary frames. No layout manager owns the host's children.
local L=DS.layout
local function rect(f,x,y,w,h)
    f:ClearAllPoints()
    f:SetPoint("TOPLEFT",x,-y)
    f:SetSize(math.max(1,w),math.max(1,h))
end

local function regions(bar,o,inset,tail)
    bar.left=CreateFrame("Frame",nil,bar)
    bar.center=CreateFrame("Frame",nil,bar)
    bar.right=CreateFrame("Frame",nil,bar)
    function bar:Layout()
        local w,h=self:GetWidth(),self:GetHeight()
        local usable=math.max(3,w-inset-tail-2*L.gap)
        local right=math.min(o.rightWidth or math.floor(usable*.32),usable-2)
        local left=math.min(o.leftWidth or math.floor(usable*.52),usable-right-1)
        rect(self.left,inset,0,left,h)
        rect(self.center,inset+left+L.gap,0,usable-left-right,h)
        rect(self.right,w-tail-right,0,right,h)
    end
    bar:Layout()
    return bar
end

function DS.createToolbar(parent,o)
    o=o or {}
    local bar=strip(parent,{x=o.x,y=o.y,w=o.w,h=o.h or L.toolbar},"bgToolbar")
    return regions(bar,o,L.padding,L.padding)
end

function DS.createFooter(parent,o)
    o=o or {}
    local bar=strip(parent,{x=o.x,y=o.y,w=o.w,h=o.h or L.footer},"bgFooter")
    regions(bar,o,12,12)
    local function label(slot,align,color)
        local text=DS.createText(slot,{style="caption",align=align,color=color})
        text:SetAllPoints(slot)
        return text
    end
    bar.leftText=label(bar.left,"LEFT","textMuted")
    bar.rightText=label(bar.right,"RIGHT","textFaint")
    function bar:SetLeftText(value) self.leftText:SetText(value or "") end
    function bar:SetRightText(value) self.rightText:SetText(value or "") end
    bar:SetLeftText(o.leftText)
    bar:SetRightText(o.rightText)
    return bar
end

function DS.createHeader(parent,o)
    o=o or {}
    local bar=strip(parent,{x=o.x,y=o.y,w=o.w,h=o.h or L.header},"bgTitlebar")
    local tail=8
    local function action(name,callback)
        local b=DS.createButton(bar,{w=26,h=26,variant="ghost",icon=name,iconOnly=true,
            iconSize=name=="close" and 10 or 14,pressFeedback=true,onClick=callback})
        b:SetPoint("RIGHT",bar,"RIGHT",-tail,0)
        tail=tail+30
        return b
    end
    if o.onClose then bar.close=action("close",o.onClose) end
    if o.onSettings then bar.settings=action("gearSix",o.onSettings) end
    regions(bar,o,12,tail)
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

function DS.createPanel(parent,o)
    o=o or {}
    local panel=strip(parent,o,o.bg or "bgToolbar")
    local pad=o.padding or L.padding
    panel.content=CreateFrame("Frame",nil,panel)
    function panel:Layout()
        rect(self.content,pad,pad,self:GetWidth()-2*pad,self:GetHeight()-2*pad)
    end
    panel:Layout()
    return panel
end

function DS.createSection(parent,o)
    o=o or {}
    local panel=DS.createPanel(parent,o)
    if not o.h then panel:SetHeight(94) end
    local pad=o.padding or L.padding
    panel.title=DS.createText(panel,{style="body",color="accentBright",text=o.title})
    panel.description=DS.createText(panel,{style="caption",color="textMuted",text=o.description})
    function panel:Layout()
        local w=self:GetWidth()-2*pad
        rect(self.title,pad,pad,w,L.sectionTitle)
        rect(self.description,pad,pad+L.sectionTitle,w,18)
        local y=pad+L.sectionTitle+(o.description and 18 or 0)+4
        rect(self.content,pad,y,w,self:GetHeight()-y-pad)
    end
    panel:Layout()
    return panel
end

function DS.createDivider(parent,o)
    o=o or {}
    local vertical=o.vertical
    local line=DS.createSurface(parent,{x=o.x or 0,y=o.y or 0,w=vertical and 1 or o.w or parent:GetWidth(),
        h=vertical and (o.h or parent:GetHeight()) or 1,bg=o.color or "borderSubtle"})
    return line
end

-- Consume the remaining rectangle in the caller's order. Custom docks use
-- the same algorithm as the built-ins and can host any addon-owned frame.
local edges={header="top",toolbar="top",footer="bottom",sidebar="left"}
local defaultOrder={"header","footer","toolbar","sidebar"}
function DS.createAppWindow(parent,o)
    o=o or {}
    local win=windowFrame(parent,o)
    local docks,byName={},{}
    win.regions={}
    win.content=CreateFrame("Frame",nil,win.face)
    win.body=win.content
    local function add(key,spec)
        if not spec or byName[key] then return end
        local opt={}
        if spec~=true then for k,v in pairs(spec) do opt[k]=v end end
        local edge=opt.edge or edges[key]
        local side=edge=="left" or edge=="right"
        assert(side or edge=="top" or edge=="bottom","Invalid dock edge")
        local extent=opt.size or L[key]
        if side then extent=opt.width or opt.w or extent
        else extent=opt.height or opt.h or extent end
        assert(extent and extent>0,"A custom dock requires a positive size")
        local f
        if key=="header" then
            if opt.close~=false and not opt.onClose then opt.onClose=function() win:Close() end end
            f=DS.createHeader(win.face,opt)
            if o.movable~=false then bindDrag(win,f) end
            win.close=f.close
        elseif key=="footer" then f=DS.createFooter(win.face,opt)
        elseif key=="toolbar" then f=DS.createToolbar(win.face,opt)
        elseif key=="sidebar" and opt.items then
            opt.w=extent
            f=DS.createSidebar(win.face,opt)
        else f=DS.createSurface(win.face,{bg=opt.bg or "bgToolbar",border="borderSubtle"}) end
        local dock={frame=f,edge=edge,size=extent,visible=opt.visible~=false}
        docks[#docks+1]=dock
        byName[key]=dock
        win.regions[key]=f
        if edges[key] then win[key]=f end
    end
    for _,key in ipairs(o.order or defaultOrder) do
        if edges[key] then add(key,o[key])
        else
            assert(key~="content" and o.docks and o.docks[key],"Unknown custom dock: "..key)
            add(key,o.docks[key])
        end
    end
    for _,key in ipairs(defaultOrder) do add(key,o[key]) end
    for key in pairs(o.docks or {}) do assert(byName[key],"Include custom dock in order: "..key) end
    function win:Layout()
        local w,h=self:GetWidth(),self:GetHeight()
        self.face:SetSize(w,h)
        local x,y=1,1
        w,h=w-2,h-2
        for _,d in ipairs(docks) do
            local f,n=d.frame,d.size
            f:SetShown(d.visible)
            if d.visible then
                local e=d.edge
                if e=="left" or e=="right" then
                    assert(w>n,"Insufficient window width")
                    rect(f,e=="left" and x or x+w-n,y,n,h)
                    if e=="left" then x=x+n end
                    w=w-n
                else
                    assert(h>n,"Insufficient window height")
                    rect(f,x,e=="top" and y or y+h-n,w,n)
                    if e=="top" then y=y+n end
                    h=h-n
                end
                if f.Layout then f:Layout() end
            end
        end
        rect(self.content,x,y,w,h)
        if o.onLayout then o.onLayout(self,w,h) end
    end
    function win:SetRegionShown(key,show)
        local d=assert(byName[key],"Unknown window region")
        d.visible=not not show
        self:Layout()
    end
    win:SetScript("OnSizeChanged",function(self) self:Layout() end)
    win:Layout()
    return win
end
