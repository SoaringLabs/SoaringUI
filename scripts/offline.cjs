// Offline bundles use the same React tree as Next.js. No CDN or local server required.
const fs = require('node:fs')
const esbuild = require('node:module').createRequire(require.resolve('../website/package.json'))('esbuild')
const read = (path) => fs.readFileSync(path, 'utf8')
const icons = Object.fromEntries(
  fs
    .readdirSync('website/public/icons')
    .filter((f) => f.endsWith('.png'))
    .map((f) => [
      f.slice(0, -4),
      'data:image/png;base64,' + fs.readFileSync('website/public/icons/' + f).toString('base64'),
    ]),
)
fs.mkdirSync('dist', { recursive: true })
const sampler = process.argv.includes('--sampler')
const result = esbuild.buildSync({
  entryPoints: ['website/offline.jsx'],
  bundle: true,
  write: false,
  minify: true,
  jsx: 'automatic',
  legalComments: 'inline',
  define: {
    'process.env.NODE_ENV': '"production"',
    'process.env.NEXT_PUBLIC_SUI_VERSION': JSON.stringify(read('VERSION').trim()),
    'process.env.NEXT_PUBLIC_OFFLINE_ICONS': JSON.stringify(icons),
    'process.env.SUI_SAMPLER': String(sampler),
  },
})
let css = read('website/styles/global.css')
if (sampler)
  css =
    css.replace('height: calc(100dvh - 70px);', '') +
    'header,aside{display:none!important}#layout{display:block;width:auto}main{padding:16px}article{padding:12px 0;border-bottom:1px solid var(--line)}article label{width:90px}'
const html =
  '<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>SoaringUI</title><style>' +
  css +
  '</style></head><body><div id="root"></div><script>' +
  result.outputFiles[0].text.replace(/<\/script/gi, '<\\/script') +
  '</script></body></html>'
fs.writeFileSync(sampler ? 'dist/Sampler.html' : 'dist/SoaringUI.html', html)
