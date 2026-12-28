function DS.createBar(parent,o)
    o=o or {}
    local pad=o.padding or L.padding
    return makeBar(parent,o,L.bar,o.bg or "bgToolbar",pad,pad)
end
