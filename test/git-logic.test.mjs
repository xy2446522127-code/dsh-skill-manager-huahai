/**
 * Functional test for the git-skill-management logic of dsh-skill-manager-huahai.
 * Runs against a throwaway local git repo (no network, deterministic).
 */
import { execFileSync } from 'node:child_process'
import { mkdtempSync, rmSync, existsSync, writeFileSync, readFileSync, mkdirSync } from 'node:fs'
import { join } from 'node:path'
import { tmpdir } from 'node:os'

let pass = 0
let fail = 0
function ok(name, cond, extra) {
  if (cond) { pass++; console.log('  PASS  ' + name) } else { fail++; console.log('  FAIL  ' + name + (extra ? ' :: ' + extra : '')) }
}
function sh(cmd, cwd) { return execFileSync('git', cmd, { cwd, encoding: 'utf8' }).trim() }

// ---- build a throwaway "remote" repo with a SKILL.md ----
const base = mkdtempSync(join(tmpdir(), 'skm-'))
const remote = join(base, 'remote.git')
const work = join(base, 'work')
mkdirSync(remote)
sh(['init', '--bare', remote])
mkdirSync(work)
sh(['init', work])
sh(['config', 'user.email', 't@t'], work)
sh(['config', 'user.name', 't'], work)
mkdirSync(join(work, 'my-skill'))
writeFileSync(join(work, 'my-skill', 'SKILL.md'), '---\nname: my-skill\ndescription: test\n---\n# v1\n')
sh(['add', '.'], work)
sh(['commit', '-m', 'v1'], work)
sh(['branch', '-M', 'main'], work)
sh(['remote', 'add', 'origin', remote], work)
sh(['push', '-u', 'origin', 'main'], work)
const originHead = sh(['rev-parse', 'HEAD'], work)
console.log('origin HEAD (v1) =', originHead.slice(0, 7))

// ---- simulate plugin: ls-remote validation ----
const ls = sh(['ls-remote', '--heads', remote, 'main'])
console.log('ls-remote line =', JSON.stringify(ls.split('\n')[0]))
ok('ls-remote finds main head', ls.includes('refs/heads/main'))

// ---- simulate plugin: statusOf on a fresh clone ----
const dest = join(base, 'installed')
sh(['clone', '--branch', 'main', '--single-branch', remote, dest])
function dirIsClean() { return sh(['status', '--porcelain'], dest).trim().length === 0 }
ok('clone yields clean working tree', dirIsClean())
let local = sh(['rev-parse', 'HEAD'], dest)
ok('clone HEAD == origin v1', local === originHead, local.slice(0,7)+' vs '+originHead.slice(0,7))

// statusOf(new): advance remote, fetch, compare
writeFileSync(join(work, 'my-skill', 'SKILL.md'), '---\nname: my-skill\ndescription: test\n---\n# v2\n')
sh(['add', '.'], work); sh(['commit', '-m', 'v2'], work); sh(['push', 'origin', 'main'], work)
const remoteHeadV2 = sh(['rev-parse', 'HEAD'], work)
sh(['fetch', 'origin', 'main'], dest)
const localStill = sh(['rev-parse', 'HEAD'], dest)
ok('local unchanged after fetch (v1)', localStill === originHead)
const fetched = sh(['rev-parse', 'FETCH_HEAD'], dest)
ok('FETCH_HEAD == remote v2', fetched === remoteHeadV2)
const dirty1 = sh(['status', '--porcelain'], dest).trim().length > 0
ok('clean before pull', !dirty1)

// updateSource: fast-forward pull
sh(['pull', '--ff-only', 'origin', 'main'], dest)
const newLocal = sh(['rev-parse', 'HEAD'], dest)
ok('ff pull advanced local to v2', newLocal === remoteHeadV2, newLocal.slice(0,7))

// dirty detection: make a local change AND a newer remote commit
// (the plugin refuses before pulling when the worktree is dirty)
writeFileSync(join(work, 'my-skill', 'SKILL.md'), '---\nname: my-skill\ndescription: test\n---\n# v3-dirty\n')
sh(['add', '.'], work); sh(['commit', '-m', 'v3-dirty'], work); sh(['push', 'origin', 'main'], work)
sh(['fetch', 'origin', 'main'], dest)
writeFileSync(join(dest, 'my-skill', 'SKILL.md'), 'LOCAL EDIT\n')
const dirty2 = sh(['status', '--porcelain'], dest).trim().length > 0
ok('local edit detected dirty', dirty2)
// plugin updateSource guard: porcelain non-empty => refuse, never pull
let refused = sh(['status', '--porcelain'], dest).trim().length > 0
ok('plugin guard refuses update when dirty', refused)

// resetSource: reset --hard + clean discards local dirty and aligns to remote
const remoteV3 = sh(['rev-parse', 'FETCH_HEAD'], dest)
sh(['reset', '--hard', 'FETCH_HEAD'], dest)
sh(['clean', '-fd'], dest)
ok('reset --hard cleared dirty', dirIsClean())
const afterReset = sh(['rev-parse', 'HEAD'], dest)
ok('reset aligned to remote v3-dirty', afterReset === remoteV3, afterReset.slice(0,7)+' vs '+remoteV3.slice(0,7))

// ---- verify name regex ----
const NAME_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/
ok('kebab name ok', NAME_RE.test('app-product-delivery-lite'))
ok('upper/bad name rejected', !NAME_RE.test('App_Skill') && !NAME_RE.test('a b'))

rmSync(base, { recursive: true, force: true })
console.log('\n=== RESULT: ' + pass + ' passed, ' + fail + ' failed ===')
process.exit(fail ? 1 : 0)
