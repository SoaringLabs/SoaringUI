-- Opt in per window. A single listener owns keyboard and outside-click routing;
-- host-managed windows can instead call Dismiss from their own Escape handler.
function DS.createOverlayStack(owner, opts)
    opts = opts or {}
    local stack, order, options = {}, {}, {}
    local listener = CreateFrame("Frame", nil, owner)
    local keyboard = opts.keyboard ~= false

    local function inside(frame, parent)
        while frame do
            if frame == parent then return true end
            frame = frame:GetParent()
        end
        return false
    end

    function stack:Top()
        return order[#order]
    end

    local function dismiss(frame)
        -- A fading layer retains its place until OnHide, including on key repeat.
        if frame.IsOpen and not frame:IsOpen() then return end
        local callback = options[frame].onDismiss
        if callback then callback(frame) else frame:Close() end
    end

    function stack:Dismiss()
        local top = self:Top()
        if not top or InCombatLockdown() then return false end
        local focus = GetCurrentKeyBoardFocus and GetCurrentKeyBoardFocus()
        if focus then
            if not inside(focus, owner) then return false end
            if inside(focus, top) then
                focus:ClearFocus()
                return true
            end
        end
        -- A modal that opts out must still protect the parent from this key.
        if options[top].closeOnEscape ~= false then dismiss(top) end
        return true
    end

    local function keyDown(self, key)
        if InCombatLockdown() then return end
        self:SetPropagateKeyboardInput(key ~= "ESCAPE" or not stack:Dismiss())
    end

    local function sync()
        local top = stack:Top()
        if top and options[top].closeOnOutside then
            listener:RegisterEvent("GLOBAL_MOUSE_DOWN")
        else
            listener:UnregisterEvent("GLOBAL_MOUSE_DOWN")
        end
        if not keyboard then return end
        if top and not InCombatLockdown() then
            listener:SetPropagateKeyboardInput(true)
            listener:SetScript("OnKeyDown", keyDown)
        else
            listener:SetScript("OnKeyDown", nil)
        end
        for _, event in ipairs({"PLAYER_REGEN_ENABLED", "PLAYER_REGEN_DISABLED"}) do
            if top then listener:RegisterEvent(event) else listener:UnregisterEvent(event) end
        end
    end

    listener:SetScript("OnEvent", function(_, event)
        if event ~= "GLOBAL_MOUSE_DOWN" then sync(); return end
        local top = stack:Top()
        local o = options[top]
        if not o or not o.closeOnOutside then return end
        if top:IsMouseOver() or (o.anchor and o.anchor:IsMouseOver()) then return end
        dismiss(top)
    end)

    local function remove(frame)
        for i = #order, 1, -1 do
            if order[i] == frame then
                table.remove(order, i)
                return true
            end
        end
    end

    function stack:Raise(frame)
        assert(options[frame], "Overlay is not attached to this stack")
        if not frame:IsShown() or (frame.IsVisible and not frame:IsVisible()) then return end
        if self:Top() == frame then return end
        -- Children stay above their parent even if a containing drawer reopens.
        for i = #order, 1, -1 do
            if order[i] == frame then break end
            if inside(order[i], frame) then return end
        end
        remove(frame)
        order[#order + 1] = frame
        -- Recompute from the owner so repeated reversals cannot ratchet levels up.
        local level = owner:GetFrameLevel()
        for _, layer in ipairs(order) do
            level = math.max(level, layer:GetParent():GetFrameLevel()) + 20
            if layer:GetFrameLevel() ~= level then layer:SetFrameLevel(level) end
        end
        sync()
    end

    function stack:Attach(frame, settings)
        settings = settings or {}
        assert(frame ~= owner and inside(frame, owner), "Overlay must be a child of the stack owner")
        assert(not options[frame], "Overlay is already attached")
        assert(settings.onDismiss or frame.Close, "Overlay requires Close or onDismiss")
        options[frame] = settings
        frame:HookScript("OnShow", function(shown) stack:Raise(shown) end)
        frame:HookScript("OnHide", function(hidden)
            if remove(hidden) then sync() end
            -- OnHide can also mean an ancestor was hidden. Do not resurrect
            -- menus or pending keyboard targets when that ancestor reopens.
            if hidden:IsShown() then hidden:Hide() end
        end)
        self:Raise(frame)
        return frame
    end

    function stack:Clear()
        while #order > 0 do
            local frame = table.remove(order)
            frame:Hide()
        end
        sync()
    end
    owner:HookScript("OnHide", function() stack:Clear() end)
    return stack
end
