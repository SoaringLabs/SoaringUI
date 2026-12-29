import { catalog, entries } from './catalog'

export const guides = {
  Start: ['接入指南', 'Quick start'],
  Foundation: ['设计规范', 'Foundation'],
  Patterns: ['交互范例', 'Patterns'],
  Showcase: ['插件案例', 'Showcase'],
}

export const components = Object.fromEntries(catalog.map((entry) => [entry[0], entry]))

export const paths = {
  Home: '/',
  Start: '/start',
  Foundation: '/foundation',
  Showcase: '/showcase',
  Patterns: '/patterns',
}
for (const [id] of catalog) {
  paths[id] = '/components/' + id.replace(/([a-z])([A-Z])/g, '$1-$2').toLowerCase()
}

export const idForPath = Object.fromEntries(Object.entries(paths).map(([id, path]) => [path, id]))

export const groups = []
export const componentMeta = {}
let orderIndex = 0
for (const entry of entries) {
  if (entry.length === 1) {
    groups.push({ title: entry[0], items: [] })
  } else {
    orderIndex += 1
    const group = groups.at(-1)
    group.items.push(entry)
    componentMeta[entry[0]] = {
      group: group.title,
      index: orderIndex,
      total: catalog.length,
    }
  }
}

export function pageTitle(id) {
  if (id === 'Home') return '总览'
  return guides[id]?.[0] || components[id]?.[1] + ' ' + id
}
