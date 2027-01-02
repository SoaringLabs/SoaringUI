-- Motion is local to this addon. Durations are seconds from the shared theme.
-- Owned widgets can use their own OnUpdate slot, so the client pauses them
-- with their parent. Arbitrary frames and textures share the opacity driver.
local Motion = {}
local reduced = false
local cycles = {}
local completing = {}
local tweens = setmetatable({}, {__mode="k"})
local spareTween

local function duration(kind)
    if reduced then return 0 end
    return type(kind)=="number" and kind or DS.motion[kind] or 0
end

-- Use the same CSS timing functions as the site, generated at build time.
local function coordinate(t, a, b)
    local u = 1-t
    return 3*u*u*t*a + 3*u*t*t*b + t*t*t
end

local function quadraticOut(t) return t*(2-t) end
local function quadraticIn(t) return t*t end
local function linear(t) return t end
local curves={quadratic=quadraticOut,linear=linear}

-- Resolve once when a transition starts. The common interaction curve has
-- a closed form, so only custom Bézier curves need to search for x.
local function easing(kind,exiting)
    if not kind then return exiting and quadraticIn or quadraticOut end
    local preset=motionPresets[kind]
    if not preset then return quadraticOut end
    local name=preset.ease or (exiting and preset.exitEase or preset.enterEase)
    if curves[name] then return curves[name] end
    local c=motionCurves[name]
    if not c then return linear end
    local function sample(progress)
        if progress<=0 or progress>=1 then return progress end
        local lo,hi=0,1
        for i=1,18 do
            local t=(lo+hi)/2
            if coordinate(t,c.x1,c.x2)<progress then lo=t else hi=t end
        end
        return coordinate((lo+hi)/2,c.y1,c.y2)
    end
    curves[name]=sample
    return sample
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
    local track=tweens[frame]
    if track then
        tweens[frame]=nil
        track.paint,track.complete=nil,nil
        track.next=spareTween
        spareTween=track
    end
    frame:SetScript("OnUpdate", nil)
end

-- Detach first. The last paint can itself replace or cancel this transition.
local function finishTween(frame, to, paint, complete)
    Motion.stop(frame)
    if complete then completing[frame] = true end
    paint(to)
    if completing[frame] then
        completing[frame] = nil
        complete()
    end
end

local function stepTween(frame,dt)
    local track=tweens[frame]
    track.elapsed=track.elapsed+dt
    if reduced or track.elapsed>=track.seconds then
        finishTween(frame,track.to,track.paint,track.complete)
        return
    end
    local t=track.elapsed/track.seconds
    local progress=track.ease(t)
    track.paint(track.from+(track.to-track.from)*progress)
end

-- Each active frame borrows one record. Reversals keep it until the final paint.
local function tween(frame, from, to, seconds, paint, complete, kind, exiting)
    cycles[frame],completing[frame]=nil,nil
    if seconds<=0 or from==to then
        finishTween(frame,to,paint,complete)
        return
    end
    local track=tweens[frame]
    if not track then
        track=spareTween or {}
        spareTween,track.next=track.next,nil
        tweens[frame]=track
    end
    track.from,track.to,track.seconds,track.elapsed=from,to,seconds,0
    track.paint,track.complete,track.ease=paint,complete,easing(kind,exiting)
    frame:SetScript("OnUpdate",stepTween)
    paint(from)
end

local function timing(kind, from, to, span)
    local seconds = duration(kind) * (span or math.abs(to - from))
    local exiting = to < from and motionPresets[kind] and motionPresets[kind].exitEase
    if exiting then seconds = seconds * DS.motion.exitFactor end
    return seconds,exiting
end

function Motion.tween(frame, kind, from, to, paint, complete, snap, span)
    if snap or from==to or reduced then
        finishTween(frame,to,paint,complete)
        return
    end
    local seconds,exiting=timing(kind,from,to,span)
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
    Motion.stop(frame)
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
    Motion.stop(frame)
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
local work,epoch = {},0
local spareColors

-- Keep buffers for concurrent transitions, not for every widget ever hovered.
-- No frame, palette or callback remains reachable through the free list.
local function recycleColors(track)
    track.target,track.paint=nil,nil
    track.next=spareColors
    spareColors=track
end

-- Output stays in straight RGBA for WoW. Weight the RGB interpolation by
-- alpha so an opaque-to-translucent fill cannot flash brighter mid-flight.
local function paintColors(track,t)
    local values=track.values
    for i=1,track.count do
        local c=values[i]
        if c then
            local goal=track.target[i]
            if t==1 then
                c[1],c[2],c[3],c[4]=goal[1],goal[2],goal[3],goal[4]
            else
                local a=track.channels[i]
                local alpha=(1-t)*a[4]+t*goal[4]
                local weight=alpha>0 and t*goal[4]/alpha or t
                c[1]=a[1]+(goal[1]-a[1])*weight
                c[2]=a[2]+(goal[2]-a[2])*weight
                c[3]=a[3]+(goal[3]-a[3])*weight
                c[4]=alpha
            end
        end
    end
    track.paint(unpack(values,1,track.count))
end

local function tick(self, dt)
    -- Snapshot references before calling any host code. A callback may replace
    -- or cancel another track, or even add a new target during this tick.
    epoch=epoch+1
    local n = 0
    for _, track in pairs(transitions) do
        n = n + 1
        work[n] = track
    end
    for i=1,n do
        local track = work[i]
        work[i] = nil
        local target = track.target
        if target and transitions[target] == track and track.started~=epoch then
            track.elapsed = track.elapsed + dt
            local progress = reduced and 1 or math.min(1, track.elapsed / track.seconds)
            local v = track.ease(progress)
            if progress == 1 then transitions[target] = nil end
            if track.paint then
                paintColors(track,math.min(1,math.max(0,v)))
                if progress==1 then recycleColors(track) end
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

-- A snap paints the full palette. During animation unchanged slots are nil:
-- skip their native texture/font writes, especially the four border edges.
-- Allocate channel buffers lazily, only for colors that actually move.
function Motion.colors(kind,paint)
    local goal,interpolate={},easing(kind)
    return function(snap,...)
        local count=select("#",...)
        local seconds=duration(kind)
        local active=transitions[goal]
        if snap or seconds==0 or not goal[1] then
            if active then
                transitions[goal]=nil
                recycleColors(active)
                if not next(transitions) then driver:Hide() end
            end
            for i=1,count do goal[i]=DS.resolveColor((select(i,...))) end
            paint(unpack(goal,1,count))
            return
        end
        local changed=false
        for i=1,count do
            if goal[i]~=DS.resolveColor((select(i,...))) then changed=true; break end
        end
        if not changed then return end
        local track=active
        if not track then
            track=spareColors or {channels={},values={}}
            spareColors,track.next=track.next,nil
            track.target,track.paint,track.ease,track.count=goal,paint,interpolate,count
        end
        local moving=false
        for i=1,count do
            local a=active and track.values[i] or goal[i]
            local b=DS.resolveColor((select(i,...)))
            goal[i]=b
            if a==b or (a[1]==b[1] and a[2]==b[2] and a[3]==b[3] and a[4]==b[4]) then
                track.values[i]=nil
            else
                local start=track.channels[i]
                if not start then start={out={}}; track.channels[i]=start end
                start[1],start[2],start[3],start[4]=a[1],a[2],a[3],a[4]
                local out=start.out
                out[1],out[2],out[3],out[4]=a[1],a[2],a[3],a[4]
                track.values[i]=out
                moving=true
            end
        end
        if not moving then
            transitions[goal]=nil
            recycleColors(track)
            if driver and not next(transitions) then driver:Hide() end
            return
        end
        -- If another paint retargeted this palette during tick, wait one frame.
        track.seconds,track.elapsed,track.started=seconds,0,epoch
        transitions[goal]=track
        if not active then wake() end
    end,goal
end

-- Owners that also draw their own decorations can skip idle hide repaints.
function Motion.pending(key)
    return transitions[key]~=nil
end

-- A trigger and its popover should settle together, including on reversal.
-- Keep the color curve while matching the remaining travel time.
function Motion.matchDuration(key,kind,from,to)
    local track=transitions[key]
    if track and track.elapsed==0 then track.seconds=timing(kind,from,to) end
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
        ease=easing(kind,hide), position=position, hide=hide}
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
        if y==offset then return end
        offset=y
        if paint then paint(y); return end
        face:SetPoint("TOPLEFT",b,"TOPLEFT",0,-y)
        face:SetPoint("BOTTOMRIGHT",b,"BOTTOMRIGHT",0,-y)
    end
    local function reset()
        if not held and not descending and offset==0 then return end
        held,descending=false,false
        Motion.stop(face)
        place(0)
    end
    local function lift()
        Motion.tween(face,"press",offset,0,place,nil,false,1)
    end
    local function release()
        if not held then return end
        held=false
        if not descending then lift() end
    end
    local function arrive()
        descending=false
        if not held then lift() end
    end
    -- Complete a short tap even when both mouse events precede the next frame.
    b:HookScript("OnMouseDown",function()
        if b._enabled==false or b._state=="disabled" then return end
        held,descending=true,true
        Motion.tween(face,"pressDown",offset,motionDistances.pressY,place,arrive,false,1)
    end)
    b:HookScript("OnMouseUp",release)
    b:HookScript("OnLeave",release)
    b:HookScript("OnHide",reset)
    b:HookScript("OnDisable",reset)
end
