'use client'
import { createContext, useContext, useEffect, useRef, useState } from 'react'
import { groups, guides } from '../lib/pages'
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

const Session = createContext(null)
export const useSession = () => useContext(Session)

export default function Shell({ children, current, Link, paths }) {
  const [open, setOpen] = useState(false)
  const [filter, setFilter] = useState('')
  const [message, setMessage] = useState('')
  const [noticeOpen, setNoticeOpen] = useState(false)
  const [images, setImages] = useState({})
  const search = useRef(null),
    timer = useRef(),
    urls = useRef(new Map())
  const noticePresence = usePresence(noticeOpen, 'notice', { direction: -1 })

  function notify(text) {
    clearTimeout(timer.current)
    setMessage(text)
    setNoticeOpen(true)
    timer.current = setTimeout(() => setNoticeOpen(false), 1800)
  }
  function setImage(id, file) {
    const previous = urls.current.get(id)
    if (previous) URL.revokeObjectURL(previous)
    if (file) urls.current.set(id, URL.createObjectURL(file))
    else urls.current.delete(id)
    setImages(Object.fromEntries(urls.current))
  }
  useEffect(() => {
    const owned = urls.current
    function keys(e) {
      if (e.key === '/' && !e.target.matches('input,textarea,select')) {
        e.preventDefault()
        if (innerWidth <= 700) setOpen(true)
        requestAnimationFrame(() => search.current?.focus())
      }
      if (e.key === 'Escape') setOpen(false)
    }
    document.addEventListener('keydown', keys)
    return () => {
      document.removeEventListener('keydown', keys)
      clearTimeout(timer.current)
      owned.forEach((url) => URL.revokeObjectURL(url))
    }
  }, [])
  useEffect(() => {
    setOpen(false)
  }, [current])
  const filtered = groups
    .map(({ title, items }) => ({
      title,
      items: items.filter(([id, name]) =>
        (id + name).toLowerCase().includes(filter.trim().toLowerCase()),
      ),
    }))
    .filter((group) => group.items.length)
  const close = () => setOpen(false)
  return (
    <Session.Provider value={{ images, setImage, notify }}>
      <div className={open ? 'site open' : 'site'} style={variables}>
        <header>
          <Link className="brand" href={paths.Button} onClick={close}>
            <svg
              viewBox="0 0 40 40"
              width="36"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.6"
              aria-hidden="true"
            >
              <path d="M1 8l15 5 4 7 4-7 15-5-8 11-7 3-4 10-4-10-7-3zM6 12l12 6m16-6-12 6M20 4l2 4-2 4-2-4z" />
            </svg>
            SoaringUI
          </Link>
          <span id="version">v{process.env.NEXT_PUBLIC_SUI_VERSION}</span>
          <nav>
            {Object.entries({ Button: ['组件库'], ...guides }).map(([id, [name]]) => (
              <Link
                key={id}
                href={paths[id]}
                className={(guides[current] ? current : 'Button') === id ? 'current' : ''}
                onClick={close}
              >
                {name}
              </Link>
            ))}
          </nav>
          <button
            type="button"
            id="menu"
            aria-label="导航"
            aria-expanded={open}
            onClick={() => setOpen(!open)}
          >
            ☰
          </button>
        </header>
        <div id="layout">
          <aside>
            <label className="filter">
              <span className="filter-icon" aria-hidden="true">
                <SearchGlyph size={13} />
              </span>
              <input
                ref={search}
                type="search"
                placeholder="搜索组件…"
                aria-label="搜索组件"
                value={filter}
                onChange={(e) => setFilter(e.target.value)}
              />
              <kbd>/</kbd>
            </label>
            {filtered.map(({ title, items }) => (
              <section key={title}>
                <h4>{title}</h4>
                {items.map(([id, name]) => (
                  <Link
                    href={paths[id]}
                    key={id}
                    className={current === id ? 'current' : ''}
                    aria-current={current === id ? 'page' : undefined}
                    onClick={close}
                  >
                    {name}
                    <small>{id}</small>
                  </Link>
                ))}
              </section>
            ))}
            {!filtered.length && <p className="filter-empty">没有匹配的组件</p>}
          </aside>
          <main>{children}</main>
        </div>
        <div id="notice-host" role="status" aria-live="polite">
          {noticePresence.mounted && message && (
            <div id="notice" style={noticePresence.style}>
              {message}
            </div>
          )}
        </div>
      </div>
    </Session.Provider>
  )
}
