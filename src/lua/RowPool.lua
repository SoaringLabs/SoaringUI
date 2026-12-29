-- Hosts draw their own cells. No sorting, scrolling or business state lives here.
function DS.createRowPool(parent, o)
    assert(o and o.create and o.bind, "RowPool requires create and bind callbacks")
    assert(type(o.count)=="number" and o.count>0 and o.count%1==0, "RowPool requires a positive count")
    local pool, slots, serial = {rows={}}, {}, 0
    for i=1,o.count do
        local row = assert(o.create(parent, i), "RowPool create must return a frame")
        assert(not slots[row], "RowPool requires distinct frames")
        pool.rows[i] = row
        slots[row] = {token=0}
        row:Hide()
    end

    -- A press can outlive its record, even when scrolling back to the same item.
    function pool:Token(row)
        local slot = slots[row]
        if slot and slot.index then return slot.token end
    end
    function pool:Get(row, token)
        local slot = slots[row]
        if slot and slot.index and (token == nil or token == slot.token) then
            return slot.item, slot.index
        end
    end
    local function release(row, slot)
        if not slot.index then return end
        local item, index = slot.item, slot.index
        slot.item, slot.index, slot.key = nil, nil, nil
        if o.reset then o.reset(row, item, index) end
    end
    function pool:Clear()
        for _,row in ipairs(self.rows) do
            release(row, slots[row])
            if row:IsShown() then row:Hide() end
        end
    end
    function pool:Update(items, first)
        first = first or 1
        assert(first >= 1 and first%1==0, "First row is a one-based index")
        for i,row in ipairs(self.rows) do
            local slot, index = slots[row], first+i-1
            local item = items[index]
            if item == nil then
                release(row, slot)
                if row:IsShown() then row:Hide() end
            else
                local key = item
                if o.key then
                    key = o.key(item, index)
                    assert(key ~= nil, "Missing row identity")
                end
                if slot.index ~= index or slot.key ~= key then
                    release(row, slot)
                    serial = serial + 1
                    slot.token = serial
                end
                slot.item, slot.index, slot.key = item, index, key
                o.bind(row, item, index, i)
                if not row:IsShown() then row:Show() end
            end
        end
    end
    return pool
end
