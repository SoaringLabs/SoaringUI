local function closeOnEscape(self,key)
    if InCombatLockdown() then return end
    self:SetPropagateKeyboardInput(key~="ESCAPE")
    if key=="ESCAPE" then self:Close() end
end

local function bindEscape(frame,enabled)
    if enabled and not InCombatLockdown() then
        frame:SetPropagateKeyboardInput(true)
        frame:SetScript("OnKeyDown",closeOnEscape)
    else
        frame:SetScript("OnKeyDown",nil)
    end
end
