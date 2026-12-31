'use client'
import { createContext, useContext, useEffect, useRef, useState } from 'react'
import { components, groups } from '../lib/pages'
import theme from '../../src/tokens/theme.json'
import { motionVariables, usePresence } from '../lib/motion'
import { SearchGlyph } from './glyphs'

export const variables = { ...motionVariables }
for (const [key, [hex, a]] of Object.entries(theme.color))
  variables['--' + key] =
    hex +
    Math.round(a * 255)
      .toString(16)
      .padStart(2, '0')
for (const [key, v] of Object.entries(theme.type)) variables['--' + key + 'Size'] = v.size + 'px'

export function GameSurface({ children, className = '', style, ...rest }) {
  return (
    <div
      {...rest}
      className={'sui-surface' + (className ? ' ' + className : '')}
      style={style ? { ...variables, ...style } : variables}
    >
      {children}
    </div>
  )
}

const Session = createContext(null)
export const useSession = () => useContext(Session)

export function SessionProvider({ children }) {
  const [message, setMessage] = useState('')
  const [noticeOpen, setNoticeOpen] = useState(false)
  const timer = useRef(null)
  const noticePresence = usePresence(noticeOpen, 'notice', { direction: -1 })

  function notify(text) {
    clearTimeout(timer.current)
    setMessage(text)
    setNoticeOpen(true)
    timer.current = setTimeout(() => setNoticeOpen(false), 1800)
  }

  useEffect(() => () => clearTimeout(timer.current), [])

  return (
    <Session.Provider value={{ notify }}>
      {children}
      <div id="notice-host" role="status" aria-live="polite" style={variables}>
        {noticePresence.mounted && message && (
          <div id="notice" style={noticePresence.style}>
            {message}
          </div>
        )}
      </div>
    </Session.Provider>
  )
}

const NAV_ITEMS = [
  ['Home', '总览'],
  ['Button', '组件库'],
  ['Start', '接入指南'],
  ['Foundation', '设计规范'],
  ['Showcase', '插件案例'],
  ['Patterns', '交互范例'],
]

const searchGroups = [
  ...groups,
  {
    title: '交互范例',
    items: [
      ['OverlayStack', '浮层栈'],
      ['Drawer', '抽屉'],
      ['transition', '自定义过渡'],
      ['Scrollbar', '滚动条'],
      ['RowPool', '行复用'],
    ],
  },
]

export default function Shell({ children, current, Link, paths }) {
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [filter, setFilter] = useState('')
  const searchRef = useRef(null)
  const isComponentPage = Boolean(components[current])

  useEffect(() => {
    function onKeyDown(e) {
      if (e.key === '/' && !e.target.matches('input,textarea,select,[contenteditable="true"]')) {
        e.preventDefault()
        if (!isComponentPage || window.innerWidth <= 720) setDrawerOpen(true)
        requestAnimationFrame(() => searchRef.current?.focus())
      }
      if (e.key === 'Escape') setDrawerOpen(false)
    }
    document.addEventListener('keydown', onKeyDown)
    return () => document.removeEventListener('keydown', onKeyDown)
  }, [isComponentPage])

  useEffect(() => {
    setDrawerOpen(false)
  }, [current])

  const query = filter.trim().toLowerCase().replace(/^ui\.(?:create)?/, '')
  const filtered = searchGroups
    .map(({ title, items }) => ({
      title,
      total: items.length,
      items: items.filter(([id, name]) => (id + ' ' + name).toLowerCase().includes(query)),
    }))
    .filter((group) => group.items.length)

  const closeDrawer = () => setDrawerOpen(false)
  const activeNav = isComponentPage ? 'Button' : current

  const sidebar = (
    <aside id="doc-component-drawer" className="doc-aside" aria-label="组件目录">
      <label className="doc-finder">
        <SearchGlyph size={13} />
        <input
          ref={searchRef}
          type="search"
          placeholder="查找组件"
          aria-label="查找组件"
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
        />
        <kbd>/</kbd>
      </label>
      {filtered.map(({ title, total, items }) => (
        <section key={title}>
          <h4>
            {title}
            <small>{String(total).padStart(2, '0')}</small>
          </h4>
          {items.map(([id, name]) => (
            <Link
              key={id}
              href={paths[id] || paths.Patterns + '#' + id}
              className="doc-aside-link"
              title={name + ' ' + id}
              aria-current={current === id ? 'page' : undefined}
              onClick={closeDrawer}
            >
              <span>{name}</span>
              <small>{id}</small>
            </Link>
          ))}
        </section>
      ))}
      {!filtered.length && <p className="doc-aside-empty">没有匹配的组件</p>}
    </aside>
  )

  return (
    <SessionProvider>
      <div className={'doc-site' + (drawerOpen ? ' drawer-open' : '')}>
        <div className={current === 'Home' ? 'doc-plate' : 'doc-plate doc-workspace'}>
          <header className="doc-header">
            <Link className="doc-brand" href={paths.Home} onClick={closeDrawer}>
              <svg
                width="29"
                height="26"
                viewBox="0 0 32 27"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                aria-hidden="true"
              >
                <path d="M2 5l11 5 3 4 3-4 11-5-7 10-4 1-3 8-3-8-4-1zM6 9l8 5m12-5-8 5" />
                <path fill="#b18345" stroke="none" d="M16 0l2.6 5L16 9l-2.6-4z" />
              </svg>
              SoaringUI
            </Link>
            <small className="doc-ver">
              v{process.env.NEXT_PUBLIC_SUI_VERSION} · Lua 5.1
            </small>
            <button
              type="button"
              className="doc-drawer-toggle"
              aria-label="组件目录"
              aria-expanded={drawerOpen}
              aria-controls="doc-component-drawer"
              onClick={() => setDrawerOpen((v) => !v)}
            >
              {drawerOpen ? '关闭目录 ×' : '组件目录 ☰'}
            </button>
            <nav className="doc-nav" aria-label="主导航">
              {NAV_ITEMS.map(([id, label]) => (
                <Link
                  key={id}
                  href={paths[id]}
                  aria-current={activeNav === id ? 'page' : undefined}
                  onClick={closeDrawer}
                >
                  {label}
                </Link>
              ))}
            </nav>
          </header>

          {drawerOpen && (
            <div className="doc-drawer-backdrop" aria-hidden="true" onClick={closeDrawer} />
          )}

          {isComponentPage ? (
            <div className="doc-layout">
              {sidebar}
              <main key={current} className="doc-article">{children}</main>
            </div>
          ) : (
            <div className="doc-full">
              {drawerOpen && sidebar}
              <main key={current}>{children}</main>
            </div>
          )}

          <footer className="doc-footer">
            <small>SoaringUI　·　无限服 16001　·　Lua 5.1</small>
            {current === 'Home' ? (
              <button
                type="button"
                onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
              >
                回到顶部 ↑
              </button>
            ) : (
              <Link href={paths.Home} onClick={closeDrawer}>
                返回总览 ↑
              </Link>
            )}
          </footer>
        </div>
      </div>
    </SessionProvider>
  )
}
