function DS.createMoney(parent,o)
    local text=DS.createText(parent,o)
    function text:SetCopper(v)
        self:SetText(string.format("|cffffd36b%d|r %s  |cffc8c8c8%d|r %s  |cffc98153%d|r %s",
            math.floor(v/10000),o.gold or GOLD_AMOUNT_SYMBOL or "g",
            math.floor(v/100)%100,o.silver or SILVER_AMOUNT_SYMBOL or "s",v%100,o.copper or COPPER_AMOUNT_SYMBOL or "c"))
    end
    text:SetCopper(o.value or 0)
    return text
end
