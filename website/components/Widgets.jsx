'use client'
import { useId, useState, useRef, useEffect, useCallback } from 'react'
import {
  dockStyles,
  metrics,
  layoutOptions,
  isLayout,
  preferences,
  activities,
  teams,
  columns,
} from '../lib/layout'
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

export function Icon({ name, side = 12, spin = false, angle }) {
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
  const over = state === 'disabled' ? base : map.hover || base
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
    if (icon === 'refresh' && animate !== false && state !== 'disabled') {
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
      data-animate={animate === false ? 'false' : 'true'}
      data-icon-only={iconOnly ? 'true' : undefined}
      data-state={state || 'default'}
      style={style}
      disabled={state === 'disabled'}
      aria-label={iconOnly ? label || icon : undefined}
      onClick={handleClick}
    >
      {icon && (
        <span className="ui-icon">
          <Icon name={icon} angle={icon === 'refresh' ? angle : undefined} />
        </span>
      )}
      {!iconOnly && <span className="ui-label">{label}</span>}
    </button>
  )
}

function Toggle({ id, o }) {
  const [active, set] = useState(!!o.value)

  if (id === 'ToggleChip') {
    return (
      <button
        type="button"
        className="toggle-chip"
        style={size(o)}
        aria-pressed={active}
        data-checked={active ? 'true' : 'false'}
        onClick={() => set((v) => !v)}
      >
        <span className="toggle-chip-label">{o.label}</span>
        <span className="chip-box" aria-hidden="true">
          <CheckGlyph size={9} checked={active} />
        </span>
      </button>
    )
  }

  if (id === 'Switch') {
    return (
      <button
        type="button"
        className="tick switch"
        style={size(o)}
        role="switch"
        aria-checked={active}
        aria-pressed={active}
        onClick={() => set((v) => !v)}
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
      style={size(o)}
      role="checkbox"
      aria-checked={active}
      aria-pressed={active}
      onClick={() => set((v) => !v)}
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
  const search = id === 'SearchBox'
  const clearPresence = usePresence(search && val.length > 0, 'control')

  if (id === 'TextArea') {
    return (
      <textarea
        className="field field-area"
        aria-label={o.placeholder || id}
        placeholder={o.placeholder}
        style={size(o)}
        value={val}
        onChange={(e) => {
          const text = Array.from(e.target.value).slice(0, o.maxLetters || 240)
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
          if (e.key === 'Escape') e.currentTarget.blur()
        }}
      />
    )
  }

  if (search) {
    return (
      <div className="search-field" style={size(o)}>
        <span className="search-icon" aria-hidden="true">
          <SearchGlyph size={11} />
        </span>
        <input
          ref={inputRef}
          className="field search-input"
          type="search"
          aria-label={o.placeholder || id}
          placeholder={o.placeholder}
          maxLength={o.maxLetters || 64}
          value={val}
          onChange={(e) => {
            setVal(e.target.value)
            o.onChange?.(e.target.value)
          }}
          onKeyDown={(e) => {
            if (e.key === 'Escape' || e.key === 'Enter') {
              e.preventDefault()
              e.currentTarget.blur()
            }
          }}
        />
        {clearPresence.mounted && (
          <button
            type="button"
            className="search-clear"
            aria-label="清除搜索"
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

  return (
    <input
      className="field"
      aria-label={o.placeholder || id}
      placeholder={o.placeholder}
      style={size(o)}
      maxLength={o.maxLetters || 128}
      value={val}
      onChange={(e) => setVal(e.target.value)}
      onKeyDown={(e) => {
        if (e.key === 'Escape') e.currentTarget.blur()
        if (e.key === 'Enter') {
          notify('已提交')
          e.currentTarget.blur()
        }
      }}
    />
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
          {label}
        </button>
      ))}
    </div>
  )
}

export function Dropdown({ o, context, onChange, triggerId }) {
  const popupId = useId()
  const { notify } = useSession()
  const items = context
    ? [
        { label: '收藏', variant: 'normal' },
        { label: '移除', variant: 'danger' },
      ]
    : o.items.map((label) => ({ label, variant: 'normal' }))

  const initial = context ? -1 : Math.max(0, (o.value ?? 1) - 1)
  const [selected, setSelected] = useState(initial)
  const index = onChange ? initial : selected
  const [above, setAbove] = useState(false)
  const [open, setOpen] = useState(false)
  const [focusIdx, setFocusIdx] = useState(-1)
  const trigger = useRef(null)
  const presence = usePresence(open, 'menu', { direction: above ? -1 : 1 })

  const closeMenu = useCallback((refocus = false) => {
    setOpen(false)
    setFocusIdx(-1)
    if (refocus) trigger.current?.focus()
  }, [])

  function showMenu(start) {
    const rect = trigger.current.getBoundingClientRect()
    const below = window.innerHeight - rect.bottom
    setAbove(!context && below < items.length * 26 + 12 && rect.top > below)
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
        role={context ? undefined : 'combobox'}
        aria-controls={presence.mounted ? popupId : undefined}
        aria-activedescendant={
          !context && presence.mounted && open && focusIdx >= 0
            ? popupId + '-' + focusIdx
            : undefined
        }
        style={size({ w: '100%', h: o.h || 28 })}
        ref={trigger}
        aria-haspopup={context ? 'menu' : 'listbox'}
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
          role={context ? 'menu' : 'listbox'}
          style={presence.style}
        >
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

function Dialog({ o }) {
  const [open, setOpen] = useState(true)
  const { notify } = useSession()
  const presence = usePresence(open, 'dialog')

  useEffect(() => {
    if (!open) return
    function onKey(e) {
      if (e.key === 'Escape') setOpen(false)
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [open])

  if (!presence.mounted) {
    return <Action label="打开对话框" w={108} variant="primary" onClick={() => setOpen(true)} />
  }

  return (
    <div className="modal" inert={!open} role="dialog" aria-label={o.title} style={presence.style}>
      <CornerTicks />
      <div className="modal-head">
        <b>{o.title}</b>
      </div>
      <p className="modal-body">{o.message}</p>
      <div className="modal-actions">
        <Action w={80} label="取消" onClick={() => setOpen(false)} />
        <Action
          w={80}
          label="确定"
          variant="primary"
          onClick={() => {
            setOpen(false)
            notify('已重置筛选')
          }}
        />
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

export function DockLayout({ config, slots, children }) {
  return Object.entries(dockStyles(config)).map(([name, style]) => (
    <div className="layout-dock" key={name} data-region={name} style={style}>
      {name === 'content' ? children : slots[name]}
    </div>
  ))
}

function AppBody({ id, o, header }) {
  const config = layoutOptions(id, o)
  const [page, select] = useState(0)
  const [query, filter] = useState('')
  const settings = id === 'SettingsWindow'
  const data = id === 'DataWindow'
  const records = settings
    ? preferences[page]
    : data
      ? teams.filter(([, count]) => !page || (page === 1 ? count === 5 : count < 5))
      : activities[page]
  const rows = records.filter((row) => (data ? row[0] : row).includes(query))
  const box = { w: '100%', h: '100%', items: rows }
  const toolbar = config.toolbar && (
    <div className="strip-bar toolbar-bar" style={{ height: metrics.toolbar }}>
      <Field id="SearchBox" o={{ w: 160, h: 26, placeholder: '搜索…', onChange: filter }} />
    </div>
  )
  const slots = {
    header,
    toolbar,
    sidebar: config.sidebar && (
      <SidebarDemo o={{ ...config.sidebar, w: '100%', onChange: select }} />
    ),
    footer: config.footer && (
      <Demo
        id="Footer"
        o={{ w: '100%', h: '100%', ...config.footer, leftText: '共 ' + rows.length + ' 项' }}
      />
    ),
  }
  return (
    <DockLayout config={config} slots={slots}>
      <div className="app-content" style={{ padding: metrics.padding }}>
        {settings ? (
          <div className="settings-panel" style={{ height: 80 }}>
            {preferences.map((names, i) =>
              names.map((label, n) => (
                <div key={label} hidden={i !== page || !rows.includes(label)}>
                  <Toggle id="Switch" o={{ label, value: n === 0, w: '100%', h: 28 }} />
                </div>
              )),
            )}
          </div>
        ) : data ? (
          <DataTable o={{ ...box, columns }} />
        ) : (
          <ListViewDemo key={page + ':' + query} o={box} />
        )}
      </div>
    </DockLayout>
  )
}

function WindowDemo({ o, id }) {
  const app = isLayout(id)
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

  const header = (!app || o.header) && (
    <div
      style={app ? { height: metrics.header } : undefined}
      className={app ? 'window-bar layout-header' : 'window-bar'}
      onPointerDown={(e) => {
        if (e.target.closest('button')) return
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
      <Brand o={app ? layoutOptions(id, o).header : o} />
      <button
        type="button"
        className="window-close"
        aria-label="关闭"
        onClick={() => setOpen(false)}
      >
        <CloseGlyph size={10} />
      </button>
    </div>
  )
  return (
    <div className="window-drag" style={{ transform: `translate(${pos[0]}px, ${pos[1]}px)` }}>
      <div
        className="window"
        inert={!open}
        data-dragging={dragging ? 'true' : 'false'}
        style={{ ...size(o), ...presence.style }}
      >
        <CornerTicks />
        {app ? (
          <AppBody id={id} o={o} header={header} />
        ) : (
          <>
            {header}
            <div className="window-body" />
          </>
        )}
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

function LoadingDemo({ o }) {
  const [busy, setBusy] = useState(true)
  const { angle, reduced } = useRefreshMotion(busy)
  const color = o.color ? `var(--${o.color})` : 'var(--accent)'

  return (
    <button
      type="button"
      className="loading-demo"
      data-busy={busy ? 'true' : 'false'}
      data-reduced={reduced ? 'true' : 'false'}
      style={{ color }}
      aria-label={busy ? '刷新中，点击停止' : '已停止，点击继续刷新'}
      title={busy ? '点击平滑停转' : '点击继续旋转'}
      onClick={() => setBusy((v) => !v)}
    >
      <Icon name="refresh" side={o.size || 18} angle={angle} />
    </button>
  )
}

function SidebarDemo({ o }) {
  const [index, setIndex] = useState(Math.max(0, (o.value ?? 1) - 1))
  return (
    <nav
      className="sidebar-nav"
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
    <div className="list" role="listbox" style={size(o)}>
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
    <div className="list data-table" style={size(o)}>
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

  if (isLayout(id)) return <WindowDemo id={id} o={o} />
  switch (id) {
    case 'Header':
      return (
        <div className="window-bar layout-header standalone" style={size(o)}>
          <Brand o={o} />
        </div>
      )
    case 'Panel':
      return (
        <div className="layout-panel" style={{ ...size(o), padding: o.padding }}>
          选择一个地下城查看队伍
        </div>
      )
    case 'Section':
      return (
        <div
          className="layout-panel layout-section"
          style={{ ...size(o), padding: metrics.padding }}
        >
          <div style={{ lineHeight: metrics.sectionTitle + 'px' }}>{o.title}</div>
          <small>{o.description}</small>
          <Toggle id="Switch" o={{ w: 180, h: 28, label: '启用自动刷新', value: true }} />
        </div>
      )
    case 'Divider':
      return <div className="layout-divider" style={size(o)} />
    case 'Button':
    case 'IconButton':
      return <Action {...o} />
    case 'Checkbox':
    case 'Switch':
    case 'ToggleChip':
      return <Toggle id={id} o={o} />
    case 'Input':
    case 'SearchBox':
    case 'TextArea':
      return <Field id={id} o={o} />
    case 'Slider':
      return <SliderControl o={o} />
    case 'Tabs':
      return <TabsControl o={o} />
    case 'Dropdown':
    case 'ContextMenu':
      return <Dropdown context={id === 'ContextMenu'} o={o} />
    case 'StatusBadge':
      return (
        <div className="status-badge" style={size(o)}>
          <span className="status-divider" aria-hidden="true" />
          <span className="status-dot" aria-hidden="true" />
          <span className="status-text">已同步</span>
        </div>
      )
    case 'Tooltip':
      return <TooltipDemo />
    case 'Dialog':
      return <Dialog o={o} />
    case 'Toast':
      return <Toast o={o} />
    case 'EmptyState':
      return (
        <div className="empty-state" style={size(o)}>
          <span className="empty-rule" aria-hidden="true" />
          <div className="empty-title">暂无活动</div>
          <small className="empty-sub">试试其他筛选条件</small>
        </div>
      )
    case 'Loading':
      return <LoadingDemo o={o} />
    case 'Window':
      return <WindowDemo o={o} />
    case 'Toolbar':
      return (
        <div className="strip-bar toolbar-bar" style={size(o)}>
          <Field id="SearchBox" o={{ w: 190, h: 28, placeholder: '搜索活动…' }} />
          <Action label="刷新" w={80} h={28} />
        </div>
      )
    case 'Footer':
      return (
        <div className="strip-bar footer-bar" style={size(o)}>
          <span>{o.leftText}</span>
          <span>{o.rightText}</span>
        </div>
      )
    case 'Sidebar':
      return <SidebarDemo o={o} />
    case 'ListView':
      return <ListViewDemo o={o} />
    case 'Table':
      return <DataTable o={o} />
    case 'SettingsPanel':
      return (
        <div className="settings-panel" style={{ width: o.w || 260, maxWidth: '100%' }}>
          {o.items.map((label, i) => (
            <Toggle
              key={label}
              id="Switch"
              o={{ label, value: o.values[i], w: '100%', h: theme.size.controlMd }}
            />
          ))}
        </div>
      )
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
          style={{
            width: side,
            height: side,
            '--emblem-tint': ROLE_COLORS[role] || 'var(--accent)',
          }}
          title={role}
          aria-label={role}
          onClick={() => notify(role)}
        >
          <RoleGlyph role={role} size={Math.round(side * 0.72)} />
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
          style={{ width: side, height: side, '--emblem-tint': CLASS_COLORS[cls] || '#69ccf0' }}
          title={cls}
          aria-label={cls}
          onClick={() => notify(cls)}
        >
          <ClassGlyph size={Math.round(side * 0.68)} />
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
          style={{ width: side, height: side, '--emblem-tint': 'var(--accentBright)' }}
          title={name}
          aria-label={name}
          onClick={() => notify(name)}
        >
          <ItemGlyph size={Math.round(side * 0.66)} />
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
          aria-label="小地图按钮"
          title="SoaringUI"
          onClick={() => notify('已触发小地图入口')}
        >
          <Icon name="usersThree" side={24} />
        </button>
      )
    default:
      throw Error('Missing component: ' + id)
  }
}
