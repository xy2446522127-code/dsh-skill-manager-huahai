/**
 * Load-test the browser half: stub window.__ModuleLoader__ + require, load
 * lib/client.js, and confirm it registers a module with a working apply(ctx).
 */
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'

const here = dirname(fileURLToPath(import.meta.url))
const clientPath = join(here, '..', 'lib', 'client.js')

// minimal react stub usable by the factory at load time
const reactStub = {
  createElement: () => ({ __reactStub: true }),
  useState: (v) => [v, () => {}],
  useEffect: () => {},
}
const loaded = []

// global window stub
const documentStub = {
  querySelector: () => null,
  createElement: () => ({ dataset: {}, textContent: '' }),
  head: { appendChild: () => {} },
}
globalThis.window = {
  __ModuleLoader__: {
    load(entry) {
      const factory = entry.factory
      const require = (id) => {
        if (id === 'react') return reactStub
        throw new Error('unknown require: ' + id)
      }
      const m = factory(require)
      loaded.push({ id: entry.id, exports: m, apply: m.apply, inject: m.inject })
    },
  },
}
globalThis.document = documentStub

const code = readFileSync(clientPath, 'utf8')
// run in a context where `window`/`document` resolve
const fn = new Function('window', 'document', code)
fn(globalThis.window, globalThis.document)

if (loaded.length !== 1) { console.error('FAIL: expected 1 module'); process.exit(1) }
const mod = loaded[0]
console.log('client module id =', mod.id)
console.log('client name applied =', typeof mod.apply)
console.log('client inject =', JSON.stringify(mod.inject))
console.log('client apply()=', typeof mod.apply === 'function' ? 'function' : 'missing')

// invoke apply with a slots stub
const sections = []
const ctx = {
  slots: {
    inject(slot, factory) { sections.push(factory); },
    register(opts, render) { return { opts, render }; },
  },
}
mod.apply(ctx)
console.log('settings.section registered =', sections.length === 1)
const reg = sections[0]()
console.log('section id =', reg.opts.id, '| label fn =', typeof reg.opts.label, '| render fn =', typeof reg.render)
console.log('\nclient load test done: OK')
process.exit(0)
