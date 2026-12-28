'use client'
import { useId, useEffect, useRef, useState } from 'react'
import { isLayout, layoutOptions } from '../lib/layout'
import { example, iconMap, lua } from '../lib/catalog'
import { Action, Demo, Dropdown } from './Widgets'
import { useSession } from './Shell'

export function Code({ title, source }) {
  const { notify } = useSession()
  const ref = useRef(null)
  const [copied, setCopied] = useState(false)
  const timer = useRef(null)

  useEffect(() => () => clearTimeout(timer.current), [])

  async function copy() {
    try {
      await navigator.clipboard.writeText(source)
      setCopied(true)
      clearTimeout(timer.current)
      timer.current = setTimeout(() => setCopied(false), 1400)
      notify('已复制 Lua 代码')
    } catch {
      const range = document.createRange()
      range.selectNodeContents(ref.current)
      const selection = window.getSelection()
      selection.removeAllRanges()
      selection.addRange(range)
      notify('已选中代码，请按 ⌘C 或 Ctrl+C 复制')
    }
  }
  return (
    <>
      <div className="between">
        <h2>{title}</h2>
        <button type="button" className={'small' + (copied ? ' copied' : '')} onClick={copy}>
          {copied ? '已复制 ✓' : '复制代码'}
        </button>
      </div>
      <pre ref={ref}>{source}</pre>
    </>
  )
}

const fields = {
  label: '文字',
  text: '文字',
  placeholder: '占位文字',
  variant: '样式',
  title: '标题',
  message: '说明',
  w: '宽度',
  h: '高度',
  value: '初始值',
  width: '单项宽度',
  size: '尺寸',
}
const events = {
  onChange: '值变更',
  onClick: '点击',
  onSubmit: '回车提交',
  onSelect: '选中一行',
  onConfirm: '确认操作',
}
const isAction = (id) => id === 'Button' || id === 'IconButton'

function Editors({ id, o, set, reset }) {
  const prefix = useId()
  const available = isLayout(id)
    ? [
        ['header', '标题栏'],
        ['toolbar', '工具栏'],
        ['sidebar', '侧边导航'],
        ['footer', '状态栏'],
        ...(o.sidebar ? [['right', '导航靠右']] : []),
        ...(o.sidebar && o.toolbar ? [['fullToolbar', '通栏工具栏']] : []),
      ]
    : Object.entries(fields).filter(([k]) => k in o)
  if (isAction(id)) available.push(['icon', '图标'], ['state', '状态'], ['animate', '悬停动效'])
  if (
    !available.length ||
    [
      'Panel',
      'Section',
      'Header',
      'Divider',
      'Toolbar',
      'Footer',
      'ListView',
      'Table',
      'Window',
      'EmptyState',
      'StatusBadge',
      'Money',
      'RoleCounts',
      'ClassText',
      'QualityText',
      'Toast',
      'SettingsPanel',
      'Sidebar',
      'Loading',
      'ItemIcon',
      'ClassIcon',
      'RoleIcon',
    ].includes(id)
  )
    return null
  const options = {
    variant: ['primary', 'secondary', 'ghost', 'danger'],
    state: ['default', 'disabled'],
    icon: [...(id === 'Button' ? [''] : []), ...Object.keys(iconMap)],
  }
  function update(k, v) {
    const next = { ...o, [k]: v }
    if ((k === 'icon' && !v) || (k === 'state' && v === 'default') || (k === 'animate' && v))
      delete next[k]
    set(next)
  }
  return (
    <div className="controls">
      {available.map(([k, label]) => {
        let control
        let isCheck = false
        if (options[k]) {
          const values = options[k]
          const triggerId = prefix + '-' + k
          return (
            <div key={k} className="editor-dropdown">
              <label htmlFor={triggerId}>{label}</label>
              <Dropdown
                triggerId={triggerId}
                o={{
                  w: '100%',
                  h: 30,
                  items: values.map((v) => v || '无'),
                  value: values.indexOf(o[k] ?? values[0]) + 1,
                }}
                onChange={(value) => update(k, values[value - 1])}
              />
            </div>
          )
        } else if (typeof o[k] === 'boolean' || k === 'animate') {
          isCheck = true
          const checked = o[k] ?? true
          control = (
            <span className="editor-switch" data-checked={checked ? 'true' : 'false'}>
              <input
                type="checkbox"
                checked={checked}
                onChange={(e) => update(k, e.target.checked)}
              />
              <span className="editor-switch-track" aria-hidden="true">
                <span className="editor-switch-thumb" />
              </span>
              <span className="editor-switch-state">{checked ? '开启' : '关闭'}</span>
            </span>
          )
        } else if (typeof o[k] === 'number') {
          const min =
            k === 'value'
              ? (o.min ?? 1)
              : k === 'h'
                ? 20
                : k === 'width'
                  ? 48
                  : id === 'IconButton'
                    ? 20
                    : 80
          const max =
            k === 'value' ? o.items?.length || o.max : k === 'h' ? 120 : k === 'width' ? 140 : 400
          const clamp = (v) => Math.min(max, Math.max(min, Math.round(v)))
          control = (
            <input
              type="number"
              defaultValue={o[k]}
              min={min}
              max={max}
              onChange={(e) => {
                if (e.target.value !== '') update(k, clamp(e.target.valueAsNumber))
              }}
              onBlur={(e) => {
                e.target.value = o[k]
              }}
            />
          )
        } else control = <input value={o[k]} onChange={(e) => update(k, e.target.value)} />
        return (
          <label key={k} className={isCheck ? 'control-check' : undefined}>
            <span>{label}</span>
            {control}
          </label>
        )
      })}
      <button type="button" className="small control-reset" onClick={reset}>
        重置
      </button>
    </div>
  )
}

// Clarify the parts a browser cannot obtain from the game client.
const previewNotes = {
  RoleCounts: '职责图标为网页示意，游戏内使用客户端图集',
  RoleIcon: '网页示意图标，游戏内使用职责图集',
  ClassIcon: '网页示意图标，游戏内使用职业图集',
  ItemIcon: '物品图标与提示为示意，游戏内读取物品数据',
  ClassText: '职业色为预览值，游戏内读取客户端配色',
  QualityText: '品质色为预览值，游戏内读取客户端配色',
  MinimapButton: '图鉴使用默认图标，插件可替换为自己的标志',
  ContextMenu: '网页用按钮触发，游戏内按光标和屏幕边界定位',
}
const modes = ['网页预览', '游戏截图', '并排对照', '叠加对照']
const ranges = [
  ['透明度 %', 0, 100],
  ['缩放 %', 10, 200],
  ['水平 px', -150, 150],
  ['垂直 px', -100, 100],
]
const initial = [50, 100, 0, 0]
function Stage({ id, title, o, defaults, children, revision }) {
  const { images, setImage, notify } = useSession()
  const src = images[id]
  const input = useRef(null)
  const [mode, setMode] = useState(0)
  const [values, adjust] = useState(initial)
  const [dimensions, measure] = useState('')
  const overlay = mode === 3 && src
  function changeImage(file) {
    setImage(id, file)
    adjust(initial)
    measure('')
    setMode(file ? (mode === 3 ? 3 : 2) : 0)
    input.current.value = ''
  }
  return (
    <section className="shell">
      <div className="bar">
        <div className="row mode-tabs">
          {modes.map((name, i) => (
            <button
              key={name}
              type="button"
              aria-pressed={i === mode}
              className={i === mode ? 'picked' : ''}
              onClick={() => setMode(i)}
            >
              {name}
            </button>
          ))}
        </div>
        <button type="button" className="bar-import" onClick={() => input.current.click()}>
          导入截图 ↗
        </button>
        <input
          type="file"
          hidden
          ref={input}
          aria-label="游戏截图"
          accept="image/png,image/jpeg,image/webp"
          onChange={(e) => {
            if (e.target.files[0]) changeImage(e.target.files[0])
          }}
        />
      </div>
      <div className={'stage' + (mode === 2 ? ' split' : overlay ? ' overlay' : '')}>
        {mode !== 1 && (
          <div className="sample">
            <Demo key={revision + JSON.stringify(o)} id={id} o={o} />
          </div>
        )}
        {mode !== 0 &&
          (src ? (
            <img
              alt={title + ' · 用户导入的游戏截图'}
              src={src}
              onLoad={(e) =>
                measure(e.target.naturalWidth + ' × ' + e.target.naturalHeight + ' px')
              }
              onError={() => {
                notify('图片无法读取，请换用 PNG、JPEG 或 WebP')
                changeImage(null)
              }}
              style={
                overlay
                  ? {
                      opacity: values[0] / 100,
                      '--ratio': values[1] / 100,
                      '--dx': values[2] + 'px',
                      '--dy': values[3] + 'px',
                    }
                  : undefined
              }
            />
          ) : (
            <button type="button" className="small" onClick={() => input.current.click()}>
              ＋ 选择游戏截图，仅保留在本页
            </button>
          ))}
      </div>
      {src && mode !== 0 && (
        <div className="controls calibration">
          <span className="muted">{dimensions}</span>
          {overlay &&
            ranges.map(([name, min, max], i) => (
              <label key={name}>
                <span>
                  {name} <b>{values[i]}</b>
                </span>
                <input
                  type="range"
                  aria-label={name}
                  min={min}
                  max={max}
                  value={values[i]}
                  onChange={(e) =>
                    adjust(values.map((v, j) => (i === j ? e.target.valueAsNumber : v)))
                  }
                />
              </label>
            ))}
          <button type="button" className="small control-reset" onClick={() => changeImage(null)}>
            移除截图
          </button>
        </div>
      )}
      {children}
      <div className="bar">
        <code>/sui {id}</code>
        <span className="muted">
          {JSON.stringify(defaults) === JSON.stringify(o)
            ? previewNotes[id] || '游戏内打开默认示例'
            : '参数已调整，游戏命令仍使用默认值'}
        </span>
      </div>
    </section>
  )
}
function Combinations({ id, defaults }) {
  return (
    <>
      <h2>常用组合</h2>
      <div className="grid">
        {[
          [
            '样式 · Variants',
            'variant',
            ['primary', 'secondary', 'ghost', 'danger'],
            ['主要', '次要', '取消', '移除'],
          ],
          ['状态 · States', 'state', ['default', 'hover', 'disabled'], ['默认', '悬停', '禁用']],
        ].map(([title, prop, values, labels]) => (
          <div key={prop} className="box">
            <h3>{title}</h3>
            <div className="sample">
              {values.map((v, i) => (
                <Action
                  key={v}
                  {...defaults}
                  w={id === 'Button' ? 64 : 28}
                  label={labels[i]}
                  {...{ [prop]: v }}
                />
              ))}
            </div>
          </div>
        ))}
      </div>
    </>
  )
}
export default function Playground({ entry }) {
  const [id, title, desc, defaults, event] = entry
  const [o, set] = useState(defaults)
  const [revision, bump] = useState(0)
  const [skeleton, setSkeleton] = useState(false)
  return (
    <>
      <Stage {...{ id, title, o, defaults, revision }}>
        <Editors
          key={revision}
          id={id}
          o={o}
          set={set}
          reset={() => {
            set(defaults)
            bump(revision + 1)
          }}
        />
      </Stage>
      {isAction(id) && <Combinations id={id} defaults={defaults} />}
      {isLayout(id) && (
        <div className="row mode-tabs layout-source" role="group" aria-label="代码内容">
          {['完整示例', '仅窗口骨架'].map((label, i) => (
            <button
              type="button"
              key={label}
              className={skeleton === !!i ? 'picked' : ''}
              aria-pressed={skeleton === !!i}
              onClick={() => setSkeleton(!!i)}
            >
              {label}
            </button>
          ))}
        </div>
      )}
      <Code title="Lua 接入代码" source={example([id, title, desc, o, event], skeleton)} />
      {!['Tooltip', 'MinimapButton', 'ContextMenu'].includes(id) && (
        <>
          <h2>参数说明</h2>
          <table>
            <thead>
              <tr>
                <th>参数</th>
                <th>类型</th>
                <th>示例值</th>
              </tr>
            </thead>
            <tbody>
              {Object.entries(isLayout(id) ? layoutOptions(id, o) : { x: 0, y: 0, ...o }).map(
                ([k, v]) => (
                  <tr key={k}>
                    <td>{k}</td>
                    <td>{typeof v === 'object' ? 'table' : typeof v}</td>
                    <td>{lua(v)}</td>
                  </tr>
                ),
              )}
              {event && (
                <tr>
                  <td>{event}</td>
                  <td>function</td>
                  <td>{events[event]}</td>
                </tr>
              )}
            </tbody>
          </table>
        </>
      )}
    </>
  )
}
