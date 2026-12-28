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
