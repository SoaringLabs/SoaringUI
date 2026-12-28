import { catalog, entries } from './catalog'
export const guides = {
  Foundation: ['设计规范', 'Foundation'],
  Showcase: ['插件案例', 'Showcase'],
  Start: ['接入指南', 'Quick start'],
}
export const components = Object.fromEntries(catalog.map((entry) => [entry[0], entry]))
export const paths = { Foundation: '/foundation', Showcase: '/showcase', Start: '/start' }
for (const [id] of catalog)
  paths[id] = '/components/' + id.replace(/([a-z])([A-Z])/g, '$1-$2').toLowerCase()
export const idForPath = Object.fromEntries(Object.entries(paths).map(([id, path]) => [path, id]))
export const groups = []
for (const entry of entries) {
  if (entry.length === 1) groups.push({ title: entry[0], items: [] })
  else groups.at(-1).items.push(entry)
}
export function pageTitle(id) {
  return guides[id]?.[0] || components[id]?.[1] + ' ' + id
}
