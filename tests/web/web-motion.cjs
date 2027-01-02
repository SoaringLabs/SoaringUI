const assert = require('node:assert/strict')
const fs = require('node:fs')
const vm = require('node:vm')
const theme = require('../../src/tokens/theme.json')
const websiteRequire = require('node:module').createRequire(require.resolve('../../website/package.json'))
const bundle = websiteRequire('esbuild').buildSync({
  entryPoints: ['lib/motion.js'],
  bundle: true,
  write: false,
  platform: 'node',
  format: 'cjs',
  external: ['react'],
})
const frames = new Map()
let id = 0
const target = { exports: {} }
vm.runInNewContext(bundle.outputFiles[0].text, {
  module: target,
  exports: target.exports,
  require: websiteRequire,
  window: {},
  requestAnimationFrame(fn) {
    frames.set(++id, fn)
    return id
  },
  cancelAnimationFrame(key) {
    frames.delete(key)
  },
})
const { motionVariables, easingFor, getPreset, subscribeMotion } = target.exports
const css = fs.readFileSync('styles/global.css', 'utf8')
for (const [, key] of css.matchAll(/var\((--m-[\w-]+)/g)) {
  assert.ok(Object.hasOwn(motionVariables, key), key)
}
for (const name of Object.keys(theme.motionEngine.presets)) {
  const preset = getPreset(name)
  assert.ok(preset.duration > 0 && preset.exitDuration > 0)
  for (const curve of [preset.enterEase, preset.exitEase]) {
    const sample = easingFor(curve)
    assert.equal(sample(0), 0)
    assert.equal(sample(1), 1)
    assert.ok(Number.isFinite(sample(0.5)))
  }
}
assert.equal(getPreset('menu').duration, theme.motion.menu)
for (const name of Object.keys(theme.motionEngine.presets)) {
  assert.equal(easingFor(getPreset(name).enterEase)(0.5), 0.75, name)
}
for (const name of ['control', 'row', 'switch', 'check']) {
  assert.equal(getPreset(name).duration, 0.16, name)
}
assert.equal(getPreset('pressDown').duration, 0.08)
assert.equal(getPreset('press').duration, 0.14)
assert.equal(getPreset('segment').duration, 0.18)
assert.match(css, /--press-motion: var\(--m-tr-pressDown\)/)
assert.match(css, /transform var\(--press-motion, var\(--m-tr-press\)\)/)

function tick(time) {
  assert.equal(frames.size, 1)
  const [[key, fn]] = frames
  frames.delete(key)
  fn(time)
}
const calls = []
const stop = subscribeMotion((dt) => {
  calls.push(dt)
  stop()
  cancelSibling()
  const finish = subscribeMotion((delta) => {
    calls.push(delta)
    finish()
  })
})
const cancelSibling = subscribeMotion(() => assert.fail('cancelled listener fired'))
tick(100)
tick(116)
assert.deepEqual(calls, [0, 0.016])
assert.equal(frames.size, 0)
const cancel = subscribeMotion(() => assert.fail('idle scheduler fired'))
cancel()
assert.equal(frames.size, 0)
console.log(
  'PASS web motion variables, curves, shared frame dispatch, cancellation and idle cleanup',
)
