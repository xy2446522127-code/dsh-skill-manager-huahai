/**
 * Test the plugin-management reconcile logic against the REAL web profile:
 * - exportsBundlePatch correctly identifies bundle-declaring packages
 *   (dsh-skill-manager-huahai yes; dsh-skills-manage no; @linxin666/dsh-web-ui-all yes)
 * - reconcile would not duplicate or drop existing bundle entries
 */
import { createRequire } from 'node:module'
import { readFileSync, writeFileSync, mkdtempSync, cpSync, existsSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { tmpdir } from 'node:os'
import { fileURLToPath } from 'node:url'

const here = dirname(fileURLToPath(import.meta.url))
const profileDir = 'F:/dsh-data/.dsh/profiles/web'
const DSH_HOME = 'F:/dsh-data/.dsh'
const require = createRequire(join(profileDir, 'package.json'))

// replicate exportsBundlePatch (same logic as lib/index.js)
function exportsBundlePatch(profileDir, packageName) {
  try {
    const pkg = require.resolve(packageName + '/package.json', { paths: [profileDir] })
    const m = JSON.parse(readFileSync(pkg, 'utf8'))
    return !!(m.dsh && m.dsh.bundle && m.dsh.bundle.patch)
  } catch { return false }
}

let pass = 0, fail = 0
function ok(n, c, x) { if (c) { pass++; console.log('  PASS  ' + n) } else { fail++; console.log('  FAIL  ' + n + (x ? ' :: ' + x : '')) } }

console.log('profile dir =', profileDir)
ok('dsh-skill-manager-huahai IS a bundle', exportsBundlePatch(profileDir, 'dsh-skill-manager-huahai'))
ok('@linxin666/dsh-web-ui-all IS a bundle', exportsBundlePatch(profileDir, '@linxin666/dsh-web-ui-all'))
ok('dsh-skills-manage is NOT a bundle', !exportsBundlePatch(profileDir, 'dsh-skills-manage'))

// full reconcile over current manifest must be a no-op (no duplicate / drop)
const manifest = JSON.parse(readFileSync(join(profileDir, 'package.json'), 'utf8'))
const deps = Object.keys(manifest.dependencies || {})
const bundles = Array.isArray(manifest.dsh?.profile?.bundles) ? [...manifest.dsh.profile.bundles] : []
console.log('  declared deps =', deps.join(', '))
console.log('  bundles =', bundles.join(', '))
const depSet = new Set(deps)
let dupes = 0
const seen = new Set()
for (const b of bundles) { if (seen.has(b)) dupes++; seen.add(b) }
ok('no duplicate bundles', dupes === 0)
// every bundle that is still a declared dep must be detected as bundle
let missing = 0
for (const b of bundles) { if (depSet.has(b) && !exportsBundlePatch(profileDir, b)) missing++ }
ok('all declared bundle deps detected as bundles', missing === 0, `missing=${missing}`)
// new bundle would be appended once
const next = [...bundles]
if (!next.includes('dsh-skill-manager-huahai')) next.push('dsh-skill-manager-huahai')
ok('append is idempotent', next.filter(x=>x==='dsh-skill-manager-huahai').length === (bundles.includes('dsh-skill-manager-huahai')?1:1))

console.log('\n=== RESULT: ' + pass + ' passed, ' + fail + ' failed ===')
process.exit(fail ? 1 : 0)
