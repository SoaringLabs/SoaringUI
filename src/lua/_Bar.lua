local function strip(parent,o,bg)
    return DS.createSurface(parent,{x=o.x or 0,y=o.y or 0,w=o.w or parent:GetWidth(),
        h=o.h or 36,bg=bg,border="borderSubtle"})
end

-- Slots are ordinary frames. No layout manager owns the host's children.
local L=DS.layout
local function makeBar(parent,o,height,bg,inset,tail)
    local bar=strip(parent,{x=o.x,y=o.y,w=o.w,h=o.h or height},bg)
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
