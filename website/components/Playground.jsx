'use client'
import { Fragment, useEffect, useId, useRef, useState } from 'react'
import { iconNames, customDropdownExample, popoverExample } from '../lib/catalog'
import {
  BUTTON_STATES,
  BUTTON_VARIANTS,
  COMPONENT_DOCS,
  buildCodeLines,
  inspectParam,
  measureComponent,
} from '../lib/docs'
import theme from '../../src/tokens/theme.json'
import { Demo, Icon, RoleFilterExample, RefreshExample } from './Widgets'
import { GameSurface, useSession } from './Shell'

const X_TICKS = Array.from({ length: 20 }, (_, i) => i * 50)
const Y_TICKS = Array.from({ length: 10 }, (_, i) => i * 40)
const SEARCH_ACTIVITIES = ['黑石深渊', '通灵学院', '斯坦索姆', '厄运之槌']

const PREVIEW_NOTES = {
  RoleCounts: '职责图标为网页示意，游戏内使用客户端图集',
  RoleIcon: '网页示意图标，游戏内使用职责图集',
  ClassIcon: '网页示意图标，游戏内使用职业图集',
  ItemIcon: '物品图标与提示为示意，游戏内读取物品数据',
  ClassText: '职业色为预览值，游戏内读取客户端配色',
  QualityText: '品质色为预览值，游戏内读取客户端配色',
  MinimapButton: '图鉴使用默认图标，插件可替换为自己的标志',
  ContextMenu: '网页用按钮触发，游戏内按光标和屏幕边界定位',
}

async function copyTextWithFallback(text, fallbackEl) {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text)
      return 'copied'
    }
  } catch {
    // Fall through to execCommand fallback
  }
  try {
    const area = document.createElement('textarea')
    area.value = text
    area.setAttribute('readonly', '')
    area.style.cssText = 'position:fixed;top:0;left:-9999px;opacity:0'
    document.body.appendChild(area)
    area.select()
    const ok = document.execCommand('copy')
    area.remove()
    if (ok) return 'copied'
  } catch {
    // Fall through to manual selection
  }
  if (fallbackEl) {
    try {
      const range = document.createRange()
      range.selectNodeContents(fallbackEl)
      const selection = window.getSelection()
      selection.removeAllRanges()
      selection.addRange(range)
    } catch {
      // Ignore selection error
    }
  }
  return 'selected'
}

export function Code({ title, source }) {
  const { notify } = useSession()
  const ref = useRef(null)
  const [status, setStatus] = useState('idle')
  const timer = useRef(null)

  useEffect(() => () => clearTimeout(timer.current), [])

  async function handleCopy() {
    const result = await copyTextWithFallback(source, ref.current)
    setStatus(result)
    clearTimeout(timer.current)
    timer.current = setTimeout(() => setStatus('idle'), 2000)
    notify(result === 'copied' ? '已复制代码' : '已选中代码，请手动复制')
  }

  return (
    <div className="doc-codeblock">
      <div className="doc-codeblock-head">
        <span>{title}</span>
        <button type="button" className="doc-copy" onClick={handleCopy}>
          {status === 'copied' ? '已复制 ✓' : status === 'selected' ? '已选中，手动复制' : '复制代码'}
        </button>
      </div>
      <pre ref={ref}>{source}</pre>
    </div>
  )
}

// Numeric input that lets users type freely without mid-keystroke clamping,
// updating live whenever the value is in range and clamping cleanly on blur.
function NumField({ id, value, min, max, className, onFocus, onChange }) {
  const [focused, setFocused] = useState(false)
  const [draft, setDraft] = useState(String(value ?? ''))
  const clamp = (v) => Math.min(max, Math.max(min, Math.round(v)))

  function commit() {
    setFocused(false)
    if (draft.trim() === '') return
    const num = Number(draft)
    if (Number.isFinite(num)) onChange(clamp(num))
  }

  return (
    <input
      id={id}
      type="number"
      min={min}
      max={max}
      value={focused ? draft : (value ?? '')}
      className={className}
      onFocus={() => {
        setDraft(String(value ?? ''))
        setFocused(true)
        onFocus?.()
      }}
      onChange={(e) => {
        const raw = e.target.value
        setDraft(raw)
        if (raw === '' || raw === '-') return
        const num = Number(raw)
        if (Number.isFinite(num) && num >= min && num <= max) {
          onChange(Math.round(num))
        }
      }}
      onBlur={commit}
      onKeyDown={(e) => {
        if (e.key === 'Enter') {
          commit()
          e.currentTarget.blur()
        }
      }}
    />
  )
}

// Accessible document-styled combobox (never emits a native <select>).
function DocSelect({
  id,
  label,
  value,
  options,
  labels,
  changed,
  tracked,
  onFocus,
  onChange,
}) {
  const listId = useId()
  const [open, setOpen] = useState(false)
  const [focusIdx, setFocusIdx] = useState(-1)
  const triggerRef = useRef(null)
  const strValue = String(value ?? '')
  const selectedIndex = Math.max(
    0,
    options.findIndex((opt) => String(opt) === strValue),
  )

  function close(refocus = false) {
    setOpen(false)
    setFocusIdx(-1)
    if (refocus) triggerRef.current?.focus()
  }

  function pick(idx) {
    onChange(options[idx])
    close(true)
  }

  function onKeyDown(e) {
    if (e.key === 'Escape' && open) {
      e.preventDefault()
      close(true)
    } else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault()
      const delta = e.key === 'ArrowDown' ? 1 : -1
      if (!open) {
        setOpen(true)
        setFocusIdx(selectedIndex)
      } else {
        setFocusIdx((i) => (i + delta + options.length) % options.length)
      }
    } else if (open && (e.key === 'Home' || e.key === 'End')) {
      e.preventDefault()
      setFocusIdx(e.key === 'Home' ? 0 : options.length - 1)
    } else if ((e.key === 'Enter' || e.key === ' ') && open && focusIdx >= 0) {
      e.preventDefault()
      pick(focusIdx)
    }
  }

  const displayText = labels?.[strValue] ?? (strValue || '无')

  return (
    <div
      className="doc-select"
      onKeyDown={onKeyDown}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) close(false)
      }}
    >
      <button
        ref={triggerRef}
        id={id}
        type="button"
        role="combobox"
        aria-label={label}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? listId : undefined}
        aria-activedescendant={open && focusIdx >= 0 ? listId + '-' + focusIdx : undefined}
        className={
          'doc-select-trigger' + (changed ? ' changed' : '') + (tracked ? ' track' : '')
        }
        onFocus={onFocus}
        onClick={() => {
          onFocus?.()
          if (open) close(false)
          else {
            setFocusIdx(selectedIndex)
            setOpen(true)
          }
        }}
      >
        <span className="doc-select-val">{displayText}</span>
        <span className="doc-select-caret" aria-hidden="true">
          {open ? '▴' : '▾'}
        </span>
      </button>
      {open && (
        <div id={listId} role="listbox" className="doc-select-menu">
          {options.map((opt, idx) => {
            const key = String(opt)
            const text = labels?.[key] ?? (key || '无')
            return (
              <button
                key={key}
                id={listId + '-' + idx}
                type="button"
                role="option"
                tabIndex={-1}
                aria-selected={idx === selectedIndex}
                className={'doc-select-opt' + (idx === focusIdx ? ' focused' : '')}
                onMouseDown={(e) => e.preventDefault()}
                onMouseEnter={() => setFocusIdx(idx)}
                onClick={() => pick(idx)}
              >
                <span>{text}</span>
                {idx === selectedIndex && <span aria-hidden="true">✓</span>}
              </button>
            )
          })}
        </div>
      )}
    </div>
  )
}

// Static visual swatch using exact theme.json button palette (valid inside <button>).
function ButtonSwatch({ variant = 'primary', state = 'default', label, icon, iconOnly, w, h }) {
  const map = theme.buttons[variant] || theme.buttons.secondary
  const palette = map[state] || map.default
  const style = {
    '--base': 'var(--' + palette.bg + ')',
    '--edge': 'var(--' + palette.border + ')',
    '--ink': 'var(--' + palette.text + ')',
    '--iconInk': 'var(--' + (palette.icon || palette.text) + ')',
    width: w,
    height: h,
    pointerEvents: 'none',
  }
  return (
    <span className="ui" data-icon-only={iconOnly ? 'true' : undefined} style={style}>
      {icon && (
        <span className="ui-icon">
          <Icon name={icon} />
        </span>
      )}
      {!iconOnly && <span className="ui-label">{label}</span>}
    </span>
  )
}

// Render Lua line with syntax highlighting and clickable parameter key button.
const LUA_TOKEN_RE =
  /"(?:\\.|[^"\\])*"|--.*|\b(?:local|function|end|if|then|for|in|ipairs|pairs|do|not|and|or|true|false|nil)\b|\bUI\.[A-Za-z_]\w*\b|\b\d+(?:\.\d+)?\b/g

function renderLuaTokens(text, field, onSelectField) {
  const nodes = []
  let cursor = 0
  let keyBound = false
  let match
  LUA_TOKEN_RE.lastIndex = 0

  function pushPlain(chunk, keyPrefix) {
    if (!chunk) return
    if (field && !keyBound) {
      const idx = chunk.indexOf(field)
      if (idx !== -1) {
        keyBound = true
        if (idx > 0) nodes.push(chunk.slice(0, idx))
        nodes.push(
          <button
            key={keyPrefix + '-field'}
            type="button"
            className="doc-ln-key"
            data-field={field}
            onClick={(e) => {
              e.stopPropagation()
              onSelectField(field)
            }}
          >
            {field}
          </button>,
        )
        if (idx + field.length < chunk.length) nodes.push(chunk.slice(idx + field.length))
        return
      }
    }
    nodes.push(chunk)
  }

  while ((match = LUA_TOKEN_RE.exec(text)) !== null) {
    pushPlain(text.slice(cursor, match.index), 'p' + cursor)
    const token = match[0]
    let cls = 'tok-kw'
    if (token[0] === '"') cls = 'tok-str'
    else if (token.startsWith('--')) cls = 'tok-com'
    else if (/^\d/.test(token)) cls = 'tok-num'
    nodes.push(
      <span key={'t' + match.index} className={cls}>
        {token}
      </span>,
    )
    cursor = match.index + token.length
  }
  pushPlain(text.slice(cursor), 'tail')
  return nodes
}

function ReadingEngraving({ doc, selectedItem, measured }) {
  if (selectedItem.key.length > 9 && !selectedItem.dimension) return null
  if (selectedItem.dimension === 'w') {
    return (
      <div className="doc-engrave" aria-hidden="true">
        <svg viewBox="0 0 140 90" width="114" height="74" fill="none">
          <path d="M17 25H121V63H17Z" fill="#3b4035" stroke="#928568" />
          <path d="M42 41h55M51 47h37" stroke="#b6a174" />
          <path d="M17 4v16M121 4v16M17 12H48M90 12H121" stroke="#dcaf71" />
          <text x="69" y="17" textAnchor="middle" fontSize="15" fill="#f4d3a4">
            {measured.w}
          </text>
        </svg>
      </div>
    )
  }
  if (selectedItem.dimension === 'h') {
    return (
      <div className="doc-engrave" aria-hidden="true">
        <svg viewBox="0 0 140 90" width="114" height="74" fill="none">
          <path d="M17 25H100V63H17Z" fill="#3b4035" stroke="#928568" />
          <path d="M36 41h46M43 47h32" stroke="#b6a174" />
          <path d="M104 25H134M104 63H134M124 25V37M124 51V63" stroke="#dcaf71" />
          <text x="124" y="49" textAnchor="middle" fontSize="14" fill="#f4d3a4">
            {measured.h}
          </text>
        </svg>
      </div>
    )
  }
  if (selectedItem.dimension === 'size') {
    return (
      <div className="doc-engrave" aria-hidden="true">
        <svg viewBox="0 0 140 90" width="114" height="74" fill="none">
          <rect x="44" y="24" width="42" height="42" fill="#3b4035" stroke="#928568" />
          <path d="M44 8v12M86 8v12M44 14H55M75 14H86" stroke="#dcaf71" />
          <text x="65" y="18" textAnchor="middle" fontSize="13" fill="#f4d3a4">
            {measured.w}
          </text>
        </svg>
      </div>
    )
  }
  return (
    <div className="doc-engrave" aria-hidden="true">
      <img src={`/art/plate-${doc.art || 'button'}.svg`} alt="" width={114} height={74} />
    </div>
  )
}

export default function Playground({ entry }) {
  const [id, title, desc, defaults, event] = entry
  const doc = COMPONENT_DOCS[id]
  const prefix = useId()

  const { notify } = useSession()

  const [o, setO] = useState(defaults)
  const [revision, setRevision] = useState(0)
  const [showRuler, setShowRuler] = useState(true)
  const [showGrid, setShowGrid] = useState(true)
  const [codeMode, setCodeMode] = useState('full')
  const [selectedKey, setSelectedKey] = useState(doc.defaultKey)
  const [apiTab, setApiTab] = useState('参数')
  const [copyStatus, setCopyStatus] = useState('idle')
  const [searchDemoQuery, setSearchDemoQuery] = useState('')

  const codeRef = useRef(null)
  const readingRef = useRef(null)
  const copyTimer = useRef(null)

  useEffect(() => () => clearTimeout(copyTimer.current), [])

  const measured = measureComponent(id, o)
  const { raw: luaRaw, lines: luaLines } = buildCodeLines([id, title, desc, o, event], codeMode)
  const lineByField = {}
  for (const line of luaLines) {
    if (line.field && !lineByField[line.field]) lineByField[line.field] = line.no
  }

  const selectedItem =
    doc.items.find((item) => item.key === selectedKey) || doc.items[0]
  const selectedInspection = inspectParam(id, selectedItem, o, event)
  const selectedLineNo = lineByField[selectedItem.key] || 0

  const availableTabs = ['参数', '回调', '方法'].filter((kind) =>
    doc.items.some((item) => item.kind === kind),
  )
  const activeTab = availableTabs.includes(apiTab) ? apiTab : availableTabs[0]
  const tabItems = doc.items.filter((item) => item.kind === activeTab)

  const changedKeys = doc.items
    .filter((item) => item.kind === '参数' && inspectParam(id, item, o, event).differsFromDefault)
    .map((item) => item.key)

  function selectItem(key, shouldScroll = false) {
    const target = doc.items.find((item) => item.key === key)
    if (!target) return
    setSelectedKey(target.key)
    setApiTab(target.kind)
    if (shouldScroll && readingRef.current) {
      const rect = readingRef.current.getBoundingClientRect()
      if (rect.top < 64 || rect.top > window.innerHeight - 80) {
        readingRef.current.scrollIntoView({ block: 'center', behavior: 'smooth' })
      }
    }
  }

  function updateField(key, rawValue) {
    if (id === 'Input') setSearchDemoQuery('')
    setO((prev) => {
      const next = { ...prev }
      const item = doc.items.find((it) => it.key === key)
      if (
        (key === 'icon' && !rawValue) ||
        (key === 'state' && rawValue === 'default') ||
        (key === 'animate' && rawValue === true) ||
        (item?.omitWhenDefault && rawValue === item.defaultValue)
      ) {
        delete next[key]
      } else {
        next[key] = rawValue
      }
      if (id === 'Text' && key === 'style') {
        next.size = theme.type[rawValue].size
        next.color = theme.type[rawValue].color
      }
      if (id === 'Button') {
        if (key === 'iconOnly' && rawValue) {
          next.icon ||= 'refresh'
          if (prev.w === defaults.w) next.w = prev.h
        }
        if (key === 'icon' && !rawValue) next.iconOnly = false
        if (prev.iconOnly && !next.iconOnly && prev.w === prev.h) next.w = defaults.w
      }
      return next
    })
  }

  function revertField(item) {
    if (!Object.hasOwn(item, 'defaultValue')) return
    updateField(item.key, item.defaultValue)
  }

  function resetAll() {
    setO(defaults)
    setSelectedKey(doc.defaultKey)
    setApiTab('参数')
    setSearchDemoQuery('')
    setRevision((r) => r + 1)
  }

  async function handleCopyLua() {
    const result = await copyTextWithFallback(luaRaw, codeRef.current)
    setCopyStatus(result)
    clearTimeout(copyTimer.current)
    copyTimer.current = setTimeout(() => setCopyStatus('idle'), 2200)
    notify(result === 'copied' ? '已复制 Lua 代码' : '已选中代码，请按 ⌘C 或 Ctrl+C 复制')
  }

  const isAtInitial = JSON.stringify(defaults) === JSON.stringify(o)

  const editors = doc.editors || []
  const demoOpts = id === 'Input' ? { ...o, onChange: setSearchDemoQuery } : o
  const demoKey = revision + ':' + JSON.stringify(o)

  const filteredActivities = SEARCH_ACTIVITIES.filter((name) =>
    name.includes(searchDemoQuery.trim()),
  )

  const widthTracked =
    selectedItem.dimension === 'w' || selectedItem.dimension === 'size'
  const heightTracked =
    selectedItem.dimension === 'h' || selectedItem.dimension === 'size'

  const sliderMin =
    selectedItem.key === 'value' && id === 'Slider'
      ? (o.min ?? 0)
      : selectedItem.min
  const sliderMax =
    selectedItem.key === 'value' && id === 'Slider'
      ? (o.max ?? 100)
      : selectedItem.max
  const hasRangeSlider =
    typeof sliderMin === 'number' &&
    typeof sliderMax === 'number' &&
    typeof o[selectedItem.key] === 'number'

  const readingCurrentVal =
    selectedItem.key === 'state'
      ? o.state || 'default'
      : selectedItem.key === 'icon'
        ? o.icon || ''
        : selectedItem.key === 'animate'
          ? o.animate ?? true
          : selectedItem.key === 'pressFeedback'
            ? o.pressFeedback ?? true
            : selectedItem.key === 'interactive'
              ? o.interactive ?? true
              : selectedItem.key === 'pulseOnClick'
                ? o.pulseOnClick ?? (o.icon === 'refresh')
                : o[selectedItem.key]

  const readingDescription =
    selectedItem.choiceNotes?.[String(readingCurrentVal)] || selectedItem.desc

  return (
    <>
      <section className="doc-preview" aria-label="组件预览与调参">
        <div className="doc-tools">
          <div className="doc-tool-actions">
            <button
              type="button"
              className="doc-tool-btn"
              aria-pressed={showRuler}
              onClick={() => setShowRuler((v) => !v)}
            >
              {showRuler ? '标尺 ✓' : '标尺'}
            </button>
            <button
              type="button"
              className="doc-tool-btn"
              aria-pressed={showGrid}
              onClick={() => setShowGrid((v) => !v)}
            >
              {showGrid ? '网格 ✓' : '网格'}
            </button>
          </div>
          <button type="button" className="doc-tool-btn" onClick={resetAll}>
            重置 ↺
          </button>
        </div>

        <div
          className={
            'doc-well' + (!showRuler ? ' nolines' : '') + (showGrid ? '' : ' nogrid')
          }
        >
          <div className="doc-rx" aria-hidden="true">
            {X_TICKS.map((n) => (
              <span key={n} style={{ left: n + 2, top: 3 }}>
                {n}
              </span>
            ))}
          </div>
          <div className="doc-ry" aria-hidden="true">
            {Y_TICKS.map((n) => (
              <span key={n} style={{ top: n + 2, right: 6 }}>
                {n}
              </span>
            ))}
          </div>
          <span className="doc-cross" aria-hidden="true">
            +
          </span>

          <GameSurface className="doc-screen stage">
            <div className="doc-measure">
              <span className={'doc-width' + (widthTracked ? ' track' : '')}>
                {measured.w} ui
              </span>
              <span className={'doc-height' + (heightTracked ? ' track' : '')}>
                {measured.h} ui
              </span>
              <div className="sample">
                <Demo key={demoKey} id={id} o={demoOpts} />
              </div>
            </div>
          </GameSurface>
        </div>

        {editors.length > 0 && (
          <div className="doc-fields">
            {editors.map((ed) => {
              const inputId = prefix + '-' + ed.key
              const docItem = doc.items.find((item) => item.key === ed.key)
              const status = docItem
                ? inspectParam(id, docItem, o, event)
                : { differsFromDefault: false }
              const tracked = selectedKey === ed.key

              if (ed.type === 'select') {
                const curVal =
                  ed.key === 'state'
                    ? o.state || 'default'
                    : o[ed.key] ?? ed.options[0]
                return (
                  <div key={ed.key} className="doc-field-cell">
                    <label htmlFor={inputId} className="doc-field-label">
                      {ed.label}
                    </label>
                    <DocSelect
                      id={inputId}
                      label={ed.label}
                      value={curVal}
                      options={ed.options}
                      labels={docItem?.choiceLabels}
                      changed={status.differsFromDefault}
                      tracked={tracked}
                      onFocus={() => selectItem(ed.key)}
                      onChange={(val) =>
                        updateField(ed.key, ed.numeric ? Number(val) : val)
                      }
                    />
                  </div>
                )
              }

              if (ed.type === 'boolean') {
                const checked = Boolean(o[ed.key])
                return (
                  <div key={ed.key} className="doc-field-cell">
                    <span className="doc-field-label">{ed.label}</span>
                    <button
                      type="button"
                      className="doc-bool-toggle"
                      aria-pressed={checked}
                      onFocus={() => docItem && selectItem(ed.key)}
                      onClick={() => {
                        if (docItem) selectItem(ed.key)
                        updateField(ed.key, !checked)
                      }}
                    >
                      <span className="doc-bool-dot" aria-hidden="true" />
                      <span>{checked ? '开启' : '关闭'}</span>
                    </button>
                  </div>
                )
              }

              if (ed.type === 'number') {
                const min = ed.key === 'value' && id === 'Slider' ? (o.min ?? 0) : ed.min
                const max = ed.key === 'value' && id === 'Slider' ? (o.max ?? 100) : ed.max
                return (
                  <label key={ed.key} className="doc-field-cell">
                    <span className="doc-field-label">{ed.label}</span>
                    <NumField
                      id={inputId}
                      min={min}
                      max={max}
                      value={o[ed.key]}
                      className={
                        'doc-field-input' +
                        (status.differsFromDefault ? ' changed' : '') +
                        (tracked ? ' track' : '')
                      }
                      onFocus={() => selectItem(ed.key)}
                      onChange={(num) => updateField(ed.key, num)}
                    />
                  </label>
                )
              }

              return (
                <label key={ed.key} className="doc-field-cell">
                  <span className="doc-field-label">{ed.label}</span>
                  <input
                    id={inputId}
                    type="text"
                    maxLength={ed.maxLength || 32}
                    value={o[ed.key] ?? ''}
                    className={
                      'doc-field-input' +
                      (status.differsFromDefault ? ' changed' : '') +
                      (tracked ? ' track' : '')
                    }
                    onFocus={() => selectItem(ed.key)}
                    onChange={(e) => updateField(ed.key, e.target.value)}
                  />
                </label>
              )
            })}
          </div>
        )}
      </section>

      <div className="doc-foot">
        <code>/sui {id}</code>
        <span>
          {isAtInitial
            ? PREVIEW_NOTES[id] || measured.note || '在游戏中对照初始示例（标尺为游戏 UI 单位，非物理像素）'
            : '参数已调整，游戏命令仍使用初始示例；标尺为游戏 UI 单位'}
        </span>
        <small className="doc-foot-diff">
          {changedKeys.length
            ? '偏离 Lua 默认值：' + changedKeys.join(' · ')
            : '当前参数与 Lua 默认值一致'}
        </small>
      </div>

      {id === 'Icon' && (
        <>
          <h2>刷新状态</h2>
          <GameSurface><RefreshExample /></GameSurface>
          <Code title="Icon · refresh" source={`local _, ns = ...
local UI = ns.SoaringUI
local icon = UI.createIcon(UIParent, "refresh", {x=16, y=16, size=18, color="accent"})
icon:SetBusy(true)
-- 请求完成后调用 icon:SetBusy(false)`} />
          <h2>图标库</h2>
          <div className="doc-icon-grid">
            {iconNames.map((name) => (
              <button key={name} type="button" className="doc-pill-btn" aria-pressed={o.kind === name}
                onClick={() => {
                  updateField('kind', name)
                  selectItem('kind')
                }}>
                <Icon name={name} side={20} />
                {name}
              </button>
            ))}
          </div>
        </>
      )}

      {doc.showVariants && (
        <>
          <h2>样式与状态</h2>
          <GameSurface className="doc-samples">
            <div className="doc-sample-col">
              <div className="doc-sample-group">
                {BUTTON_VARIANTS.map((variant, idx) => (
                  <button
                    key={variant}
                    type="button"
                    aria-label={'预览 ' + variant + ' 样式'}
                    onClick={() => {
                      updateField('variant', variant)
                      updateField('state', 'default')
                      selectItem('variant')
                    }}
                  >
                    <ButtonSwatch
                      variant={variant}
                      state="default"
                      icon={o.icon}
                      iconOnly={o.iconOnly}
                      label={['主要', '次要', '取消', '移除'][idx]}
                      w={o.iconOnly ? 28 : 66}
                      h={25}
                    />
                  </button>
                ))}
              </div>
              <div className="doc-sample-labels">
                {BUTTON_VARIANTS.map((variant) => (
                  <small key={variant}>{variant}</small>
                ))}
              </div>
            </div>

            <div className="doc-sample-col">
              <div className="doc-sample-group">
                {BUTTON_STATES.map((st, idx) => (
                  <button
                    key={st}
                    type="button"
                    aria-label={'预览 ' + st + ' 状态'}
                    onClick={() => {
                      if (id === 'Button') updateField('variant', 'primary')
                      updateField('state', st)
                      selectItem('state')
                    }}
                  >
                    <ButtonSwatch
                      variant={id === 'Button' ? 'primary' : o.variant || 'secondary'}
                      state={st}
                      icon={o.icon}
                      iconOnly={o.iconOnly}
                      label={['默认', '悬停', '忙碌', '禁用'][idx]}
                      w={o.iconOnly ? 28 : 66}
                      h={25}
                    />
                  </button>
                ))}
              </div>
              <div className="doc-sample-labels">
                {BUTTON_STATES.map((st) => (
                  <small key={st}>{st}</small>
                ))}
              </div>
            </div>
          </GameSurface>
        </>
      )}

      {doc.liveFilterDemo && (
        <div className="doc-live-strip" aria-live="polite">
          <strong>列表筛选联动</strong>
          <div className="doc-live-hits">
            {filteredActivities.length ? (
              filteredActivities.map((item) => <span key={item}>{item}</span>)
            ) : (
              <span className="empty">没有匹配「{searchDemoQuery}」的活动</span>
            )}
          </div>
        </div>
      )}

      {doc.note && <div className="doc-tip">{doc.note}</div>}

      <section className="doc-bench" aria-label="Lua 用法与 API 参考">
        <div className="doc-bench-top">
          <h2>Lua 用法</h2>
          <i aria-hidden="true" />
          <code>{doc.apiName}</code>
        </div>

        <div className="doc-pair">
          <div className="doc-editor">
            <div className="doc-strip">
              <button
                type="button"
                aria-pressed={codeMode === 'full'}
                onClick={() => setCodeMode('full')}
              >
                完整示例
              </button>
              <button
                type="button"
                aria-pressed={codeMode === 'call'}
                onClick={() => setCodeMode('call')}
              >
                核心调用
              </button>
              <button type="button" className="doc-copy" onClick={handleCopyLua}>
                <svg
                  width="14"
                  height="14"
                  viewBox="0 0 16 16"
                  fill="none"
                  stroke="currentColor"
                  aria-hidden="true"
                >
                  <path d="M5 5h9v10H5zM2 11H1V1h9v2" />
                </svg>
                {copyStatus === 'copied'
                  ? '已复制 ✓'
                  : copyStatus === 'selected'
                    ? '已选中，手动复制'
                    : '复制代码'}
              </button>
            </div>

            <pre className="doc-lua-pre" data-lua-source="true">
              <code ref={codeRef}>
                {luaLines.map((line) => {
                  const lit = Boolean(line.field) && line.field === selectedItem.key
                  const mod = Boolean(line.field) && changedKeys.includes(line.field)
                  return (
                    <span
                      key={line.no}
                      data-no={String(line.no).padStart(2, '0')}
                      className={
                        'doc-ln' +
                        (line.field ? ' has-field' : '') +
                        (lit ? ' lit' : '') +
                        (mod ? ' mod' : '')
                      }
                      onClick={line.field ? () => selectItem(line.field) : undefined}
                    >
                      {renderLuaTokens(line.text, line.field, (k) => selectItem(k))}
                      {'\n'}
                    </span>
                  )
                })}
              </code>
            </pre>
          </div>

          <div ref={readingRef} className="doc-reading" aria-live="polite">
            <ReadingEngraving doc={doc} selectedItem={selectedItem} measured={measured} />
            <div className="doc-eyebrow">
              <span>
                {selectedLineNo
                  ? 'L' + String(selectedLineNo).padStart(2, '0')
                  : selectedItem.kind === '方法'
                    ? '实例方法'
                    : selectedItem.kind}
              </span>
              {'　'}
              {selectedItem.label}
            </div>
            <div
              className={
                'doc-key' + (selectedItem.key.length > 9 ? ' long' : '')
              }
            >
              {selectedItem.key}
            </div>
            <small className="doc-type">{selectedItem.type}</small>

            {selectedItem.kind !== '方法' && (
              <div className="doc-numbers">
                <span>
                  默认
                  <b>{selectedItem.defaultText}</b>
                </span>
                <span>
                  当前
                  <b>{selectedInspection.currentText}</b>
                </span>
              </div>
            )}

            {id === 'Button' &&
              (selectedItem.key === 'variant' || selectedItem.key === 'state') && (
                <GameSurface className="doc-choice">
                  {(selectedItem.key === 'variant' ? BUTTON_VARIANTS : BUTTON_STATES).map(
                    (choice) => {
                      const active = String(readingCurrentVal) === choice
                      const caption = selectedItem.choiceCaptions?.[choice] || choice
                      return (
                        <button
                          key={choice}
                          type="button"
                          className="doc-choice-btn"
                          aria-pressed={active}
                          onClick={() => updateField(selectedItem.key, choice)}
                        >
                          <ButtonSwatch
                            variant={
                              selectedItem.key === 'variant'
                                ? choice
                                : id === 'Button'
                                  ? 'primary'
                                  : o.variant || 'secondary'
                            }
                            state={selectedItem.key === 'state' ? choice : 'default'}
                            icon={o.icon}
                            iconOnly={o.iconOnly}
                            label={caption}
                            w={o.iconOnly ? 28 : 76}
                            h={25}
                          />
                          <span>{choice}</span>
                        </button>
                      )
                    },
                  )}
                </GameSurface>
              )}

            {selectedItem.choices &&
              !(
                id === 'Button' &&
                (selectedItem.key === 'variant' || selectedItem.key === 'state')
              ) && (
                <div className="doc-pill-choices">
                  {selectedItem.choices.map((choice) => {
                    const str = String(choice)
                    const active = String(readingCurrentVal ?? '') === str
                    const label = selectedItem.choiceLabels?.[str] ?? (str || '无')
                    return (
                      <button
                        key={str}
                        type="button"
                        className="doc-pill-btn"
                        aria-pressed={active}
                        onClick={() => updateField(selectedItem.key, choice)}
                      >
                        {label}
                      </button>
                    )
                  })}
                </div>
              )}

            {selectedItem.boolToggle && (
              <div className="doc-pill-choices">
                {[true, false].map((flag) => (
                  <button
                    key={String(flag)}
                    type="button"
                    className="doc-pill-btn"
                    aria-pressed={Boolean(readingCurrentVal) === flag}
                    onClick={() => updateField(selectedItem.key, flag)}
                  >
                    {String(flag)}
                  </button>
                ))}
              </div>
            )}

            {selectedItem.toggleKey && (
              <div className="doc-pill-choices">
                {[true, false].map((flag) => (
                  <button
                    key={String(flag)}
                    type="button"
                    className="doc-pill-btn"
                    aria-pressed={Boolean(o[selectedItem.toggleKey]) === flag}
                    onClick={() => updateField(selectedItem.toggleKey, flag)}
                  >
                    {flag ? '启用区域' : '隐藏区域'}
                  </button>
                ))}
              </div>
            )}

            {hasRangeSlider && (
              <>
                {selectedItem.dimension && (
                  <GameSurface className="doc-sketch">
                    {id === 'Button' ? (
                      <ButtonSwatch
                        variant={o.variant || 'primary'}
                        state={o.state || 'default'}
                        icon={o.icon}
                        iconOnly={o.iconOnly}
                        label={o.label || '按钮'}
                        w={Math.min(measured.w, 190)}
                        h={Math.min(measured.h, 64)}
                      />
                    ) : (
                      <div
                        style={{
                          width: Math.min(180, Math.max(24, Math.round(measured.w * 0.48))),
                          height: Math.min(54, Math.max(12, Math.round(measured.h * 0.48))),
                          border: '1px solid #c8a86b',
                          background: '#24211c',
                        }}
                      />
                    )}
                    <small>
                      {measured.w} × {measured.h} ui
                    </small>
                  </GameSurface>
                )}
                <input
                  type="range"
                  className="doc-range"
                  aria-label={'调整' + selectedItem.label}
                  min={sliderMin}
                  max={sliderMax}
                  step={selectedItem.key === 'value' && id === 'Slider' ? o.step || 1 : 1}
                  value={o[selectedItem.key]}
                  onChange={(e) => updateField(selectedItem.key, Number(e.target.value))}
                />
              </>
            )}

            {selectedItem.kind === '方法' ? (
              <>
                <code className="doc-usage-code">{selectedItem.usage}</code>
                <p>{selectedItem.desc}</p>
              </>
            ) : (
              <p>{readingDescription}</p>
            )}

            {selectedInspection.canRevert && (
              <button
                type="button"
                className="doc-revert"
                onClick={() => revertField(selectedItem)}
              >
                ↶　恢复 Lua 默认值
              </button>
            )}
          </div>
        </div>

        <div className="doc-apirow">
          <h2>API 参考</h2>
          <div className="doc-strip" role="tablist" aria-label="API 分类">
            {availableTabs.map((tab) => (
              <button
                key={tab}
                type="button"
                role="tab"
                aria-selected={activeTab === tab}
                aria-pressed={activeTab === tab}
                onClick={() => {
                  setApiTab(tab)
                  const first = doc.items.find((item) => item.kind === tab)
                  if (first) setSelectedKey(first.key)
                }}
              >
                {tab === '方法' ? '实例方法' : tab}
              </button>
            ))}
          </div>
          <small>
            {activeTab === '方法' ? '点选方法查看调用示例' : '默认值 → 当前值'}
          </small>
        </div>

        <div className="doc-catalog">
          {tabItems.map((item) => {
            const info = inspectParam(id, item, o, event)
            const ln = lineByField[item.key] || 0
            const active = item.key === selectedItem.key
            return (
              <button
                key={item.key}
                type="button"
                className="doc-catalog-row"
                aria-pressed={active}
                onClick={() => selectItem(item.key, true)}
              >
                <code>{item.key}</code>
                <small>{item.type}</small>
                <span>{item.label}</span>
                <span className="doc-idxval">
                  {item.kind === '方法' ? (
                    item.usage
                  ) : (
                    <Fragment>
                      {item.defaultText}
                      {info.differsFromDefault && (
                        <>
                          {'　→　'}
                          <em>{info.currentText}</em>
                        </>
                      )}
                    </Fragment>
                  )}
                </span>
                <small className="doc-idx-ln">
                  {ln ? 'L' + String(ln).padStart(2, '0') : '—'}
                </small>
              </button>
            )
          })}
        </div>
      </section>
      {id === 'Dialog' && <p><a href="/showcase#confirmation">查看确认框组合示例与防重复提交写法</a></p>}
      {['Dropdown', 'ContextMenu'].includes(id) && (
        <>
          <h2>底层 API · Popover</h2>
          <p>UI.createPopover(parent, opts) 创建独立浮层。传 w、h 指定大小，用 anchor 贴在控件下方，或用 x、y 相对父级左上角定位。atCursor=true 会在打开时按光标位置及父级边界翻转，光标不可用时使用 fallbackX、fallbackY。</p>
          <p>用 Open()、Close() 或 SetOpen(open, instant) 切换，IsOpen() 查询目标状态。默认点击外部或非战斗时按 Esc 关闭，可分别设 closeOnOutside=false、closeOnEscape=false。使用 SelectTrigger 时传 trigger 同步箭头和按钮状态。</p>
          <Code title="Button + Popover" source={popoverExample} />
        </>
      )}
      {id === 'Dropdown' && (
        <>
          <h2>自定义弹层 · 多选职责</h2>
          <p>勾选多个职责后，收起再展开仍会保留选择。点击外部或按 Esc 收起。</p>
          <GameSurface style={{ minHeight: 144 }}>
            <RoleFilterExample />
          </GameSurface>
          <Code title="Dropdown + Checkbox" source={customDropdownExample} />
          <h2>底层 API · SelectTrigger</h2>
          <p>
            插件自行管理浮层时可调用 <code>UI.createSelectTrigger(parent, opts)</code>。
            onClick 请求展开或收起，onClear 提供清除入口。用 SetValue 更新文字，用 SetOpen
            同步按钮状态，用 SetOpenProgress(0) 或 SetOpenProgress(1) 更新箭头。
          </p>
          <Code title="独立触发器" source={`local _, ns = ...
local UI = ns.SoaringUI
local trigger
trigger = UI.createSelectTrigger(UIParent, {
    x=16, y=16, w=180, h=28, placeholder="选择职责",
    onClick=function()
        -- 在此打开插件自己的浮层
    end,
    onClear=function() trigger:SetValue(nil) end,
})
trigger:SetValue("治疗")`} />
        </>
      )}
    </>
  )
}
