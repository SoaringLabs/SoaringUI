local function rect(f,x,y,w,h)
    f:ClearAllPoints()
    f:SetPoint("TOPLEFT",x,-y)
    f:SetSize(math.max(1,w),math.max(1,h))
end

function DS.createSurface(parent, opts)
    opts = opts or {}
    local f = CreateFrame(opts.kind or "Frame", opts.name, parent)
    if opts.x ~= nil or opts.y ~= nil then
        f:SetPoint("TOPLEFT", opts.x or 0, -(opts.y or 0))
    end
    if opts.w and opts.h then
        f:SetSize(opts.w, opts.h)
    end
    if opts.bg then
        f.bg = DS.addFill(f, opts.bg)
    end
    if opts.border then
        f.border = DS.addBorder(f, opts.border, opts.borderSize)
    end
    if opts.corners then
        DS.addCornerTicks(f, opts.cornerColor, opts.cornerLen)
    end
    -- Keep plain surfaces lightweight. Explicit zero still requests a content frame.
    if opts.padding ~= nil then
        local pad = opts.padding
        f.content = CreateFrame("Frame", nil, f)
        function f:Layout()
            rect(self.content, pad, pad, self:GetWidth() - 2*pad, self:GetHeight() - 2*pad)
        end
        f:Layout()
    end
    function f:SetSurface(bgToken, borderToken)
        if self.bg and bgToken then DS.setFill(self.bg, bgToken) end
        if self.border and borderToken then self.border:SetColor(borderToken) end
    end
    return f
end
