-- Surface & framing primitives
function DS.addFill(parent, token, layer, sublevel)
    local t = parent:CreateTexture(nil, layer or "BACKGROUND", nil, sublevel or 0)
    t:SetAllPoints()
    DS.setFill(t, token or "transparent")
    return t
end

function DS.addBorder(parent, token, thickness, layer, anchor)
    anchor = anchor or parent
    local size = thickness or DS.size.border
    local drawLayer = layer or "BORDER"
    local edges = {}
    local function edge()
        local t = parent:CreateTexture(nil, drawLayer)
        DS.setFill(t, token or "borderSubtle")
        return t
    end
    edges.top = edge()
    edges.top:SetPoint("TOPLEFT", anchor, "TOPLEFT", 0, 0)
    edges.top:SetPoint("TOPRIGHT", anchor, "TOPRIGHT", 0, 0)
    edges.top:SetHeight(size)

    edges.bottom = edge()
    edges.bottom:SetPoint("BOTTOMLEFT", anchor, "BOTTOMLEFT", 0, 0)
    edges.bottom:SetPoint("BOTTOMRIGHT", anchor, "BOTTOMRIGHT", 0, 0)
    edges.bottom:SetHeight(size)

    edges.left = edge()
    edges.left:SetPoint("TOPLEFT", anchor, "TOPLEFT", 0, -size)
    edges.left:SetPoint("BOTTOMLEFT", anchor, "BOTTOMLEFT", 0, size)
    edges.left:SetWidth(size)

    edges.right = edge()
    edges.right:SetPoint("TOPRIGHT", anchor, "TOPRIGHT", 0, -size)
    edges.right:SetPoint("BOTTOMRIGHT", anchor, "BOTTOMRIGHT", 0, size)
    edges.right:SetWidth(size)

    function edges:SetColor(nextToken)
        for _, side in ipairs({ self.top, self.bottom, self.left, self.right }) do
            DS.setFill(side, nextToken)
        end
    end
    function edges:SetShown(visible)
        for _, side in ipairs({ self.top, self.bottom, self.left, self.right }) do
            side:SetShown(visible)
        end
    end
    return edges
end

function DS.addCornerTicks(parent, token, length)
    local len = length or 4
    local color = token or "borderCorner"
    local function seg()
        local t = parent:CreateTexture(nil, "OVERLAY")
        DS.setFill(t, color)
        return t
    end
    local specs = {
        { "TOPLEFT", len, 1 }, { "TOPLEFT", 1, len },
        { "TOPRIGHT", len, 1 }, { "TOPRIGHT", 1, len },
        { "BOTTOMLEFT", len, 1 }, { "BOTTOMLEFT", 1, len },
        { "BOTTOMRIGHT", len, 1 }, { "BOTTOMRIGHT", 1, len },
    }
    for _, s in ipairs(specs) do
        local t = seg()
        t:SetPoint(s[1], 0, 0)
        t:SetSize(s[2], s[3])
    end
end

function DS.addDivider(parent, orientation, opts)
    opts = opts or {}
    local t = parent:CreateTexture(nil, opts.layer or "BORDER")
    DS.setFill(t, opts.color or "borderSubtle")
    if opts.length then
        local vertical = orientation == "VERTICAL"
        local thickness = opts.thickness or 1
        t:SetSize(vertical and thickness or opts.length, vertical and opts.length or thickness)
        t:SetPoint("TOPLEFT", opts.x or 0, -(opts.y or 0))
    elseif orientation == "VERTICAL" then
        t:SetWidth(opts.thickness or 1)
        if opts.x then
            t:SetPoint("TOPLEFT", opts.x, -(opts.insetTop or 0))
            t:SetPoint("BOTTOMLEFT", opts.x, opts.insetBottom or 0)
        else
            t:SetPoint("TOP", 0, -(opts.insetTop or 0))
            t:SetPoint("BOTTOM", 0, opts.insetBottom or 0)
        end
    else
        t:SetHeight(opts.thickness or 1)
        if opts.edge == "TOP" then
            t:SetPoint("TOPLEFT", opts.insetLeft or 0, 0)
            t:SetPoint("TOPRIGHT", -(opts.insetRight or 0), 0)
        elseif opts.y then
            t:SetPoint("TOPLEFT", opts.insetLeft or 0, -opts.y)
            t:SetPoint("TOPRIGHT", -(opts.insetRight or 0), -opts.y)
        else
            t:SetPoint("BOTTOMLEFT", opts.insetLeft or 0, 0)
            t:SetPoint("BOTTOMRIGHT", -(opts.insetRight or 0), 0)
        end
    end
    return t
end

function DS.addAccentBar(parent, width, insetY)
    local bar = parent:CreateTexture(nil, "ARTWORK")
    local pad = insetY or 0
    bar:SetPoint("TOPLEFT", 0, -pad)
    bar:SetPoint("BOTTOMLEFT", 0, pad)
    bar:SetWidth(width or 2)
    bar:Hide()
    function bar:SetAccent(token)
        if token then
            DS.setFill(self, token)
            self:Show()
        else
            self:Hide()
        end
    end
    return bar
end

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

-- Typography primitive
function DS.createText(parent, opts)
    opts = opts or {}
    local preset = DS.type[opts.style or "control"] or DS.type.control
    local fs = parent:CreateFontString(nil, opts.layer or "OVERLAY", "GameFontHighlight")
    if opts.x ~= nil or opts.y ~= nil then
        fs:SetPoint("TOPLEFT", opts.x or 0, -(opts.y or 0))
    end
    if opts.w and opts.h then
        fs:SetSize(opts.w, opts.h)
    end
    fs:SetJustifyH(opts.align or "LEFT")
    if fs.SetJustifyV then
        fs:SetJustifyV(opts.valign or "MIDDLE")
    end
    fs:SetWordWrap(opts.wrap == true)
    if opts.maxLines then fs:SetMaxLines(opts.maxLines) end
    if opts.spacing then fs:SetSpacing(opts.spacing) end
    fs:SetFont(FONT_PATH, opts.size or preset.size, "")
    DS.setTextColor(fs, opts.color or preset.color)
    fs:SetText(opts.text or "")
    return fs
end

-- Measure the role font once per pooled row, never during count updates.
local roleOrder = { "TANK", "HEALER", "DAMAGER" }
function DS.createRoleCounts(parent, opts)
    local group = DS.createSurface(parent, opts)
    group.slots = {}
    local size, step = DS.size.roleIcon, DS.size.roleSlot
    local digitWidth
    local function digit(x)
        local label = DS.createText(group, {x=x, y=0, style="roleCount", align="CENTER"})
        if not digitWidth then
            local widest = 0
            for n = 0, 9 do
                label:SetText(tostring(n))
                widest = math.max(widest, label:GetStringWidth())
            end
            label:SetText("")
            local limit = (step - size - DS.size.roleGap) / 2
            digitWidth = widest > 0 and math.min(math.ceil(widest), limit) or limit
        end
        label:SetSize(digitWidth, opts.h)
        return label
    end
    for i, role in ipairs(roleOrder) do
        local x = (i - 1) * step
        local count = digit(x)
        local second = digit(x + digitWidth)
        local icon = group:CreateTexture(nil, "ARTWORK")
        icon:SetAtlas(DS.media.roleAtlas[role], false)
        icon:SetSize(size, size)
        icon:SetPoint("LEFT", count, "LEFT", 2 * digitWidth + DS.size.roleGap, 0)
        group.slots[i] = { count = count, second = second, icon = icon }
    end
    function group:SetCounts(counts, delisted)
        if not counts then self:Hide(); return end
        for i, role in ipairs(roleOrder) do
            local slot = self.slots[i]
            local text = tostring(counts[role] or "?")
            if slot.text ~= text then
                local two = #text == 2
                slot.count:SetText(two and text:sub(1, 1) or "")
                slot.second:SetText(two and text:sub(2, 2) or text)
                slot.text = text
            end
            local color = delisted and "delistedText" or "countText"
            DS.setTextColor(slot.count, color)
            DS.setTextColor(slot.second, color)
            slot.icon:SetDesaturated(delisted == true)
            slot.icon:SetAlpha(delisted and 0.44 or 1)
        end
        self:Show()
    end
    return group
end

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
        holder.mask:SetTexture(DS.media[kind])
    elseif kind == "refresh" then
        local mask = holder:CreateTexture(nil, layer)
        mask:SetAllPoints(holder)
        mask:SetTexture(DS.media.refresh)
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

-- Button style matrix (centralized states for every button variant)
