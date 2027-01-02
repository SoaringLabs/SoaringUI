'use client'
import { useEffect, useRef, useState } from 'react'
import theme from '../../src/tokens/theme.json'

const engine = theme.motionEngine
const durations = { ...theme.motion, ...engine.durations }
const easings = engine.easings
const distances = engine.distances
const scales = engine.scales
const presets = engine.presets
const exitFactor = durations.exitFactor ?? 0.78

/**
 * Compile all motion CSS custom properties from src/tokens/theme.json.
 * Keeps legacy `--<key>Motion` variables intact alongside the unified engine tokens.
 */
export function buildMotionVariables() {
  const vars = {}
  for (const [key, value] of Object.entries(theme.motion)) {
    vars['--' + key + 'Motion'] = value + 's'
  }
  for (const [key, value] of Object.entries(durations)) {
    if (key === 'exitFactor') continue
    vars['--m-dur-' + key] = value + 's'
    vars['--m-dur-' + key + '-exit'] = +(value * exitFactor).toFixed(3) + 's'
  }
  for (const [key, value] of Object.entries(easings)) {
    vars['--m-ease-' + key] = value
  }
  for (const [key, value] of Object.entries(distances)) {
    vars['--m-dist-' + key] = value + 'px'
  }
  for (const [key, value] of Object.entries(scales)) {
    vars['--m-scale-' + key] = String(value)
  }
  for (const [name, preset] of Object.entries(presets)) {
    if (preset.ease) {
      vars['--m-tr-' + name] =
        'var(--m-dur-' + preset.duration + ') var(--m-ease-' + preset.ease + ')'
    }
  }
  return vars
}

export const motionVariables = buildMotionVariables()
export const motionSpec = engine

/**
 * Single shared requestAnimationFrame scheduler (mirrors Lua Motion.lua driver).
 * Runs only while at least one transition is active; idles at 0% CPU otherwise.
 */
const subscribers = new Set()
const pending = []
let rafId = 0
let dispatching = false
let lastTimestamp = 0

function tickFrame(now) {
  rafId = 0
  const dt = lastTimestamp ? Math.min(0.05, Math.max(0, (now - lastTimestamp) / 1000)) : 0
  lastTimestamp = now
  dispatching = true
  for (const fn of subscribers) pending.push(fn)
  for (let i = 0; i < pending.length; i++) {
    const fn = pending[i]
    if (subscribers.has(fn)) fn(dt)
  }
  pending.length = 0
  dispatching = false
  if (subscribers.size > 0) {
    rafId = requestAnimationFrame(tickFrame)
  } else {
    lastTimestamp = 0
  }
}

export function subscribeMotion(fn) {
  if (typeof window === 'undefined' || typeof requestAnimationFrame !== 'function') {
    return () => {}
  }
  subscribers.add(fn)
  if (!rafId && !dispatching) {
    lastTimestamp = 0
    rafId = requestAnimationFrame(tickFrame)
  }
  return () => {
    subscribers.delete(fn)
    if (subscribers.size === 0 && rafId) {
      cancelAnimationFrame(rafId)
      rafId = 0
      lastTimestamp = 0
    }
  }
}

/**
 * Reactive prefers-reduced-motion hook, safe for SSR and offline bundles.
 */
export function useReducedMotion() {
  const [reduced, setReduced] = useState(false)
  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)')
    const sync = () => setReduced(mq.matches)
    sync()
    if (mq.addEventListener) {
      mq.addEventListener('change', sync)
      return () => mq.removeEventListener('change', sync)
    }
    mq.addListener(sync)
    return () => mq.removeListener(sync)
  }, [])
  return reduced
}

export function getPreset(name) {
  const spec = presets[name] || presets.panel
  const dur = durations[spec.duration] ?? theme.motion[name] ?? 0.16
  return {
    name,
    duration: dur,
    exitDuration: +(dur * exitFactor).toFixed(3),
    offsetY: spec.offsetY ? (distances[spec.offsetY] ?? 4) : 0,
    scale: spec.scale ? (scales[spec.scale] ?? 1) : 1,
    enterEase: easings[spec.enterEase || spec.ease || 'enter'],
    exitEase: easings[spec.exitEase || spec.ease || 'exit'],
  }
}

// CSS cubic-bezier maps elapsed time to x, not directly to the Bézier parameter.
// Compile once per curve so the JS driver and CSS controls follow the same path.
const curves = new Map()
const quadratic = (t) => t * (2 - t)
export function easingFor(css) {
  if (css === easings.quadratic) return quadratic
  if (curves.has(css)) return curves.get(css)
  if (css === 'linear') return (t) => t
  const [x1, y1, x2, y2] = css.slice(13, -1).split(',').map(Number)
  const at = (t, a, b) => 3 * (1 - t) * t * ((1 - t) * a + t * b) + t * t * t
  function sample(x) {
    if (x <= 0 || x >= 1) return x
    let lo = 0,
      hi = 1
    for (let i = 0; i < 18; i++) {
      const t = (lo + hi) / 2
      const time = at(t, x1, x2)
      if (time === x) return at(t, y1, y2)
      if (time < x) lo = t
      else hi = t
    }
    return at((lo + hi) / 2, y1, y2)
  }
  curves.set(css, sample)
  return sample
}

export function usePresence(open, presetName = 'panel', opts = {}) {
  const reduced = useReducedMotion() || opts.animate === false
  const preset = getPreset(presetName)
  const direction = opts.direction ?? 1 // 1: slide from -offsetY to 0; -1: slide from +offsetY to 0
  const axis = opts.axis ?? 'y'

  const [state, setState] = useState(() => ({
    mounted: !!open,
    progress: open ? 1 : 0,
    phase: open ? 'entered' : 'exited',
  }))

  const animRef = useRef({
    progress: open ? 1 : 0,
    start: open ? 1 : 0,
    goal: open ? 1 : 0,
    elapsed: 0,
    duration: 0,
    unsub: null,
  })

  useEffect(() => {
    const a = animRef.current
    const goal = open ? 1 : 0

    if (a.unsub) {
      a.unsub()
      a.unsub = null
    }

    if (reduced) {
      a.progress = goal
      a.start = goal
      a.goal = goal
      setState({
        mounted: !!open,
        progress: goal,
        phase: open ? 'entered' : 'exited',
      })
      return
    }

    const delta = Math.abs(goal - a.progress)
    if (delta < 0.0005) {
      a.progress = goal
      a.goal = goal
      setState({
        mounted: !!open,
        progress: goal,
        phase: open ? 'entered' : 'exited',
      })
      return
    }

    const baseDuration = open ? preset.duration : preset.exitDuration
    const interpolate = easingFor(open ? preset.enterEase : preset.exitEase)
    a.start = a.progress
    a.goal = goal
    a.elapsed = 0
    a.duration = Math.max(0.016, baseDuration * delta)

    setState({
      mounted: true,
      progress: a.progress,
      phase: open ? 'enter' : 'exit',
    })

    a.unsub = subscribeMotion((dt) => {
      a.elapsed += dt
      const t = Math.min(1, a.elapsed / a.duration)
      const eased = interpolate(t)
      const next = a.start + (a.goal - a.start) * eased
      a.progress = t >= 1 ? a.goal : next

      if (t >= 1) {
        if (a.unsub) {
          a.unsub()
          a.unsub = null
        }
        setState({
          mounted: a.goal === 1,
          progress: a.goal,
          phase: a.goal === 1 ? 'entered' : 'exited',
        })
      } else {
        setState({
          mounted: true,
          progress: a.progress,
          phase: a.goal === 1 ? 'enter' : 'exit',
        })
      }
    })

    return () => {
      if (a.unsub) {
        a.unsub()
        a.unsub = null
      }
    }
  }, [open, reduced, preset.duration, preset.exitDuration, preset.enterEase, preset.exitEase])

  const rem = 1 - state.progress
  const shift = +(preset.offsetY * rem * direction).toFixed(2)
  const sc = +(preset.scale + (1 - preset.scale) * state.progress).toFixed(4)
  const translateValue = reduced ? 'none' : axis === 'x' ? `${-shift}px 0` : `0 ${-shift}px`

  const style = {
    opacity: +state.progress.toFixed(4),
    translate: translateValue,
    scale: reduced ? '1' : String(sc),
    pointerEvents: open ? undefined : 'none',
  }

  return {
    mounted: state.mounted,
    progress: state.progress,
    phase: state.phase,
    reduced,
    style,
  }
}

/**
 * Precision refresh rotation controller (mirrors Lua Icon.lua refresh icon).
 * Spins steadily at `theme.motion.refreshTurn` while busy, then decelerates
 * quadratically over `theme.motion.refreshStop` to settle cleanly on the next half-turn.
 */
export function useRefreshMotion(busy) {
  const reduced = useReducedMotion()
  const [angle, setAngle] = useState(0)
  const [settling, setSettling] = useState(false)
  const stateRef = useRef({
    turns: 0,
    busy: !!busy,
    startTurns: 0,
    goalTurns: 0,
    elapsed: 0,
    unsub: null,
  })

  useEffect(() => {
    const s = stateRef.current
    if (s.unsub) {
      s.unsub()
      s.unsub = null
    }
    if (reduced) {
      s.turns = 0
      s.busy = !!busy
      setAngle(0)
      setSettling(false)
      return
    }

    const turnDuration = theme.motion.refreshTurn || 1.1
    const stopDuration = theme.motion.refreshStop || 0.36

    if (busy) {
      s.busy = true
      setSettling(false)
      s.unsub = subscribeMotion((dt) => {
        s.turns = (s.turns + dt / turnDuration) % 1000
        setAngle(s.turns * 360)
      })
    } else if (s.busy || s.turns % 0.5 > 0.001) {
      s.busy = false
      const normalized = s.turns % 1
      const nextHalf = Math.ceil(normalized * 2 + 0.0001) / 2
      s.startTurns = normalized
      s.goalTurns = nextHalf
      s.elapsed = 0
      const span = Math.max(0.05, nextHalf - normalized)
      const dur = stopDuration * Math.min(1, span * 2)
      setSettling(true)

      s.unsub = subscribeMotion((dt) => {
        s.elapsed += dt
        const left = Math.max(0, 1 - s.elapsed / dur)
        const current = s.goalTurns - (s.goalTurns - s.startTurns) * left * left
        s.turns = current
        setAngle(current * 360)
        if (left === 0) {
          s.turns = s.goalTurns % 1
          setAngle(s.turns * 360)
          setSettling(false)
          if (s.unsub) {
            s.unsub()
            s.unsub = null
          }
        }
      })
    } else {
      setSettling(false)
    }

    return () => {
      if (s.unsub) {
        s.unsub()
        s.unsub = null
      }
    }
  }, [busy, reduced])

  return { angle, settling, reduced }
}

/**
 * Smooth frame-driven countdown progress (1 -> 0) for timed overlays like Toast.
 */
export function useMotionCountdown(active, durationSec, paused, onComplete) {
  const reduced = useReducedMotion()
  const [ratio, setRatio] = useState(1)
  const cbRef = useRef(onComplete)
  cbRef.current = onComplete
  const stateRef = useRef({ remaining: durationSec, active: false })

  useEffect(() => {
    if (!active) {
      stateRef.current.active = false
      stateRef.current.remaining = durationSec
      return
    }
    if (!stateRef.current.active) {
      stateRef.current.active = true
      stateRef.current.remaining = durationSec
      setRatio(1)
    }
    if (paused) return

    const total = Math.max(0.1, durationSec)
    if (reduced) {
      const start = performance.now()
      const timer = setTimeout(() => cbRef.current?.(), stateRef.current.remaining * 1000)
      return () => {
        clearTimeout(timer)
        stateRef.current.remaining = Math.max(
          0,
          stateRef.current.remaining - (performance.now() - start) / 1000,
        )
      }
    }
    const unsub = subscribeMotion((dt) => {
      stateRef.current.remaining = Math.max(0, stateRef.current.remaining - dt)
      const nextRatio = stateRef.current.remaining / total
      setRatio(nextRatio)
      if (stateRef.current.remaining <= 0) {
        stateRef.current.active = false
        unsub()
        cbRef.current?.()
      }
    })
    return unsub
  }, [active, durationSec, paused, reduced])

  return ratio
}
