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
