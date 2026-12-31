-- Motion is local to this addon. Durations are seconds from the shared theme.
-- Owned widgets can use their own OnUpdate slot, so the client pauses them
-- with their parent. Arbitrary frames and textures share the opacity driver.
local Motion = {}
local reduced = false
local cycles = {}
local completing = {}

local function duration(kind)
    if reduced then return 0 end
    return type(kind)=="number" and kind or DS.motion[kind] or 0
end

-- Use the same CSS timing functions as the site, generated at build time.
local function coordinate(t, a, b)
    local u = 1-t
    return 3*u*u*t*a + 3*u*t*t*b + t*t*t
end

local function ease(kind, progress, exiting)
    local preset = motionPresets[kind]
    if not preset then return 1-(1-progress)^2 end
    if progress<=0 or progress>=1 then return progress end
    local c = motionCurves[preset.ease or (exiting and preset.exitEase or preset.enterEase)]
    if not c then return progress end
    -- Preserve exact midpoints for hosts synchronizing position with alpha.
    if c.x1==1/3 and c.x2==2/3 and c.y1==2/3 and c.y2==1 then
        return 1-(1-progress)^2
    end
    local lo, hi = 0, 1
    for i=1,18 do
        local t = (lo+hi)/2
        if coordinate(t,c.x1,c.x2)<progress then lo=t else hi=t end
    end
    return coordinate((lo+hi)/2,c.y1,c.y2)
end

-- Scale only library-owned visuals, never an arbitrary host frame.
function Motion.transform(frame, kind, remaining)
    local preset=motionPresets[kind]
    local scale=1-remaining*(1-motionScales[preset.scale])
    frame:SetScale(scale)
    return motionDistances[preset.offsetY]*remaining/scale
end

function Motion.stop(frame)
    cycles[frame] = nil
    completing[frame] = nil
    frame:SetScript("OnUpdate", nil)
end

-- Replacing a track drops the old completion. Always detach before the final
-- paint, which can itself start a new animation via an OnHide/OnShow handler.
local function tween(frame, from, to, seconds, paint, complete, kind, exiting)
    cycles[frame] = nil
    completing[frame] = nil
    local elapsed = 0
    local function finish()
        Motion.stop(frame)
        if complete then completing[frame] = true end
        paint(to)
        if completing[frame] then
            completing[frame] = nil
            complete()
        end
    end
    if seconds <= 0 or from == to then finish(); return end
    frame:SetScript("OnUpdate", function(_, dt)
        elapsed = elapsed + dt
        if reduced or elapsed >= seconds then finish(); return end
        local t = elapsed / seconds
        local progress = kind and ease(kind,t,exiting) or (exiting and t*t or 1-(1-t)^2)
        paint(from + (to - from) * progress)
    end)
    paint(from)
end

function Motion.tween(frame, kind, from, to, paint, complete, snap, span)
    local seconds = snap and 0 or duration(kind) * (span or math.abs(to - from))
    local exiting = to < from and motionPresets[kind] and motionPresets[kind].exitEase
    if exiting then seconds = seconds * DS.motion.exitFactor end
    tween(frame, from, to, seconds, paint, complete, kind, exiting)
end

function DS.isReducedMotion()
    return reduced
end

-- The host reserves this frame's OnUpdate slot and chooses its full travel
-- duration in each direction. Reverse from the most recently painted value.
function DS.transition(frame, from, to, seconds, paint, complete)
    assert(from>=0 and from<=1 and to>=0 and to<=1, "Transition progress must be in [0,1]")
    assert(type(seconds)=="number" and seconds>=0 and seconds<math.huge, "Expected a finite nonnegative duration in seconds")
    assert(type(paint)=="function" and (complete==nil or type(complete)=="function"), "Invalid transition callback")
    tween(frame, from, to, duration(seconds)*math.abs(to-from), paint, complete, nil, to<from)
end

function Motion.cycle(frame, kind, phase, repeats, paint)
    local seconds = DS.motion[kind]
    if not seconds or seconds<=0 then Motion.stop(frame); paint(0); return end
    local function step(_, dt)
        phase = (phase + repeats * dt / seconds) % 1
        paint(phase)
    end
    local function sync()
        if reduced then
            frame:SetScript("OnUpdate",nil)
            phase=0
            paint(0)
        else
            frame:SetScript("OnUpdate",step)
        end
    end
    cycles[frame]=sync
    sync()
end

-- A message's readable dwell time remains independent of animation preferences.
function Motion.after(frame, seconds, complete, paint)
    local total = math.max(0.001, seconds)
    local function step(_,dt)
        seconds = seconds - dt
        if paint then paint(math.max(0, seconds / total), reduced) end
        if seconds <= 0 then Motion.stop(frame); complete() end
    end
    if paint then paint(1, reduced) end
    frame:SetScript("OnUpdate",step)
    return function(paused)
        if paused then Motion.stop(frame) else frame:SetScript("OnUpdate",step) end
    end
end

local transitions, driver = {}, nil
local work = {}
local function tick(self, dt)
    -- Snapshot references before calling any host code. A callback may replace
    -- or cancel another track, or even add a new target during this tick.
    local n = 0
    for _, track in pairs(transitions) do
        n = n + 1
        work[n] = track
    end
    for i=1,n do
        local track = work[i]
        work[i] = nil
        local target = track.target
        if transitions[target] == track then
            track.elapsed = track.elapsed + dt
            local progress = reduced and 1 or math.min(1, track.elapsed / track.seconds)
            local v = ease(track.kind, progress, track.hide)
            if progress == 1 then transitions[target] = nil end
            if track.paint then
                track.paint(math.min(1,math.max(0,v)))
            else
                local alpha = progress==1 and track.to or track.from + (track.to-track.from)*v
                target:SetAlpha(alpha)
                if track.position then track.position(1 - alpha) end
                if progress == 1 and track.hide and not transitions[target] and target:GetAlpha()==0 then
                    target:Hide()
                end
            end
        end
    end
    if not next(transitions) then self:Hide() end
end

local function wake()
    if not driver then
        driver = CreateFrame("Frame")
        driver:SetScript("OnUpdate", tick)
    end
    driver:Show()
end

-- One track per palette, independent of position, opacity and native scripts.
-- Reuse the interpolated RGBA arrays instead of allocating per paint.
function Motion.colors(kind,paint)
    local current,start,goal={},{},{}
    local function render(t)
        for i,color in ipairs(current) do
            local a,b=start[i],goal[i]
            for j=1,4 do color[j]=t==1 and b[j] or a[j]+(b[j]-a[j])*t end
        end
        paint(unpack(current))
    end
    return function(snap,...)
        local changed=false
        for i=1,select("#",...) do
            local nextColor=DS.resolveColor((select(i,...)))
            if goal[i]~=nextColor then changed=true end
            if not current[i] then current[i]={}; start[i]={}; snap=true end
            goal[i]=nextColor
        end
        if snap or duration(kind)==0 then
            transitions[current]=nil
            if driver and not next(transitions) then driver:Hide() end
            render(1)
        elseif changed then
            for i,color in ipairs(current) do for j=1,4 do start[i][j]=color[j] end end
            transitions[current]={target=current,seconds=duration(kind),kind=kind,elapsed=0,paint=render}
            wake()
        end
    end
end

local function fade(target, to, seconds, kind, position, hide)
    local from = target:GetAlpha()
    local old = transitions[target]
    if seconds<=0 or reduced or from==to then
        transitions[target]=nil
        target:SetAlpha(to)
        if position then position(1-to) end
        if hide then target:Hide() end
        if driver and not next(transitions) then driver:Hide() end
        return
    end
    if old and old.to==to and old.hide==hide and old.position==position then return end
    transitions[target]={target=target, from=from, to=to, seconds=seconds, elapsed=0,
        kind=kind, position=position, hide=hide}
    wake()
    if position then position(1-from) end
end

function DS.setReducedMotion(value)
    if reduced == (value == true) then return end
    reduced = value == true
    for _, sync in pairs(cycles) do sync() end
end

function DS.fade(target, goal, seconds)
    fade(target, goal, seconds or 0)
end

function DS.appear(target, kind, position)
    local old = transitions[target]
    local seconds = duration(kind)
    if old and old.hide then
        seconds = seconds * (1-target:GetAlpha())
    else
        DS.fade(target, kind=="control" and 0.55 or 0)
    end
    fade(target, 1, seconds, kind, position)
end

function DS.disappear(target, kind, position)
    fade(target, 0, duration(kind)*DS.motion.exitFactor*target:GetAlpha(), kind, position, true)
end

function DS.transitionDialog(shade, dialog, start, goal, onClosed, kind)
    Motion.tween(shade, kind or "panel", start, goal, function(alpha)
        shade:SetAlpha(alpha)
        local y=kind=="dialog" and Motion.transform(dialog,kind,1-alpha) or -motionDistances.dialogY*(1-alpha)
        dialog:SetPoint("CENTER",shade,"CENTER",0,y)
    end, goal==0 and onClosed or nil)
    if goal == 1 then shade:Show() end
end

-- Press feedback is independent from the hit target and its click callback.
function Motion.press(b,face,paint)
    local offset,held,descending=0,false,false
    local function place(y)
        offset=y
        if paint then paint(y); return end
        face:SetPoint("TOPLEFT",b,"TOPLEFT",0,-y)
        face:SetPoint("BOTTOMRIGHT",b,"BOTTOMRIGHT",0,-y)
    end
    local function reset()
        held,descending=false,false
        Motion.stop(face)
        place(0)
    end
    local function release()
        held=false
        if not descending then Motion.tween(face,"press",offset,0,place,nil,false,1) end
    end
    local function arrive()
        descending=false
        if not held then release() end
    end
    -- Complete a short tap even when both mouse events precede the next frame.
    b:HookScript("OnMouseDown",function()
        if b._enabled==false or b._state=="disabled" then return end
        held,descending=true,true
        Motion.tween(face,"press",offset,motionDistances.pressY,place,arrive,false,1)
    end)
    b:HookScript("OnMouseUp",release)
    b:HookScript("OnLeave",function() if held then release() end end)
    b:HookScript("OnHide",reset)
    b:HookScript("OnDisable",reset)
end
