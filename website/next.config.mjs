import { resolve } from 'node:path'
import { readFileSync } from 'node:fs'
export default {
  turbopack: { root: resolve(import.meta.dirname, '..') },
  devIndicators: false,
  env: { NEXT_PUBLIC_SUI_VERSION: readFileSync(resolve(import.meta.dirname, '../VERSION'), 'utf8').trim() },
}
