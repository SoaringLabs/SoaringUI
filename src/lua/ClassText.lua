function DS.createClassText(parent,o)
    local text=DS.createText(parent,o)
    text:SetTextColor(DS.classRGB(o.class))
    return text
end
