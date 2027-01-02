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
        local r,g,b,a=DS.rgba(nextToken)
        self.top:SetColorTexture(r,g,b,a)
        self.bottom:SetColorTexture(r,g,b,a)
        self.left:SetColorTexture(r,g,b,a)
        self.right:SetColorTexture(r,g,b,a)
    end
    function edges:SetShown(visible)
        self.top:SetShown(visible)
        self.bottom:SetShown(visible)
        self.left:SetShown(visible)
        self.right:SetShown(visible)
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
