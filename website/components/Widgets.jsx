'use client'
import { useId, useState, useRef, useEffect, useCallback } from 'react'
import theme from '../../src/tokens/theme.json'
import { iconMap } from '../lib/catalog'
import { useSession } from './Shell'
import { usePresence, useRefreshMotion, useMotionCountdown } from '../lib/motion'
import {
  CheckGlyph,
  ChevronGlyph,
  CloseGlyph,
  SearchGlyph,
  SortGlyph,
  CornerTicks,
  RoleGlyph,
  ClassGlyph,
  ItemGlyph,
} from './glyphs'

const size = ({ w, h }) => ({ width: w, height: h, maxWidth: '100%' })

const CLASS_COLORS = {
  MAGE: '#69ccf0',
  WARRIOR: '#c69b6d',
  PALADIN: '#f48cba',
  HUNTER: '#aad372',
  ROGUE: '#fff468',
  PRIEST: '#ffffff',
  SHAMAN: '#0070dd',
  WARLOCK: '#8788ee',
  DRUID: '#ff7c0a',
  DEATHKNIGHT: '#c41e3a',
  MONK: '#00ff98',
  DEMONHUNTER: '#a330c9',
  EVOKER: '#33937f',
}

const QUALITY_COLORS = {
  0: '#9d9d9d',
  1: '#ffffff',
  2: '#1eff00',
  3: '#0070dd',
  4: '#a335ee',
  5: '#ff8000',
  6: '#e6cc80',
}

const ROLE_COLORS = {
  TANK: '#6ca6d8',
  HEALER: '#7bb88e',
  DAMAGER: '#d87e6c',
}

const lineIcons = {
  chevron: 'M4 8l8 8 8-8',
  close: 'M4 4l16 16M20 4L4 20',
  check: 'M3 11l6 6L22 5',
  ring: 'M1 12L4 4L12 1L20 4L23 12L20 20L12 23L4 20Z',
  star: 'M12 1l3.25 6.55 7.25 1.06-5.25 5.1 1.24 7.22L12 17.5l-6.49 3.43 1.24-7.22-5.25-5.1 7.25-1.06Z',
  window: 'M2 3h20v18H2ZM2 9h20M9 9v12',
  delisted: 'M22 12a10 10 0 1 1-20 0a10 10 0 1 1 20 0M5 5l14 14',
  info: 'M22 12a10 10 0 1 1-20 0a10 10 0 1 1 20 0M12 12v5M11.5 8h1',
  list: 'M3 5h3m4 0h11M3 12h3m4 0h11M3 19h3m4 0h11',
  pin: 'M12 23C9 18 4 13 4 9a8 8 0 1 1 16 0c0 4-5 9-8 14ZM11 9h2',
  search: 'M16 9.5a6.5 6.5 0 1 1-13 0a6.5 6.5 0 1 1 13 0M14 14l7.5 7.5',
}

export function Icon({ name, side = 12, spin = false, angle }) {
  if (lineIcons[name]) {
    return (
      <svg width={side} height={side} viewBox="0 0 24 24" fill="none" stroke="currentColor" aria-hidden="true">
        <path d={lineIcons[name]} strokeWidth="1.3" vectorEffect="non-scaling-stroke" />
      </svg>
    )
  }
  const file = iconMap[name]
  const src = process.env.NEXT_PUBLIC_OFFLINE_ICONS?.[file] || '/icons/' + file + '.png'
  const style = {
    width: side,
    height: side,
    '--img': 'url("' + src + '")',
    transform: angle !== undefined ? `rotate(${angle.toFixed(2)}deg)` : undefined,
  }
  return (
    <i
      aria-hidden="true"
      className={spin && angle === undefined ? 'icon spin' : 'icon'}
      style={style}
    />
  )
}

export function Action({
  label,
  variant = 'secondary',
  state,
  icon,
  iconOnly,
  pulseOnClick = true,
  pressFeedback,
  w = 96,
  h = 28,
  animate,
  onClick,
  className = '',
  ...events
}) {
  const { notify } = useSession()
  const [pulseSpin, setPulseSpin] = useState(false)
  const spinTimer = useRef(null)
  const { angle } = useRefreshMotion(pulseSpin)

  useEffect(() => () => clearTimeout(spinTimer.current), [])

  const map = theme.buttons[variant] || theme.buttons.secondary
  const base = map[state] || map.default
  const over = state && state !== 'default' ? map[state + 'Hover'] || base : map.hover || base
  const style = { ...size({ w, h }) }
  for (const [k, v] of Object.entries({
    base: base.bg,
    edge: base.border,
    ink: base.text,
    over: over.bg,
    rim: over.border,
    bright: over.text,
    iconInk: base.icon || base.text,
    iconBright: over.icon || over.text,
  })) {
    style['--' + k] = 'var(--' + v + ')'
  }

  function handleClick(e) {
    if (pulseOnClick && icon === 'refresh' && animate !== false && state !== 'disabled') {
      clearTimeout(spinTimer.current)
      setPulseSpin(true)
      spinTimer.current = setTimeout(
        () => setPulseSpin(false),
        theme.motionEngine.durations.refreshPulse * 1000,
      )
    }
    if (onClick) onClick(e)
    else notify('已触发操作')
  }

  return (
    <button
      {...events}
      type="button"
      className={'ui' + (className ? ' ' + className : '')}
      data-press={pressFeedback === false ? 'off' : undefined}
      data-animate={animate === false ? 'false' : 'true'}
      data-icon-only={iconOnly ? 'true' : undefined}
      data-state={state || 'default'}
      style={style}
      disabled={state === 'disabled'}
      aria-label={iconOnly ? label || icon : undefined}
      onClick={handleClick}
    >
      <span className="press-face">
        {icon && (
          <span className="ui-icon">
            <Icon name={icon} angle={icon === 'refresh' ? angle : undefined} />
          </span>
        )}
        {!iconOnly && <span className="ui-label">{label}</span>}
      </span>
    </button>
  )
}

export function Toggle({ id, o, onChange }) {
  const [local, setLocal] = useState(!!o.value)
  const active = onChange ? o.value : local
  const toggle = () => (onChange || setLocal)(!active)

  if (id === 'Checkbox' && o.variant === 'chip') {
    return (
      <button
        type="button"
        className="toggle-chip"
        data-animate={o.animate}
        role="checkbox"
        aria-checked={active}
        style={size(o)}
        aria-pressed={active}
        data-checked={active ? 'true' : 'false'}
        onClick={toggle}
      >
        <span className="press-face">
          <span className="toggle-chip-label">{o.label}</span>
          <span className="chip-box" aria-hidden="true">
            <CheckGlyph size={9} checked={active} />
          </span>
        </span>
      </button>
    )
  }

  if (id === 'Switch') {
    return (
      <button
        type="button"
        className="tick switch"
        data-animate={o.animate}
        style={size(o)}
        role="switch"
        aria-checked={active}
        aria-pressed={active}
        onClick={toggle}
      >
        <span className="switch-track" aria-hidden="true">
          <span className="switch-thumb" />
        </span>
        <span className="tick-label">{o.label}</span>
      </button>
    )
  }

  return (
    <button
      type="button"
      className="tick checkbox"
      data-animate={o.animate}
      style={size(o)}
      role="checkbox"
      aria-checked={active}
      aria-pressed={active}
      onClick={toggle}
    >
      <span className="tick-box" aria-hidden="true">
        <CheckGlyph size={10} checked={active} />
      </span>
      <span className="tick-label">{o.label}</span>
    </button>
  )
}

function Field({ id, o }) {
  const { notify } = useSession()
  const [val, setVal] = useState(o.value || '')
  const inputRef = useRef(null)
  const clearPresence = usePresence(!!o.clearable && val.length > 0, 'control', { animate: o.animate })

  if (id === 'TextArea') {
    return (
      <textarea
        className="field field-area"
        data-animate={o.animate}
        aria-label={o.placeholder || id}
        placeholder={o.placeholder}
        style={size(o)}
        value={val}
        onChange={(e) => {
          const raw = o.multiline ? e.target.value : e.target.value.replace(/[\r\n]+/g, ' ')
          const text = Array.from(raw).slice(0, o.maxLetters || 240)
          const encoder = new TextEncoder()
          let bytes = 0
          let end = 0
          for (const char of text) {
            bytes += encoder.encode(char).length
            if (bytes > (o.maxBytes || 720)) break
            end++
          }
          setVal(text.slice(0, end).join(''))
        }}
        onKeyDown={(e) => {
          if (e.key === 'Escape' || (!o.multiline && e.key === 'Enter' && !e.nativeEvent.isComposing)) {
            e.preventDefault()
            e.currentTarget.blur()
          }
        }}
      />
    )
  }

  return (
    <div className="search-field" data-animate={o.animate} style={size(o)}>
      {o.icon && (
        <span className="search-icon" aria-hidden="true">
          {o.icon === 'search' ? <SearchGlyph size={11} /> : <Icon name={o.icon} side={11} />}
        </span>
      )}
      <input
        ref={inputRef}
        className="field search-input"
        type="text"
        style={{ paddingLeft: o.icon ? 25 : 7, paddingRight: o.clearable ? 23 : 7, fontSize: o.fontSize }}
        aria-label={o.placeholder || id}
        placeholder={o.placeholder}
        value={val}
        onChange={(e) => {
          const text = Array.from(e.target.value).slice(0, o.maxLetters || 128).join('')
          setVal(text)
          o.onChange?.(text)
        }}
        onKeyDown={(e) => {
          if (e.nativeEvent.isComposing || !['Escape', 'Enter'].includes(e.key)) return
          e.preventDefault()
          e.currentTarget.blur()
          if (e.key === 'Enter') notify('已提交')
        }}
      />
      {clearPresence.mounted && (
        <button
          type="button"
          className="search-clear"
          aria-label="清空输入"
          disabled={!val}
          style={clearPresence.style}
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => {
            setVal('')
            o.onChange?.('')
            inputRef.current?.focus()
          }}
        >
          <CloseGlyph size={9} />
        </button>
      )}
    </div>
  )
}

function SliderControl({ o }) {
  const min = o.min ?? 0
  const max = o.max ?? 100
  const step = o.step ?? 1
  const [value, setValue] = useState(o.value ?? min)
  const [dragging, setDragging] = useState(false)
  const pct = max > min ? Math.max(0, Math.min(100, ((value - min) / (max - min)) * 100)) : 0

  return (
    <div
      className="sui-slider"
      data-animate={o.animate}
      data-dragging={dragging ? 'true' : 'false'}
      style={size({ w: o.w || 220, h: o.h || 24 })}
    >
      <div className="sui-slider-rail">
        <div className="sui-slider-track">
          <div className="sui-slider-fill" style={{ width: pct + '%' }} />
        </div>
        <div
          className="sui-slider-thumb"
          style={{ left: `calc(${pct}% - ${(pct * 0.08).toFixed(2)}px)` }}
          aria-hidden="true"
        />
        <input
          className="sui-slider-input"
          type="range"
          aria-label="数值"
          min={min}
          max={max}
          step={step}
          value={value}
          onPointerDown={() => setDragging(true)}
          onPointerUp={() => setDragging(false)}
          onPointerCancel={() => setDragging(false)}
          onBlur={() => setDragging(false)}
          onChange={(e) => setValue(Number(e.target.value))}
        />
      </div>
      <output className="sui-slider-output">{value}</output>
    </div>
  )
}

function TabsControl({ o }) {
  const [index, setIndex] = useState(Math.max(0, (o.value ?? 1) - 1))
  const count = o.items.length
  const totalW = count * (o.width || 88) + 4

  function selectTab(e, next) {
    setIndex(next)
    e.currentTarget.querySelectorAll('[role="tab"]')[next]?.focus()
  }

  function onKeyDown(e) {
    if (e.key === 'ArrowRight') {
      e.preventDefault()
      selectTab(e, (index + 1) % count)
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault()
      selectTab(e, (index - 1 + count) % count)
    }
  }

  return (
    <div
      className="tabs"
      data-animate={o.animate}
      role="tablist"
      style={size({ w: totalW, h: o.h || 28 })}
      onKeyDown={onKeyDown}
    >
      <i
        aria-hidden="true"
        className="tabs-thumb"
        data-neutral={index === 0 ? 'true' : 'false'}
        style={{
          width: `calc((100% - 4px) / ${count})`,
          transform: `translateX(${100 * index}%)`,
        }}
      />
      {o.items.map((label, i) => (
        <button
          key={label}
          type="button"
          role="tab"
          tabIndex={i === index ? 0 : -1}
          aria-selected={i === index}
          aria-pressed={i === index}
          onClick={() => setIndex(i)}
        >
          <span className="press-face">{label}</span>
        </button>
      ))}
    </div>
  )
}

export function RoleFilterExample() {
  const [roles, setRoles] = useState([])
  return (
    <Dropdown o={{ w: 180, h: 28, placeholder: roles.length ? `已选 ${roles.length} 项` : '选择职责' }}>
      {['坦克', '治疗', '输出'].map((label) => (
        <Toggle key={label} id="Checkbox" o={{ label, w: 156, h: 28, value: roles.includes(label) }}
          onChange={(checked) => setRoles(checked ? [...roles, label] : roles.filter((role) => role !== label))}
        />
      ))}
    </Dropdown>
  )
}

export function Dropdown({ o, context, onChange, triggerId, children }) {
  const popupId = useId()
  const { notify } = useSession()
  const items = context
    ? [
        { label: '收藏', variant: 'normal' },
        { label: '移除', variant: 'danger' },
      ]
    : (o.items || []).map((label) => ({ label, variant: 'normal' }))

  const initial = context ? -1 : Math.max(0, (o.value ?? 1) - 1)
  const [selected, setSelected] = useState(initial)
  const index = onChange ? initial : selected
  const [above, setAbove] = useState(false)
  const [open, setOpen] = useState(false)
  const [focusIdx, setFocusIdx] = useState(-1)
  const trigger = useRef(null)
  const presence = usePresence(open, 'menu', { direction: above ? -1 : 1, animate: o.animate })

  const closeMenu = useCallback((refocus = false) => {
    setOpen(false)
    setFocusIdx(-1)
    if (refocus) trigger.current?.focus()
  }, [])

  function showMenu(start) {
    const rect = trigger.current.getBoundingClientRect()
    const below = window.innerHeight - rect.bottom
    setAbove(!context && below < (children ? 104 : items.length * 26 + 12) && rect.top > below)
    setFocusIdx(start)
    setOpen(true)
  }

  function choose(i) {
    if (context) notify(items[i].label)
    else if (onChange) onChange(i + 1)
    else setSelected(i)
    closeMenu(true)
  }

  function handleKeyDown(e) {
    if (e.key === 'Escape' && open) {
      e.preventDefault()
      closeMenu(true)
    } else if (children) {
      return
    } else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault()
      const delta = e.key === 'ArrowDown' ? 1 : -1
      if (!open) showMenu(index >= 0 ? index : delta > 0 ? 0 : items.length - 1)
      else setFocusIdx((i) => (i + delta + items.length) % items.length)
    } else if (open && (e.key === 'Home' || e.key === 'End')) {
      e.preventDefault()
      setFocusIdx(e.key === 'Home' ? 0 : items.length - 1)
    } else if ((e.key === 'Enter' || e.key === ' ') && open && focusIdx >= 0) {
      e.preventDefault()
      choose(focusIdx)
    }
  }

  return (
    <div
      className="menu-host"
      data-animate={o.animate}
      style={{ width: o.w || (context ? 176 : 180), maxWidth: '100%' }}
      onContextMenu={(e) => {
        if (!context) return
        e.preventDefault()
        trigger.current?.focus()
        setOpen(true)
      }}
      onKeyDown={handleKeyDown}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) closeMenu(false)
      }}
    >
      <button
        type="button"
        id={triggerId}
        className="drop"
        role={context || children ? undefined : 'combobox'}
        aria-controls={presence.mounted ? popupId : undefined}
        aria-activedescendant={
          !context && !children && presence.mounted && open && focusIdx >= 0
            ? popupId + '-' + focusIdx
            : undefined
        }
        style={size({ w: '100%', h: o.h || 28 })}
        ref={trigger}
        aria-haspopup={children ? undefined : context ? 'menu' : 'listbox'}
        aria-expanded={open}
        onClick={(e) => {
          e.currentTarget.focus()
          if (open) closeMenu()
          else showMenu(index)
        }}
      >
        <span className="drop-label">
          {context ? '队伍操作' : items[index]?.label || o.placeholder || ''}
        </span>
        <span className="drop-chevron" aria-hidden="true">
          <ChevronGlyph size={10} progress={presence.progress} />
        </span>
      </button>
      {presence.mounted && (
        <div
          inert={!open}
          id={popupId}
          className={'pop' + (context ? ' context-pop' : above ? ' pop-above' : '')}
          role={children ? 'group' : context ? 'menu' : 'listbox'}
          style={children ? { ...presence.style, padding: '7px 11px', display: 'grid' } : presence.style}
        >
          {children}
          {context && (
            <>
              <div className="pop-title">队伍操作</div>
              <div className="pop-divider" aria-hidden="true" />
            </>
          )}
          {items.map((item, i) => (
            <button
              key={item.label}
              type="button"
              id={popupId + '-' + i}
              tabIndex={-1}
              role={context ? 'menuitem' : 'option'}
              data-animate={o.colorMotion === false ? false : undefined}
              aria-selected={!context ? i === index : undefined}
              className={
                'pop-item' +
                (!context && i === index ? ' choice' : '') +
                (item.variant === 'danger' ? ' pop-danger' : '') +
                (i === focusIdx ? ' focused' : '')
              }
              onMouseDown={(e) => e.preventDefault()}
              onMouseEnter={() => setFocusIdx(i)}
              onClick={() => choose(i)}
            >
              <span>{item.label}</span>
              {!context && i === index && (
                <span className="pop-mark" aria-hidden="true">
                  <CheckGlyph size={9} checked />
                </span>
              )}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

function TooltipDemo() {
  const [tip, setTip] = useState(false)
  const presence = usePresence(tip, 'tooltip')

  useEffect(() => {
    if (!tip) return
    function onKey(e) {
      if (e.key === 'Escape') setTip(false)
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [tip])

  return (
    <div className="tip-host">
      <Action
        label="悬停查看"
        w={108}
        onFocus={() => setTip(true)}
        onMouseEnter={() => setTip(true)}
        onMouseLeave={() => setTip(false)}
        onBlur={() => setTip(false)}
        onClick={() => setTip(true)}
      />
      {presence.mounted && (
        <div className="tip-anchor" role="tooltip">
          <div className="tip" style={presence.style}>
            <b>自动刷新</b>
            <p>每 15 秒更新活动列表</p>
          </div>
        </div>
      )}
    </div>
  )
}

export function Dialog({ o, confirmation = false }) {
  const [open, setOpen] = useState(true)
  const { notify } = useSession()
  const presence = usePresence(open, 'dialog')
  useEffect(() => {
    if (!open || !o.closeOnEscape) return
    function onKey(e) {
      if (e.key === 'Escape') setOpen(false)
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [open, o.closeOnEscape])

  if (!presence.mounted) {
    return <Action label="打开对话框" w={108} variant="primary" onClick={() => setOpen(true)} />
  }

  return (
    <div className="modal-stage" inert={!open}>
      <div className="modal-shade" style={{ opacity: presence.style.opacity }}
        onClick={() => o.closeOnBackdrop && setOpen(false)} />
      <div className="modal" role="dialog" aria-label={confirmation ? '重置筛选' : '对话框'}
        style={{ ...surfaceStyle(o), padding: o.padding, ...presence.style }}>
        {o.corners && <CornerTicks />}
        {confirmation && <>
          <div className="modal-head"><b>重置筛选</b></div>
          <p className="modal-body">将所有筛选条件恢复为默认值？</p>
        </>}
        <div className="modal-actions">
          <Action w={80} label={confirmation ? '取消' : '关闭'} onClick={() => setOpen(false)} />
          {confirmation && <Action w={80} label="确定" variant="primary" onClick={() => {
            setOpen(false)
            notify('已重置筛选')
          }} />}
        </div>
      </div>
    </div>
  )
}

function Brand({ o }) {
  return (
    <>
      {o.logo && <Icon name="usersThree" side={18} />}
      <b className="window-title">{o.title}</b>
      {o.subtitle && <span className="layout-subtitle">{o.subtitle}</span>}
    </>
  )
}

function surfaceStyle(o) {
  return {
    ...size(o),
    background: `var(--${o.bg})`,
    boxShadow: `inset 0 0 0 ${o.borderSize}px var(--${o.border})`,
  }
}

function WindowDemo({ o }) {
  const [open, setOpen] = useState(true)
  const [pos, move] = useState([0, 0])
  const [dragging, setDragging] = useState(false)
  const origin = useRef(null)
  const presence = usePresence(open, 'panel')

  if (!presence.mounted) {
    return (
      <Action
        label="打开窗口"
        onClick={() => {
          move([0, 0])
          setOpen(true)
        }}
      />
    )
  }

  const clamp = (n) => Math.max(-35, Math.min(35, n))

  const body = (
    <div
      className="window-body"
      style={{ inset: o.padding }}
      data-movable={o.movable}
      onPointerDown={(e) => {
        if (!o.movable || e.button !== 0 || e.target.closest('button')) return
        e.currentTarget.setPointerCapture(e.pointerId)
        origin.current = [e.clientX - pos[0], e.clientY - pos[1]]
        setDragging(true)
      }}
      onPointerMove={(e) => {
        if (origin.current) {
          move([clamp(e.clientX - origin.current[0]), clamp(e.clientY - origin.current[1])])
        }
      }}
      onPointerUp={() => {
        origin.current = null
        setDragging(false)
      }}
      onLostPointerCapture={() => {
        origin.current = null
        setDragging(false)
      }}
    >
      <Action
        label="关闭"
        icon="xRegular"
        iconOnly
        w={26}
        h={26}
        variant="ghost"
        onClick={() => setOpen(false)}
      />
    </div>
  )
  return (
    <div className="window-drag" style={{ transform: `translate(${pos[0]}px, ${pos[1]}px)` }}>
      <div
        className="window"
        inert={!open}
        data-dragging={dragging ? 'true' : 'false'}
        style={{ ...surfaceStyle(o), ...presence.style }}
      >
        {o.corners && <CornerTicks />}
        {body}
      </div>
    </div>
  )
}

function Toast({ o }) {
  const [visible, setVisible] = useState(false)
  const [hovered, setHovered] = useState(false)
  const duration = o.duration || 2
  const presence = usePresence(visible, 'toast')
  const ratio = useMotionCountdown(visible, duration, hovered, () => setVisible(false))

  if (!presence.mounted) {
    return (
      <Action
        label="显示提示"
        onClick={() => {
          setHovered(false)
          setVisible(true)
        }}
      />
    )
  }

  return (
    <div
      className="toast"
      role="status"
      style={{ ...size(o), ...presence.style }}
      onPointerMove={(event) => {
        if (event.pointerType === 'mouse') setHovered(true)
      }}
      onMouseLeave={() => setHovered(false)}
      onClick={() => {
        setHovered(false)
        setVisible(false)
      }}
    >
      <span className="toast-text">已保存设置</span>
      <span
        className="toast-bar"
        aria-hidden="true"
        style={{ transform: `scaleX(${ratio.toFixed(4)})` }}
      />
    </div>
  )
}

export function RefreshExample() {
  const [busy, setBusy] = useState(true)
  const { angle } = useRefreshMotion(busy)
  return (
    <div className="sample" style={{ color: 'var(--accent)' }}>
      <Icon name="refresh" side={18} angle={angle} />
      <Action label={busy ? '停止刷新' : '开始刷新'} onClick={() => setBusy(!busy)} />
    </div>
  )
}

function SidebarDemo({ o }) {
  const [index, setIndex] = useState(Math.max(0, (o.value ?? 1) - 1))
  return (
    <nav
      className="sidebar-nav"
      data-animate={o.animate}
      aria-label="侧边导航"
      style={{ width: o.w || 152, maxWidth: '100%', '--sidebar-row': '30px' }}
    >
      <span
        className="sidebar-indicator"
        aria-hidden="true"
        style={{ transform: `translateY(${index * 100}%)` }}
      />
      {o.items.map((label, i) => (
        <button
          key={label}
          type="button"
          className={'sidebar-item' + (i === index ? ' choice' : '')}
          aria-current={i === index ? 'page' : undefined}
          onClick={() => {
            setIndex(i)
            o.onChange?.(i)
          }}
        >
          {label}
        </button>
      ))}
    </nav>
  )
}

function ListViewDemo({ o }) {
  const { notify } = useSession()
  const [index, setIndex] = useState((o.value ?? 0) - 1)
  return (
    <div className="list" data-animate={o.animate} role="listbox" style={size(o)}>
      {o.items.map((label, i) => (
        <button
          key={label}
          type="button"
          role="option"
          aria-selected={index === i}
          onClick={() => {
            setIndex(i)
            notify(label)
          }}
          className={'list-row' + (index === i ? ' choice' : '')}
        >
          {label}
        </button>
      ))}
    </div>
  )
}

export function DataTable({ o }) {
  const { notify } = useSession()
  const [{ col, dir }, setSort] = useState({ col: -1, dir: 1 })
  const [selected, setSelected] = useState(null)
  const rows =
    col < 0
      ? o.items
      : [...o.items].sort((a, b) => dir * (a[col] > b[col] ? 1 : a[col] === b[col] ? 0 : -1))
  return (
    <div className="list data-table" data-animate={o.animate} style={size(o)}>
      <table>
        <thead>
          <tr>
            {o.columns.map((name, i) => {
              const sorted = col === i
              const direction = sorted ? (dir > 0 ? 'asc' : 'desc') : null
              return (
                <th
                  key={name}
                  aria-sort={sorted ? (dir > 0 ? 'ascending' : 'descending') : undefined}
                >
                  <button
                    type="button"
                    className={'th-btn' + (sorted ? ' sorted' : '')}
                    onClick={() => setSort({ col: i, dir: i === col ? -dir : 1 })}
                  >
                    <span>{name}</span>
                    <SortGlyph direction={direction} />
                  </button>
                </th>
              )
            })}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr
              key={row[0]}
              className={selected === row[0] ? 'selected' : ''}
              onClick={() => {
                setSelected(row[0])
                notify(row[0])
              }}
            >
              {row.map((v, i) => (
                <td key={i} className={typeof v === 'number' ? 'num' : undefined}>
                  {v}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

export function Demo({ id, o }) {
  const { notify } = useSession()

  switch (id) {
    case 'Surface':
      return (
        <div
          className="layout-surface"
          style={surfaceStyle(o)}
        >
          {o.corners && <CornerTicks />}
          {o.padding != null && (
            <div className="surface-content" style={{ inset: o.padding }}>
              选择一个地下城查看队伍
            </div>
          )}
        </div>
      )
    case 'Header':
      return (
        <div className="window-bar layout-header standalone" style={size(o)}>
          <Brand o={o} />
        </div>
      )
    case 'Text':
      return (
        <div style={{
          ...size(o), display: 'flex', flexDirection: 'column', overflow: 'hidden',
          justifyContent: { TOP: 'flex-start', MIDDLE: 'center', BOTTOM: 'flex-end' }[o.valign],
          textAlign: o.align.toLowerCase(), fontSize: o.size, color: `var(--${o.color})`,
          lineHeight: `${o.size + (o.wrap ? o.spacing : 0)}px`,
        }}>
          <span style={{
            display: '-webkit-box', WebkitBoxOrient: 'vertical', WebkitLineClamp: o.wrap ? o.maxLines : 1,
            whiteSpace: o.wrap ? 'normal' : 'nowrap', overflowWrap: 'anywhere',
            textOverflow: 'ellipsis', overflow: 'hidden',
          }}>{o.text}</span>
        </div>
      )
    case 'Icon':
      return (
        <span style={{ display: 'flex', color: `var(--${o.color})` }}>
          <Icon name={o.kind} side={o.size} />
        </span>
      )
    case 'Button':
      return <Action {...o} />
    case 'Checkbox':
    case 'Switch':
      return <Toggle id={id} o={o} />
    case 'Input':
    case 'TextArea':
      return <Field id={id} o={o} />
    case 'Slider':
      return <SliderControl o={o} />
    case 'Tabs':
      return <TabsControl o={o} />
    case 'Dropdown':
    case 'ContextMenu':
      return <Dropdown context={id === 'ContextMenu'} o={o} />
    case 'Tooltip':
      return <TooltipDemo />
    case 'Dialog':
      return <Dialog o={o} />
    case 'Toast':
      return <Toast o={o} />
    case 'Window':
      return <WindowDemo o={o} />
    case 'Bar':
      return (
        <div
          className="strip-bar"
          style={{
            ...size(o),
            background: `var(--${o.bg})`,
            paddingInline: o.padding,
            gap: theme.layout.gap,
            gridTemplateColumns: `minmax(0, ${o.leftWidth}px) minmax(40px, 1fr) ${o.rightWidth}px`,
          }}
        >
          <Field id="Input" o={{ icon: 'search', clearable: true, maxLetters: 64, w: '100%', h: 28, placeholder: '搜索活动…' }} />
          <span>共 8 项</span>
          <Action label="刷新" w="100%" h={28} />
        </div>
      )
    case 'Sidebar':
      return <SidebarDemo o={o} />
    case 'ListView':
      return <ListViewDemo o={o} />
    case 'Table':
      return <DataTable o={o} />
    case 'ClassText':
      return (
        <span
          className="wow-text"
          style={{
            ...size(o),
            color: CLASS_COLORS[o.class] || CLASS_COLORS.MAGE,
          }}
        >
          {o.text}
        </span>
      )
    case 'QualityText':
      return (
        <span
          className="wow-text"
          style={{
            ...size(o),
            color: QUALITY_COLORS[o.quality] || QUALITY_COLORS[4],
          }}
        >
          {o.text}
        </span>
      )
    case 'RoleCounts':
      return (
        <div
          className="role-counts"
          style={{
            ...size(o),
            '--role-slot': theme.size.roleSlot + 'px',
            '--role-gap': theme.size.roleGap + 'px',
          }}
        >
          {[
            ['TANK', 1],
            ['HEALER', 2],
            ['DAMAGER', 7],
          ].map(([role, count]) => (
            <span className="role-slot" key={role}>
              <span className="role-num">{count}</span>
              <span className="role-emblem" style={{ color: ROLE_COLORS[role] }}>
                <RoleGlyph role={role} size={theme.size.roleIcon} />
              </span>
            </span>
          ))}
        </div>
      )
    case 'RoleIcon': {
      const role = o.role || 'HEALER'
      const side = o.size || 24
      return (
        <button
          type="button"
          className="wow-emblem"
          data-animate={o.animate}
          style={{
            width: side,
            height: side,
            '--emblem-tint': ROLE_COLORS[role] || 'var(--accent)',
          }}
          title={role}
          aria-label={role}
          onClick={() => notify(role)}
        >
          <span className="press-face">
            <RoleGlyph role={role} size={Math.round(side * 0.72)} />
          </span>
        </button>
      )
    }
    case 'ClassIcon': {
      const cls = o.class || 'MAGE'
      const side = o.size || 28
      return (
        <button
          type="button"
          className="wow-emblem"
          data-animate={o.animate}
          style={{ width: side, height: side, '--emblem-tint': CLASS_COLORS[cls] || '#69ccf0' }}
          title={cls}
          aria-label={cls}
          onClick={() => notify(cls)}
        >
          <span className="press-face">
            <ClassGlyph size={Math.round(side * 0.68)} />
          </span>
        </button>
      )
    }
    case 'ItemIcon': {
      const name = '炉石 · ' + (o.item || 6948)
      const side = o.size || 32
      return (
        <button
          type="button"
          className="wow-emblem wow-item"
          data-animate={o.animate}
          style={{ width: side, height: side, '--emblem-tint': 'var(--accentBright)' }}
          title={name}
          aria-label={name}
          onClick={() => notify(name)}
        >
          <span className="press-face">
            <ItemGlyph size={Math.round(side * 0.66)} />
          </span>
        </button>
      )
    }
    case 'Money': {
      const copper = Math.max(0, Number(o.value) || 0)
      const g = Math.floor(copper / 10000)
      const s = Math.floor(copper / 100) % 100
      const c = copper % 100
      return (
        <div className="money" style={size(o)}>
          <span className="coin coin-gold">
            <span>{g}</span>
            <small>{o.gold || '金'}</small>
          </span>
          <span className="coin coin-silver">
            <span>{s}</span>
            <small>{o.silver || '银'}</small>
          </span>
          <span className="coin coin-copper">
            <span>{c}</span>
            <small>{o.copper || '铜'}</small>
          </span>
        </div>
      )
    }
    case 'MinimapButton':
      return (
        <button
          type="button"
          className="minimap-btn"
          data-animate={o.animate}
          aria-label="小地图按钮"
          title="SoaringUI"
          onClick={() => notify('已触发小地图入口')}
        >
          <span className="press-face">
            <Icon name="usersThree" side={24} />
          </span>
        </button>
      )
    default:
      throw Error('Missing component: ' + id)
  }
}
