function DS.createEmptyState(parent, opts)
    local box = CreateFrame("Frame", nil, parent)
    box:SetPoint("TOPLEFT", opts.x or 0, -(opts.y or 0))
    local boxW = opts.w or 400
    local boxH = opts.h or 300
    box:SetSize(boxW, boxH)
    box:Hide()

    local padX = opts.padX or 40
    local textW = math.max(80, boxW - 2 * padX)
    local accentRule = box:CreateTexture(nil, "ARTWORK")
    accentRule:SetSize(28, 2)
    DS.setFill(accentRule, "accentDim")

    local title = DS.createText(box, {
        w = textW,
        h = 22,
        style = "body",
        color = "textSecondary",
        align = "CENTER",
    })

    local wrapSubtitle = opts.wrapSubtitle == true
    local subtitle = DS.createText(box, {
        w = textW,
        h = wrapSubtitle and 36 or 20,
        style = "caption",
        color = "textFaint",
        align = "CENTER",
        valign = wrapSubtitle and "TOP" or "MIDDLE",
        wrap = wrapSubtitle,
        maxLines = wrapSubtitle and 2 or nil,
        spacing = wrapSubtitle and 2 or nil,
    })
    box.title = title
    box.subtitle = subtitle

    local hasDetail = true
    local function layout(h)
        local centerY = math.floor(h / 2) - (hasDetail and 24 or 11)
        accentRule:ClearAllPoints()
        accentRule:SetPoint("TOP", 0, -(centerY - 12))
        title:ClearAllPoints()
        title:SetPoint("TOPLEFT", padX, -centerY)
        subtitle:ClearAllPoints()
        subtitle:SetPoint("TOPLEFT", padX, -(centerY + 24))
    end

    function box:SetBoxHeight(nextH)
        boxH = nextH
        self:SetHeight(nextH)
        layout(nextH)
    end

    function box:SetMessage(heading, detail)
        title:SetText(heading or "")
        subtitle:SetText(detail or "")
        local showDetail = detail ~= nil and detail ~= ""
        if hasDetail ~= showDetail then
            hasDetail = showDetail
            layout(boxH)
        end
    end

    layout(boxH)
    return box
end

-- Keep the full-color artwork independent of control tint and hover state.
function DS.createLogo(parent, size)
    local logo = parent:CreateTexture(nil, "ARTWORK")
    logo:SetTexture(DS.media.logo)
    logo:SetSize(size, size)
    logo:SetPoint("CENTER", parent, "CENTER", 0, 0)
    return logo
end

-- Separate hit rectangle from artwork, including native atlas textures.
local function emblem(button,opts,logo)
    local face=DS.createSurface(button,{bg="bgEmblem",border="borderControl"})
    face:SetAllPoints(button)
    face:EnableMouse(false)
    button.face,button.bg,button.border=face,face.bg,face.border
    local inner=CreateFrame("Frame",nil,face)
    inner:SetPoint("TOPLEFT",face,"TOPLEFT",1,-1)
    inner:SetPoint("BOTTOMRIGHT",face,"BOTTOMRIGHT",-1,1)
    local ring=DS.addBorder(inner,"transparent",1)
    local tint=Motion.colors("control",function(bg,edge,inset,ink)
        face:SetSurface(bg,edge)
        ring:SetColor(inset)
        if logo and button.icon then button.icon:SetVertexColor(DS.rgba(ink)) end
    end)
    function button:SetHovered(active,snap)
        self.hovered=active==true
        tint(snap or opts.animate==false,active and "bgControl" or "bgEmblem",
            active and "borderFocus" or self.idleBorder or "borderControl",
            active and "accentTint" or "transparent",active and "textPrimary" or "accentBright")
    end
    button:SetScript("OnEnter",function(self) self:SetHovered(true) end)
    button:SetScript("OnLeave",function(self) self:SetHovered(false) end)
    button:HookScript("OnHide",function(self) self:SetHovered(false,true) end)
    button:SetHovered(false,true)
    if opts.animate~=false then Motion.press(button,face) end
    if opts.onClick then button:SetScript("OnClick",opts.onClick) end
    return face
end

function DS.createMinimapButton(opts)
    opts=opts or {}
    local mini=CreateFrame("Button",opts.name,Minimap)
    mini:SetSize(30,30)
    mini:SetFrameStrata("MEDIUM")
    mini:SetFrameLevel(Minimap:GetFrameLevel()+12)
    local face=emblem(mini,opts,DS.media.logo:match("UsersThree%.tga$"))
    mini.icon=DS.createLogo(face,24)
    mini:SetHovered(false,true)
    return mini
end

function DS.createLoading(parent,opts)
    opts=opts or {}
    local size=opts.size or 18
    local host=DS.createSurface(parent,{x=opts.x or 0,y=opts.y or 0,w=size,h=size})
    local hit=DS.createSurface(host,{kind="Button",w=size+18,h=size+18,bg="transparent",border="transparent"})
    hit:SetPoint("CENTER",host,"CENTER",0,0)
    local icon=DS.createIcon(hit,"refresh",{point="CENTER",size=size,color=opts.color or "accent"})
    host.hit,host.icon=hit,icon
    local tint=Motion.colors("control",function(bg,edge) hit:SetSurface(bg,edge) end)
    local function hover(active)
        tint(opts.animate==false,active and "ghostHover" or "transparent",
            active and "ghostBorderHover" or "transparent")
    end
    function host:SetBusy(active,instant)
        self.busy=active==true
        icon:SetBusy(self.busy,instant)
        DS.fade(hit,self.busy and 1 or .72,instant and 0 or DS.motion.control)
    end
    hit:EnableMouse(opts.interactive==true)
    hit:SetScript("OnEnter",function() hover(true) end)
    hit:SetScript("OnLeave",function() hover(false) end)
    hit:SetScript("OnClick",function() host:SetBusy(not host.busy) end)
    hit:SetScript("OnHide",function() hover(false) end)
    hover(false)
    host:SetBusy(true,true)
    return host
end

-- Unified self-drawn tooltip (pooled lines/dividers, word wrap, dynamic size, screen-edge clamping)
local sharedTooltip

function DS.createTooltip()
    local tip = DS.createSurface(UIParent, {
        w = 220,
        h = 60,
        bg = "bgTooltip",
        border = "borderTooltip",
    })
    tip:SetFrameStrata("TOOLTIP")
    tip:SetClampedToScreen(true)
    tip:EnableMouse(false)
    tip:Hide()

    -- Subtle warm-bronze top accent hairline inside the tooltip border
    local topAccent = tip:CreateTexture(nil, "ARTWORK")
    topAccent:SetPoint("TOPLEFT", 1, -1)
    topAccent:SetPoint("TOPRIGHT", -1, -1)
    topAccent:SetHeight(1)
    DS.setFill(topAccent, "accentBorder")

    local linePool = {}
    local dividerPool = {}
    local columnPool = {}
    local entries = {}
    local entryCount = 0

    local PAD_X = 12
    local PAD_Y = 10
    local LINE_GAP = 4

    local function acquireLine(idx)
        local fs = linePool[idx]
        if not fs then
            fs = tip:CreateFontString(nil, "OVERLAY", "GameFontHighlight")
            fs:SetJustifyH("LEFT")
            if fs.SetJustifyV then
                fs:SetJustifyV("TOP")
            end
            linePool[idx] = fs
        end
        return fs
    end

    local function acquireDivider(idx)
        local d = dividerPool[idx]
        if not d then
            d = tip:CreateTexture(nil, "ARTWORK")
            DS.setFill(d, "tooltipRule")
            d:SetHeight(1)
            dividerPool[idx] = d
        end
        return d
    end

    local function pushEntry(kind)
        entryCount = entryCount + 1
        local e = entries[entryCount]
        if not e then
            e = {}
            entries[entryCount] = e
        end
        e.kind = kind
        return e
    end

    function tip:Begin(owner, opts)
        opts = opts or {}
        self._animated = opts.animate==true
        self._owner = owner
        self._anchor = opts.anchor or "RIGHT"
        self._minW = opts.minWidth or 180
        self._maxW = opts.maxWidth or 340
        self._gap = opts.gap or 8
        entryCount = 0
    end

    function tip:AddTitle(text, colorToken)
        local e = pushEntry("text")
        e.text = text or ""
        e.color = colorToken or "textPrimary"
        e.size = DS.type.body.size
        e.wrap = true
        e.spacing = 2
        e.padTop = 0
        e.padBottom = 1
    end

    function tip:AddLine(text, colorToken, opts)
        opts = opts or {}
        local preset = DS.type[opts.style or "meta"] or DS.type.meta
        local e = pushEntry("text")
        -- Store verbatim so native protected comment tokens pass directly to FontString:SetText
        e.text = text or ""
        e.color = colorToken or preset.color
        e.size = opts.size or preset.size
        e.wrap = opts.wrap == true
        e.spacing = opts.spacing or 2
        e.padTop = opts.padTop
        e.padBottom = opts.padBottom or 0
    end

    function tip:AddDivider(padTop, padBottom)
        local e = pushEntry("divider")
        e.padTop = padTop or 6
        e.padBottom = padBottom or 6
    end

    -- Column rows share the tooltip's vertical flow but have independent anchors.
    function tip:AddColumns(layout, values, atlas, gap)
        local e = pushEntry("columns")
        e.layout, e.values, e.atlas = layout, values, atlas
        e.padTop, e.padBottom = gap or 0, 0
    end

    local function placeColumns(index, entry, y, width)
        local row = columnPool[index]
        if not row then
            row = DS.createSurface(tip, {})
            row:EnableMouse(false)
            row.cells = {}
            row.icon = row:CreateTexture(nil, "ARTWORK")
            row.icon:SetSize(DS.size.detailIcon, DS.size.detailIcon)
            row.icon:SetPoint("LEFT", row, "LEFT", 0, 0)
            columnPool[index] = row
        end
        row:SetSize(width, DS.size.detailRow)
        row:SetPoint("TOPLEFT", tip, "TOPLEFT", PAD_X, -y)
        if entry.atlas then row.icon:SetAtlas(entry.atlas, false) end
        row.icon:SetShown(entry.atlas ~= nil)
        for i, col in ipairs(entry.layout) do
            local cell = row.cells[i]
            if not cell then
                cell = DS.createText(row, { style = "meta" })
                row.cells[i] = cell
            end
            local x = math.floor(width * (col.at or 0)) + (col.offset or 0)
            cell:SetPoint("LEFT", row, "LEFT", x, 0)
            cell:SetSize(col.width, DS.size.detailRow)
            cell:SetJustifyH(col.align or "LEFT")
            DS.setTextColor(cell, col.color or "textPrimary")
            cell:SetText(entry.values[i] or "")
            cell:Show()
        end
        for i = #entry.layout + 1, #row.cells do row.cells[i]:Hide() end
        row:Show()
    end

    function tip:Finish()
        local minContentW = math.max(80, self._minW - PAD_X * 2)
        local maxContentW = math.max(minContentW, self._maxW - PAD_X * 2)

        local lineIdx = 0
        local divIdx, columnIdx = 0, 0
        local measuredW = 0

        -- Pass 1: configure pooled FontStrings and measure natural width
        for i = 1, entryCount do
            local e = entries[i]
            if e.kind == "text" then
                lineIdx = lineIdx + 1
                local fs = acquireLine(lineIdx)
                e._fs = fs
                fs:SetFont(FONT_PATH, e.size, "")
                DS.setTextColor(fs, e.color)
                fs:SetWordWrap(e.wrap)
                if fs.SetNonSpaceWrap then
                    fs:SetNonSpaceWrap(e.wrap)
                end
                fs:SetSpacing(e.spacing)
                fs:SetWidth(0)
                fs:SetHeight(0)
                fs:SetText(e.text)
                local w = (fs:GetStringWidth() or 0) + 2
                if w > measuredW then measuredW = w end
            end
        end

        for i = lineIdx + 1, #linePool do
            linePool[i]:Hide()
        end

        local contentW = math.max(minContentW, math.min(maxContentW, math.ceil(measuredW)))

        -- Pass 2: position entries and compute exact dynamic wrapped height
        local y = PAD_Y
        local prevKind = nil
        for i = 1, entryCount do
            local e = entries[i]
            if i > 1 then
                if e.kind == "divider" then
                    y = y + e.padTop
                elseif prevKind == "divider" then
                    y = y + (e.padTop or 0)
                else
                    y = y + (e.padTop or LINE_GAP)
                end
            end

            if e.kind == "divider" then
                divIdx = divIdx + 1
                local d = acquireDivider(divIdx)
                d:ClearAllPoints()
                d:SetPoint("TOPLEFT", self, "TOPLEFT", PAD_X, -y)
                d:SetPoint("TOPRIGHT", self, "TOPRIGHT", -PAD_X, -y)
                d:Show()
                y = y + 1 + e.padBottom
            elseif e.kind == "columns" then
                columnIdx = columnIdx + 1
                placeColumns(columnIdx, e, y, contentW)
                y = y + DS.size.detailRow
            else
                local fs = e._fs
                fs:ClearAllPoints()
                fs:SetPoint("TOPLEFT", self, "TOPLEFT", PAD_X, -y)
                fs:SetWidth(contentW)
                fs:SetHeight(0)
                fs:Show()
                local h = math.ceil(fs:GetStringHeight() or 0)
                local minH = e.size + 3
                if h < minH then h = minH end
                y = y + h + e.padBottom
            end
            prevKind = e.kind
        end

        for i = columnIdx + 1, #columnPool do columnPool[i]:Hide() end
        for i = divIdx + 1, #dividerPool do
            dividerPool[i]:Hide()
        end

        local totalW = contentW + PAD_X * 2
        local totalH = y + PAD_Y
        self:SetSize(totalW, totalH)

        -- Position relative to owner in UIParent coordinates with screen-edge flipping & clamping
        local owner = self._owner
        local screenW = UIParent:GetWidth()
        local screenH = UIParent:GetHeight()
        local uiScale = UIParent:GetEffectiveScale()
        local ownerScale = owner and owner:GetEffectiveScale() or uiScale
        local scaleRatio = (uiScale and uiScale > 0 and ownerScale and ownerScale > 0) and (ownerScale / uiScale) or 1

        local oLeft = owner and owner:GetLeft()
        local oRight = owner and owner:GetRight()
        local oTop = owner and owner:GetTop()
        local oBottom = owner and owner:GetBottom()

        self:ClearAllPoints()
        self.position=nil
        self:SetScale(1)
        if oLeft and oRight and oTop and oBottom and screenW and screenH and screenW > 0 and screenH > 0 then
            oLeft = oLeft * scaleRatio
            oRight = oRight * scaleRatio
            oTop = oTop * scaleRatio
            oBottom = oBottom * scaleRatio

            local edge = 12
            local gap = self._gap
            local x, yTop
            if self._anchor == "BOTTOM" then
                x = oLeft
                yTop = oBottom - gap
                if yTop - totalH < edge then
                    yTop = oTop + gap + totalH
                end
            else
                if self._anchor == "LEFT" then
                    x = oLeft - gap - totalW
                    if x < edge then
                        x = oRight + gap
                    end
                else
                    x = oRight + gap
                    if x + totalW > screenW - edge then
                        x = oLeft - gap - totalW
                    end
                end
                yTop = oTop
                if yTop - totalH < edge then
                    yTop = totalH + edge
                end
            end
            x = math.max(edge, math.min(screenW - edge - totalW, x))
            if yTop > screenH - edge then
                yTop = screenH - edge
            end

            local left,top=math.floor(x+0.5),math.floor(yTop+0.5)
            self:SetPoint("TOPLEFT",UIParent,"BOTTOMLEFT",left,top)
            if self._animated then
                self.position=function(rem)
                    local dy=Motion.transform(self,"tooltip",rem)
                    local scale=self:GetScale()
                    self:SetPoint("TOPLEFT",UIParent,"BOTTOMLEFT",left/scale,top/scale+dy)
                end
            end
        elseif owner then
            if self._anchor == "BOTTOM" then
                self:SetPoint("TOPLEFT", owner, "BOTTOMLEFT", 0, -self._gap)
            elseif self._anchor == "LEFT" then
                self:SetPoint("TOPRIGHT", owner, "TOPLEFT", -self._gap, 0)
            else
                self:SetPoint("TOPLEFT", owner, "TOPRIGHT", self._gap, 0)
            end
        else
            self:SetPoint("CENTER", UIParent, "CENTER", 0, 0)
        end

        if not self:IsShown() or self.closing then
            self.closing=false
            DS.appear(self,"tooltip",self.position)
        end
        self:Show()
    end

    function tip:IsOwned(owner)
        return self:IsShown() and self._owner == owner
    end

    function tip:HideFor(owner)
        if not owner or self._owner == owner then
            self._owner = nil
            if self._animated and self:IsShown() then
                self.closing=true
                DS.disappear(self,"tooltip",self.position)
            else
                self:Hide()
            end
        end
    end

    tip:SetScript("OnHide", function(self)
        self._owner = nil
        self.closing=false
        self.position=nil
        DS.fade(self,1)
        self:SetScale(1)
    end)

    return tip
end

function DS.getTooltip()
    if not sharedTooltip then
        sharedTooltip = DS.createTooltip()
    end
    return sharedTooltip
end
