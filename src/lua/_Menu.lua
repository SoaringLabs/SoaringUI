local function attachMenu(frame,opts)
    if opts.stack then
        opts.stack:Attach(frame, {
            closeOnEscape=opts.closeOnEscape, closeOnOutside=opts.closeOnOutside~=false,
            anchor=opts.anchor or opts.trigger,
        })
    end
end

local function watchMenu(frame,opts,active)
    if opts.stack then
        -- Reversing a fade may leave the frame shown throughout.
        if active then opts.stack:Raise(frame) end
        return
    end
    bindEscape(frame,active and opts.closeOnEscape~=false)
    if opts.closeOnOutside==false then return end
    -- Hosts may already handle game events on the menu itself.
    if active then
        if not frame._outside then
            local listener=CreateFrame("Frame",nil,frame)
            frame._outside=listener
            listener:SetScript("OnEvent",function()
                local anchor=opts.anchor or opts.trigger
                if not frame:IsMouseOver() and not (anchor and anchor:IsMouseOver()) then frame:Close() end
            end)
        end
        frame._outside:RegisterEvent("GLOBAL_MOUSE_DOWN")
    elseif frame._outside then
        frame._outside:UnregisterEvent("GLOBAL_MOUSE_DOWN")
    end
end

local function cursorPosition(frame,parent,spec,edge)
    local w,h=frame:GetWidth(),frame:GetHeight()
    local parentW = parent:GetWidth() or 940
    local parentH = parent:GetHeight() or 560
    local x, anchorY = spec.fallbackX or edge, spec.fallbackY or edge
    local usedCursor = false
    if spec.atCursor ~= false and GetCursorPosition then
        local scale = parent:GetEffectiveScale()
        local left, top = parent:GetLeft(), parent:GetTop()
        if scale and scale > 0 and left and top then
            local cx, cy = GetCursorPosition()
            if cx and cy then
                local lx = cx / scale - left
                local ly = top - cy / scale
                if lx >= 0 and lx <= parentW and ly >= 0 and ly <= parentH then
                    x, anchorY = lx, ly
                    usedCursor = true
                end
            end
        end
    end

    local gap = usedCursor and 2 or 0
    local posX = x + gap
    if posX + w > parentW - edge then
        posX = x - w - gap
    end
    posX = math.max(edge, math.min(parentW - edge - w, math.floor(posX + 0.5)))

    local flippedUp = false
    local posY = anchorY + gap
    if posY + h > parentH - edge then
        posY = anchorY - h - gap
        flippedUp = true
    end
    posY = math.max(edge, math.min(parentH - edge - h, math.floor(posY + 0.5)))

    local sign = flippedUp and -1 or 1
    return function(rem)
        frame:ClearAllPoints()
        local shift=Motion.transform(frame,"menu",rem)
        local scale=frame:GetScale()
        frame:SetPoint("TOPLEFT",parent,"TOPLEFT",(posX+w*(1-scale)/2)/scale,-posY/scale+sign*shift)
    end
end
