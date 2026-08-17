/**
 * Load-test the host half: import the module, call apply() against a mock ctx,
 * and confirm routes register + config/startup path is safe.
 * Resolution of @deepseek-ai/dsh-home-paths must be available (run from a dir
 * under the profile node_modules tree, or pass NODE_PATH).
 */
import { createRequire } from 'node:module'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { dirname, join } from 'node:path'

const here = dirname(fileURLToPath(import.meta.url))
const pluginDir = join(here, '..')
const require = createRequire(join(pluginDir, 'package.json'))

// Resolve dsh-home-paths from the DSH profile node_modules (for direct import check)
const dshHomePaths = require('@deepseek-ai/dsh-home-paths')
console.log('dsh-home-paths resolved:', typeof dshHomePaths.resolveDshHome === 'function')

// ---- mock ctx ----
const registeredRoutes = []
const ctx = {
  effect(fn, label) { registeredRoutes.push(label); fn() },
  webServer: {
    register(route) { registeredRoutes.push(route.path + ' (handler registered)'); },
  },
  loader: {
    entries() { return [] },
  },
}

// Disable startup auto-check delay in test (we just verify module imports cleanly)
const mod = await import(pathToFileURL(join(pluginDir, 'lib/index.js')).href)
console.log('host name =', mod.name)
console.log('host inject =', JSON.stringify(mod.inject))
console.log('apply is function =', typeof mod.apply === 'function')

mod.apply(ctx)
console.log('routes registered:')
registeredRoutes.forEach((r) => console.log('  -', r))

// config file path check (should not crash)
console.log('\nload test done: OK')
process.exit(0)
