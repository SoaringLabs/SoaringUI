'use client'
import { useEffect, useRef, useState } from 'react'
import { GameSurface } from './Shell'
import { Action, Toggle } from './Widgets'
import { usePresence } from '../lib/motion'

export function LayersDemo() {
  const [open, setOpen] = useState(true)
  const [confirm, setConfirm] = useState(false)
  const [refresh, setRefresh] = useState(true)
  const [alert, setAlert] = useState(true)
  const panel = usePresence(open, 'drawer')
  const dialog = usePresence(confirm, 'dialog')
  const root = useRef(null)
  const cancel = useRef(null)
  useEffect(() => {
    if (confirm && dialog.mounted) cancel.current?.focus({ preventScroll: true })
  }, [confirm, dialog.mounted])

  function closeTop() {
    if (dialog.mounted || confirm) setConfirm(false)
    else setOpen(false)
    root.current.focus({ preventScroll: true })
  }

  return (
    <GameSurface>
      <div
        className="pattern-window pattern-layers"
        ref={root}
        tabIndex={0}
        role="group"
        aria-label="招募设置交互预览"
        onKeyDown={(e) => {
          if (e.key !== 'Escape' || (!panel.mounted && !dialog.mounted)) return
          e.preventDefault()
          e.stopPropagation()
          if (!e.repeat) closeTop()
        }}
      >
        <div inert={dialog.mounted}>
          <b>队伍招募</b>
          <div className="pattern-subtitle">地下城 · 3 支队伍</div>
          {['黑石深渊', '通灵学院', '斯坦索姆'].map((name, i) => (
            <div className="pattern-group" key={name}>
              {name}<span>{4-i} / 5</span>
            </div>
          ))}
          <Action label="招募设置" aria-expanded={open} onClick={() => setOpen((value) => !value)} />
        </div>
        {panel.mounted && (
          <div
            className="pattern-drawer"
            inert={dialog.mounted || !open}
            style={{ transform: 'translateX(' + (1-panel.progress)*100 + '%)' }}
          >
            <div className="pattern-heading">
              <b>招募设置</b>
              <Action label="关闭设置" variant="ghost" w={24} h={24} icon="close" iconOnly onClick={closeTop} />
            </div>
            <Toggle id="Switch" o={{ label: '自动刷新', value: refresh, w: 164, h: 28 }} onChange={setRefresh} />
            <Toggle id="Switch" o={{ label: '满员提醒', value: alert, w: 164, h: 28 }} onChange={setAlert} />
            <Action label="恢复默认" w={104} onClick={() => setConfirm(true)} />
          </div>
        )}
        {dialog.mounted && (
          <div
            className="pattern-shade"
            style={{ opacity: dialog.style.opacity }}
            onClick={(e) => { if (e.target === e.currentTarget) closeTop() }}
          >
            <div
              role="dialog"
              aria-label="恢复默认设置"
              inert={!confirm}
              className="pattern-confirm"
              style={{ scale: dialog.style.scale, translate: dialog.style.translate }}
            >
              <b>恢复默认设置</b>
              <div>保留自动刷新，关闭满员提醒？</div>
              <div className="pattern-actions">
                <Action ref={cancel} label="取消" w={80} onClick={closeTop} />
                <Action label="确定" w={80} variant="primary" onClick={() => {
                  setRefresh(true)
                  setAlert(false)
                  closeTop()
                }} />
              </div>
            </div>
          </div>
        )}
      </div>
    </GameSurface>
  )
}

const items = [
  '晨星长剑', '寒霜指环', '远行斗篷', '石刃护腕', '暗影腰带', '熔岩战靴',
  '星光护符', '林地法杖', '烬火肩铠', '静水长弓', '冬青头盔', '风行者之盾',
]
const visible = 5
const limit = items.length - visible

export function RowsDemo() {
  const [offset, setOffset] = useState(0)
  const [chosen, setChosen] = useState(0)
  const list = useRef(null)
  useEffect(() => {
    const element = list.current
    function wheel(e) {
      if (e.ctrlKey || !e.deltaY) return
      const next = Math.min(limit, Math.max(0, offset + Math.sign(e.deltaY)))
      if (next === offset) return
      e.preventDefault()
      setOffset(next)
    }
    element.addEventListener('wheel', wheel, { passive: false })
    return () => element.removeEventListener('wheel', wheel)
  }, [offset])

  return (
    <GameSurface className="pattern-window pattern-rows">
      <div className="pattern-heading">
        <b>副本掉落</b>
        <span>{offset+1} – {offset+visible} / {items.length}</span>
      </div>
      <div ref={list} className="pattern-list">
        <div>
          {items.slice(offset, offset+visible).map((name, slot) => (
            <button
              key={name}
              type="button"
              aria-pressed={chosen === offset+slot}
              onClick={() => setChosen(offset+slot)}
            >
              <span>{String(offset+slot+1).padStart(2,'0')}</span>{name}
            </button>
          ))}
        </div>
        <input
          aria-label="掉落列表滚动位置"
          aria-valuetext={'第 ' + (offset+1) + ' 至 ' + (offset+visible) + ' 行'}
          type="range" min={0} max={limit} value={offset}
          onChange={(e) => setOffset(Number(e.target.value))}
        />
      </div>
      <div className="pattern-selected" aria-live="polite">已选中　{items[chosen]}</div>
    </GameSurface>
  )
}
