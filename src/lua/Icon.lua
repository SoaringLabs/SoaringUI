-- Centralized geometric vector icons (native lines and tintable masks, mouse click-through)
local function addLineSegment(holder, lines, layer, thickness, x1, y1, x2, y2, alphaScale)
    local line = holder:CreateLine(nil, layer)
    line:SetThickness(thickness)
    line:SetStartPoint("CENTER", holder, x1, y1)
    line:SetEndPoint("CENTER", holder, x2, y2)
    lines[#lines + 1] = { line = line, alphaScale = alphaScale or 1 }
    return line
end

local function updateChevronGeometry(holder, progress)
    local s = holder._size
    local t = holder._thickness
    local hw = s * 0.36
    local hh = s * 0.18
    local len = math.sqrt(hw * hw + (2 * hh) * (2 * hh))
    local d = (t * hh / hw) * 0.90
    local extX = d * (hw / len)
    local extY = d * (2 * hh / len)
    -- Fold through a horizontal line without moving the icon's center.
    local scale = 1 - 2 * progress
    local outer = (hh + extY * 0.25) * scale
    local inner = -(hh + extY * 0.75) * scale
    local l1, l2 = holder._lines[1].line, holder._lines[2].line
    l1:SetStartPoint("CENTER", holder, -hw, outer)
    l1:SetEndPoint("CENTER", holder, extX, inner)
    l2:SetStartPoint("CENTER", holder, hw, outer)
    l2:SetEndPoint("CENTER", holder, -extX, inner)
end

local function iconTexture(kind)
    local path = DS.media[kind]
    if not path then error("Missing SoaringUI icon: " .. kind) end
    return path
end

function DS.createIcon(parent, kind, opts)
    opts = opts or {}
    local s = opts.size or 12
    local layer = opts.layer or "OVERLAY"
    local holder = CreateFrame("Frame", nil, parent)
    holder:EnableMouse(false)
    holder:SetSize(s, s)
    if opts.point then
        holder:SetPoint(opts.point, opts.relTo or parent, opts.relPoint or opts.point, opts.ox or 0, opts.oy or 0)
    elseif opts.x ~= nil or opts.y ~= nil then
        holder:SetPoint("TOPLEFT", opts.x or 0, -(opts.y or 0))
    end

    local lines = {}
    holder._kind = kind
    holder._size = s
    holder._lines = lines

    if kind == "chevron" then
        local t = opts.thickness or 1.4
        holder._thickness = t
        holder._direction = opts.direction or "down"
        function holder:SetChevronProgress(value)
            if value == 0 or value == 1 then
                self._direction = value == 1 and "up" or "down"
            end
            updateChevronGeometry(self, value)
        end
        addLineSegment(holder, lines, layer, t, 0, 0, 0, 0)
        addLineSegment(holder, lines, layer, t, 0, 0, 0, 0)
        updateChevronGeometry(holder, holder._direction == "up" and 1 or 0)
    elseif kind == "close" then
        local t = opts.thickness or 1.35
        local r = s * 0.34
        addLineSegment(holder, lines, layer, t, -r, r, r, -r)
        addLineSegment(holder, lines, layer, t, -r, -r, r, r)
    elseif kind == "check" then
        local t = opts.thickness or 1.45
        local vx, vy = -s * 0.12, -s * 0.22
        local ext = t * 0.32
        addLineSegment(holder, lines, layer, t, -s * 0.38, s * 0.04, vx + ext, vy - ext)
        addLineSegment(holder, lines, layer, t, vx - ext, vy - ext, s * 0.40, s * 0.30)
        -- Draw the short leg first, then the longer stroke, as in the SVG.
        function holder:SetCheckProgress(progress)
            local p=math.max(0,math.min(1,progress))
            self:SetScale(motionScales.check+(1-motionScales.check)*p)
            self:SetAlpha(p)
            local first=math.min(1,p*3)
            local second=math.max(0,(p*3-1)/2)
            local a,b=lines[1].line,lines[2].line
            a:SetShown(first>0)
            b:SetShown(second>0)
            if first>0 then
                a:SetEndPoint("CENTER",self,-s*.38+(vx+ext+s*.38)*first,s*.04+(vy-ext-s*.04)*first)
            end
            if second>0 then
                b:SetEndPoint("CENTER",self,vx-ext+(s*.4-vx+ext)*second,vy-ext+(s*.3-vy+ext)*second)
            end
        end
    elseif kind == "ring" then
        local r = (s-1)/2
        local x,y = r,0
        for i=1,8 do
            local angle = i*math.pi/4
            local nx,ny = math.cos(angle)*r, math.sin(angle)*r
            addLineSegment(holder,lines,layer,1,x,y,nx,ny)
            x,y = nx,ny
        end
    elseif kind == "star" then
        local x,y = 0,s*.46
        for i=1,10 do
            local angle, radius = i*math.pi/5, s*(i%2==0 and .46 or .23)
            local nx,ny = math.sin(angle)*radius, math.cos(angle)*radius
            addLineSegment(holder,lines,layer,1.1,x,y,nx,ny)
            x,y = nx,ny
        end
    elseif kind == "window" then
        local w,h = s*.42,s*.36
        addLineSegment(holder,lines,layer,1,-w,h,w,h)
        addLineSegment(holder,lines,layer,1,-w,-h,w,-h)
        for _,x in ipairs({-w,w}) do addLineSegment(holder,lines,layer,1,x,-h,x,h) end
        addLineSegment(holder,lines,layer,1,-w,h*.32,w,h*.32)
        addLineSegment(holder,lines,layer,1,-w*.3,h*.32,-w*.3,-h)
    elseif kind == "delisted" or kind == "info" then
        local r = s * 0.42
        local step = math.pi / 8
        for i = 0, 15 do
            local a, b = i * step - 0.04, (i + 1) * step + 0.04
            addLineSegment(holder, lines, layer, 1.2,
                r * math.cos(a), r * math.sin(a), r * math.cos(b), r * math.sin(b))
        end
        if kind=="info" then
            addLineSegment(holder,lines,layer,1.2,0,-s*.2,0,s*.02)
            addLineSegment(holder,lines,layer,1.4,-.5,s*.18,.5,s*.18)
        else
            local d = r / math.sqrt(2)
            addLineSegment(holder, lines, layer, 1.2, -d, -d, d, d)
        end
    elseif kind == "list" then
        local t = opts.thickness or 1.3
        local ys = { s * 0.30, 0, -s * 0.30 }
        for _, y in ipairs(ys) do
            addLineSegment(holder, lines, layer, t, -s * 0.38, y, -s * 0.24, y)
            addLineSegment(holder, lines, layer, t, -s * 0.08, y, s * 0.38, y)
        end
    elseif kind == "pin" then
        local r, cy = s * .32, s * .13
        local x, y = 0, -s * .45
        for i = 0, 10 do
            local angle = math.pi * (1.2 - i * .14)
            local nx, ny = r * math.cos(angle), cy + r * math.sin(angle)
            addLineSegment(holder, lines, layer, 1.2, x, y, nx, ny)
            x, y = nx, ny
        end
        addLineSegment(holder, lines, layer, 1.2, x, y, 0, -s * .45)
        addLineSegment(holder, lines, layer, 2, -1, cy, 1, cy)
    elseif kind == "search" then
        local t = opts.thickness or 1.3
        local cx, cy = -s * 0.11, s * 0.11
        local r = s * 0.28
        local steps = 10
        local step = (2 * math.pi) / steps
        local pad = step * 0.08
        for i = 0, steps - 1 do
            local a1 = i * step - pad
            local a2 = (i + 1) * step + pad
            addLineSegment(
                holder, lines, layer, t,
                cx + r * math.cos(a1), cy + r * math.sin(a1),
                cx + r * math.cos(a2), cy + r * math.sin(a2)
            )
        end
        local diag = 0.7071
        addLineSegment(
            holder, lines, layer, t * 1.12,
            cx + r * diag, cy - r * diag,
            s * 0.40, -s * 0.40
        )
    elseif kind == "usersThree" or kind == "user" or kind == "gearSix" or kind == "xRegular" or kind == "plus" then
        holder.mask = holder:CreateTexture(nil, layer)
        holder.mask:SetAllPoints(holder)
        holder.mask:SetTexture(iconTexture(kind))
    elseif kind == "refresh" then
        local mask = holder:CreateTexture(nil, layer)
        mask:SetAllPoints(holder)
        mask:SetTexture(iconTexture(kind))
        holder.mask = mask
        -- The two arrows are symmetric. Settle at the next half turn.
        local phase, busy = 0, false
        local function rotate(value)
            phase = value % 1
            mask:SetRotation(-math.pi * phase)
        end
        function holder:SetBusy(active, instant)
            if instant and not active then
                busy = false
                Motion.stop(self)
                rotate(0)
                return
            end
            if busy == active then return end
            busy = active
            if busy then
                Motion.cycle(self, "refreshTurn", phase, 2, rotate)
            else
                Motion.tween(self, "refreshStop", phase, 1, rotate, nil, false, math.max(0.1,1-phase))
            end
        end
    end

    function holder:SetColor(token)
        local r, g, b, a = DS.rgba(token)
        if self.mask then self.mask:SetVertexColor(r, g, b, a or 1) end
        for _, entry in ipairs(self._lines) do
            entry.line:SetColorTexture(r, g, b, (a or 1) * entry.alphaScale)
        end
    end

    function holder:SetDirection(dir)
        if self._kind ~= "chevron" then return end
        local nextDir = (dir == "up") and "up" or "down"
        if self._direction == nextDir then return end
        self._direction = nextDir
        updateChevronGeometry(self, nextDir == "up" and 1 or 0)
    end

    holder:SetColor(opts.color or "textMuted")
    return holder
end
