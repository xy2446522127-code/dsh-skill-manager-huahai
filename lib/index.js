/**
 * dsh-skill-manager-huahai — host half.
 *
 * Manages Git-sourced skills installed into the DSH user skill root
 * (<DSH_HOME>/skills, the `user-dsh` layer). Each managed skill is a git
 * workspace; the plugin can install (clone), update (fetch + fast-forward
 * pull), force-reset (discard local changes), uninstall, and — on DSH startup
 * — auto-check-and-update the configured git sources.
 *
 * JSON routes on the web server (consumed by the browser half):
 *   GET    /api/skill-manager-huahai/list        -> managed sources + status
 *   GET    /api/skill-manager-huahai/status      -> one source's live status
 *   POST   /api/skill-manager-huahai/update      -> update one git source
 *   POST   /api/skill-manager-huahai/update-all  -> update all auto sources
 *   POST   /api/skill-manager-huahai/reset       -> force reset to remote
 *   POST   /api/skill-manager-huahai/install     -> validate + clone a new source
 *   POST   /api/skill-manager-huahai/uninstall   -> remove a managed source
 *   GET    /api/skill-manager-huahai/log         -> update log
 *   POST   /api/skill-manager-huahai/auto        -> set autoStartup flag
 *
 * The filesystem provider watches <DSH_HOME>/skills with Chokidar, so writing
 * new SKILL.md bundles is picked up live without a restart.
 */

import { mkdirSync, existsSync, readFileSync, writeFileSync, rmSync } from 'node:fs'
import { spawn } from 'node:child_process'
import { join, dirname, sep } from 'node:path'
import { createRequire } from 'node:module'
import { resolveDshHome } from '@deepseek-ai/dsh-home-paths'

const require = createRequire(import.meta.url)

const API_PREFIX = '/api/skill-manager-huahai'
const NAME_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/

const DSH_HOME = resolveDshHome()
const USER_SKILL_ROOT = join(DSH_HOME, 'skills')
const CONFIG_PATH = join(DSH_HOME, 'skill-manager-huahai.json')

/** Cordis Fiber phase strings (mirrors @deepseek-ai/dsh-host-plugin-inventory). */
const FIBER_PHASE = { 0: 'pending', 1: 'loading', 2: 'active', 3: 'failed', 4: null, 5: 'unloading' }

/** Default configuration (auto-startup check enabled; no managed sources yet). */
function defaultConfig() {
  return { autoStartup: true, profile: 'web', sources: [], log: [] }
}

function loadConfig() {
  try {
    const raw = readFileSync(CONFIG_PATH, 'utf8')
    const data = JSON.parse(raw)
    return {
      autoStartup: data.autoStartup !== false,
      profile: typeof data.profile === 'string' && data.profile ? data.profile : 'web',
      sources: Array.isArray(data.sources) ? data.sources : [],
      log: Array.isArray(data.log) ? data.log : [],
    }
  } catch {
    return defaultConfig()
  }
}

function saveConfig(cfg) {
  try {
    mkdirSync(dirname(CONFIG_PATH), { recursive: true })
    writeFileSync(CONFIG_PATH, JSON.stringify(cfg, null, 2), 'utf8')
  } catch (e) {
    // Never let a config write failure take the plugin down.
    console.error('[skill-manager-huahai] config write failed:', e)
  }
}

/** Append a log line, keep a bounded history. */
function addLog(cfg, text, cls) {
  cfg.log.unshift({ t: new Date().toISOString(), text, cls: cls || '' })
  if (cfg.log.length > 200) cfg.log.length = 200
}

/** Run a git command; resolve stdout lines, reject with stderr on failure. */
function git(args, opts) {
  return new Promise((resolvePromise, rejectPromise) => {
    const child = spawn('git', args, { ...(opts || {}), stdio: ['ignore', 'pipe', 'pipe'] })
    let out = ''
    let err = ''
    child.stdout.on('data', (d) => { out += d.toString() })
    child.stderr.on('data', (d) => { err += d.toString() })
    child.on('error', (e) => rejectPromise(new Error('git not available: ' + e.message)))
    child.on('close', (code) => {
      if (code === 0) resolvePromise(out)
      else rejectPromise(new Error(err.trim() || `git exited ${code}`))
    })
  })
}

/** True when the git command succeeded (non-fatal for probing). */
async function gitOk(args, opts) {
  try { await git(args, opts); return true } catch { return false }
}

function destOf(src) { return join(USER_SKILL_ROOT, src.name) }

/* ------------------------------------------------------------------ *
 * Status model
 *  ok     : HEAD == remote (up to date)
 *  new    : remote is ahead of HEAD (update available)
 *  dirty  : working tree has local uncommitted changes (cannot fast-forward)
 *  err    : git fetch/repo failed (network/auth/404)
 *  idle   : not yet fetched
 * ------------------------------------------------------------------ */
async function statusOf(src) {
  const dest = destOf(src)
  if (!existsSync(join(dest, '.git'))) {
    return { status: 'err', error: '不是 git 工作区（可能被手动删除或被替换）', local: null, remote: null, ahead: 0 }
  }
  let local = null
  try { local = (await git(['-C', dest, 'rev-parse', 'HEAD'])).trim() } catch { local = null }

  // dirty check: porcelain has output when there are changes
  let dirty = false
  try {
    const st = await git(['-C', dest, 'status', '--porcelain'])
    dirty = st.trim().length > 0
  } catch { dirty = false }

  // fetch remote ref
  let remote = null
  let fetchErr = null
  try {
    await git(['-C', dest, 'fetch', 'origin', src.ref], { timeout: 60000 })
    remote = (await git(['-C', dest, 'rev-parse', 'FETCH_HEAD'])).trim() || null
  } catch (e) {
    fetchErr = String(e.message || e)
  }

  if (fetchErr) {
    return { status: 'err', error: fetchErr, local, remote, ahead: 0, dirty }
  }
  if (!remote) {
    return { status: 'idle', local, remote: null, ahead: 0, dirty }
  }
  if (dirty && local !== remote) {
    return { status: 'dirty', local, remote, ahead: 1, dirty: true }
  }
  if (local === remote) {
    return { status: 'ok', local, remote, ahead: 0, dirty }
  }
  return { status: 'new', local, remote, ahead: 1, dirty }
}

async function listSources(cfg) {
  const items = []
  for (const src of cfg.sources) {
    items.push({ name: src.name, ref: src.ref, url: src.url, auto: !!src.auto, ...(await statusOf(src)) })
  }
  return items
}

/** Validate that a git url/ref is reachable (git ls-remote), returns remote HEAD. */
async function validateRemote(url, ref) {
  const out = await git(['ls-remote', '--heads', url, ref], { timeout: 60000 })
  const line = out.split('\n').find((l) => l.endsWith('refs/heads/' + ref) || l.includes('\trefs/heads/' + ref))
  if (!line) throw new Error(`分支/标签 "${ref}" 不存在或仓库不可达`)
  return line.split('\t')[0]
}

/* Convenience to install a source (assumes validated). */
async function installSource(src) {
  const dest = destOf(src)
  if (existsSync(dest)) throw new Error(`目标已存在：${dest}`)
  await git(['clone', '--branch', src.ref, '--single-branch', src.url, dest], { timeout: 120000 })
}

async function updateSource(src, cfg) {
  const dest = destOf(src)
  if (!existsSync(join(dest, '.git'))) throw new Error('不是 git 工作区')
  await git(['-C', dest, 'fetch', 'origin', src.ref], { timeout: 60000 })
  const remote = (await git(['-C', dest, 'rev-parse', 'FETCH_HEAD'])).trim()
  const local = (await git(['-C', dest, 'rev-parse', 'HEAD'])).trim()
  const st = await git(['-C', dest, 'status', '--porcelain'])
  if (st.trim().length > 0) {
    throw new Error('工作区有未提交改动，已跳过（可用「强制重置」丢弃本地改动）')
  }
  if (local === remote) {
    addLog(cfg, `${src.name} 已是最新`, 'ok')
    return { updated: false, local, remote }
  }
  await git(['-C', dest, 'pull', '--ff-only', 'origin', src.ref], { timeout: 60000 })
  addLog(cfg, `${src.name} 已更新到 ${remote.slice(0, 7)}`, 'ok')
  return { updated: true, local, remote }
}

async function resetSource(src, cfg) {
  const dest = destOf(src)
  if (!existsSync(join(dest, '.git'))) throw new Error('不是 git 工作区')
  await git(['-C', dest, 'fetch', 'origin', src.ref], { timeout: 60000 })
  const remote = (await git(['-C', dest, 'rev-parse', 'FETCH_HEAD'])).trim()
  await git(['-C', dest, 'reset', '--hard', 'FETCH_HEAD'], { timeout: 60000 })
  await git(['-C', dest, 'clean', '-fd'], { timeout: 60000 })
  addLog(cfg, `${src.name} 已强制重置到 ${remote.slice(0, 7)}`, 'warn')
  return { local: remote, remote }
}

/* Startup auto-check-and-update (non-blocking). */
async function runStartupCheck(cfg) {
  if (!cfg.autoStartup) return
  const targets = cfg.sources.filter((s) => s.auto)
  if (targets.length === 0) { addLog(cfg, '启动检查：无启用的自动更新源', ''); saveConfig(cfg); return }
  let updated = 0
  let errors = 0
  for (const src of targets) {
    try {
      const r = await updateSource(src, cfg)
      if (r.updated) updated++
    } catch (e) {
      errors++
      addLog(cfg, `${src.name} 启动更新失败：${String(e.message || e)}`, 'warn')
    }
  }
  addLog(cfg, `启动自动检查完成：更新 ${updated} 个，失败 ${errors} 个`, updated || errors ? (errors ? 'warn' : 'ok') : '')
  saveConfig(cfg)
}

/* ------------------------------------------------------------------ *
 * Plugin management (DSH Cordis plugins in $DSH_HOME/profiles/<name>)
 *   list     : read ctx.loader.entries()
 *   install  : pnpm add <spec> in the profile dir, then reconcile bundles
 *   remove   : pnpm remove <name>, then reconcile bundles
 * ------------------------------------------------------------------ */
function profileDirOf(profile) {
  return join(DSH_HOME, 'profiles', profile)
}

function manifestPathOf(profileDir) {
  return join(profileDir, 'package.json')
}

function readProfileManifest(profileDir) {
  try { return JSON.parse(readFileSync(manifestPathOf(profileDir), 'utf8')) }
  catch { return { dependencies: {}, dsh: {} } }
}

/** A package whose manifest declares dsh.bundle.patch is a profile bundle. */
function exportsBundlePatch(profileDir, packageName) {
  try {
    // resolve the installed package manifest (may be hoisted or nested)
    const pkg = require.resolve(packageName + '/package.json', { paths: [profileDir] })
    const m = JSON.parse(readFileSync(pkg, 'utf8'))
    return !!(m.dsh && m.dsh.bundle && m.dsh.bundle.patch)
  } catch {
    return false
  }
}

function writeProfileManifest(profileDir, manifest) {
  writeFileSync(manifestPathOf(profileDir), JSON.stringify(manifest, null, 2) + '\n', 'utf8')
}

/** Reconcile dsh.profile.bundles against the installed dependencies, mirroring
 *  the `dsh plugin` CLI: bundle-declaring deps join the layer stack, removed or
 *  bundle-less deps leave it. */
function reconcilePlugins(profileDir, beforeDeps) {
  const manifest = readProfileManifest(profileDir)
  const afterDeps = Object.keys(manifest.dependencies || {})
  const plugins = Array.isArray(manifest.dsh?.profile?.bundles) ? [...manifest.dsh.profile.bundles] : []
  let changed = false
  for (const pkg of afterDeps) {
    if (exportsBundlePatch(profileDir, pkg) && !plugins.includes(pkg)) { plugins.push(pkg); changed = true }
  }
  const depSet = new Set(afterDeps)
  for (const pkg of [...plugins]) {
    const wasDep = beforeDeps.has(pkg) || depSet.has(pkg)
    const stillBundle = depSet.has(pkg) && exportsBundlePatch(profileDir, pkg)
    if (wasDep && !stillBundle) { plugins.splice(plugins.indexOf(pkg), 1); changed = true }
  }
  if (!changed) return false
  manifest.dsh = { ...manifest.dsh, profile: { ...manifest.dsh?.profile, bundles: plugins } }
  writeProfileManifest(profileDir, manifest)
  return true
}

/** Run pnpm with the given args in the profile dir. Resolves exit code/output. */
function runPnpm(args, cwd) {
  return new Promise((resolvePromise) => {
    const child = spawn('pnpm', args, { cwd, stdio: ['ignore', 'pipe', 'pipe'], shell: process.platform === 'win32' })
    let out = ''
    let err = ''
    child.stdout.on('data', (d) => { out += d.toString() })
    child.stderr.on('data', (d) => { err += d.toString() })
    child.on('error', (e) => resolvePromise({ ok: false, error: 'pnpm not available: ' + e.message, out, err }))
    child.on('close', (code) => {
      if (code === 0) resolvePromise({ ok: true, out, err })
      else resolvePromise({ ok: false, error: err.trim() || `pnpm exited ${code}`, out, err })
    })
  })
}

/* ------------------------------------------------------------------ *
 * Plugin entry
 * ------------------------------------------------------------------ */
export const name = 'dsh-skill-manager-huahai'
export const inject = ['webServer', 'loader']

export function apply(ctx) {
  const register = (path, handler) => {
    ctx.effect(() => ctx.webServer.register({
      kind: 'exact',
      path,
      handler,
    }), `skill-manager-huahai:${path}`)
  }

  /** Loopback-only guard, same as the base plugin. */
  const trusted = (req) => {
    const host = req.headers.host || ''
    return host === 'localhost' || host.startsWith('localhost:')
      || host === '127.0.0.1' || host.startsWith('127.0.0.1:')
      || host === '[::1]' || host.startsWith('[::1]:')
  }

  const json = (res, status, body) => {
    res.writeHead(status, { 'content-type': 'application/json; charset=utf-8' })
    res.end(JSON.stringify(body))
  }

  const readJson = async (req) => {
    const chunks = []
    for await (const chunk of req) chunks.push(chunk)
    const text = Buffer.concat(chunks).toString('utf8')
    if (!text) return {}
    return JSON.parse(text)
  }

  const guard = (req, res) => {
    if (!trusted(req)) { json(res, 403, { error: 'forbidden' }); return false }
    return true
  }

  register(`${API_PREFIX}/list`, async (req, res) => {
    try {
      if (!guard(req, res)) return
      const cfg = loadConfig()
      json(res, 200, { items: await listSources(cfg), autoStartup: cfg.autoStartup })
    } catch (e) { json(res, 500, { error: String(e.message || e) }) }
  })

  register(`${API_PREFIX}/status`, async (req, res) => {
    try {
      if (!guard(req, res)) return
      const u = new URL(req.url, 'http://localhost')
      const nameArg = u.searchParams.get('name')
      const cfg = loadConfig()
      const src = cfg.sources.find((s) => s.name === nameArg)
      if (!src) return json(res, 404, { error: `技能源 "${nameArg}" 未配置` })
      json(res, 200, { name: src.name, ref: src.ref, url: src.url, auto: !!src.auto, ...(await statusOf(src)) })
    } catch (e) { json(res, 500, { error: String(e.message || e) }) }
  })

  register(`${API_PREFIX}/log`, async (req, res) => {
    try {
      if (!guard(req, res)) return
      json(res, 200, { log: loadConfig().log })
    } catch (e) { json(res, 500, { error: String(e.message || e) }) }
  })

  register(`${API_PREFIX}/auto`, async (req, res) => {
    try {
      if (!guard(req, res)) return
      const body = await readJson(req)
      const cfg = loadConfig()
      cfg.autoStartup = body.autoStartup !== false
      saveConfig(cfg)
      json(res, 200, { ok: true, autoStartup: cfg.autoStartup })
    } catch (e) { json(res, 500, { error: String(e.message || e) }) }
  })

  register(`${API_PREFIX}/update`, async (req, res) => {
    try {
      if (!guard(req, res)) return
      const body = await readJson(req)
      const cfg = loadConfig()
      const src = cfg.sources.find((s) => s.name === body.name)
      if (!src) return json(res, 404, { error: `技能源 "${body.name}" 未配置` })
      const result = await updateSource(src, cfg)
      saveConfig(cfg)
      json(res, 200, { ok: true, ...result })
    } catch (e) { json(res, 500, { error: String(e.message || e) }) }
  })

  register(`${API_PREFIX}/update-all`, async (req, res) => {
    try {
      if (!guard(req, res)) return
      const cfg = loadConfig()
      const targets = cfg.sources.filter((s) => s.auto)
      let updated = 0
      const failures = []
      for (const src of targets) {
        try { const r = await updateSource(src, cfg); if (r.updated) updated++ }
        catch (e) { failures.push(`${src.name}: ${e.message || e}`); addLog(cfg, `${src.name} 更新失败：${e.message || e}`, 'warn') }
      }
      saveConfig(cfg)
      json(res, 200, { ok: true, updated, failures })
    } catch (e) { json(res, 500, { error: String(e.message || e) }) }
  })

  register(`${API_PREFIX}/reset`, async (req, res) => {
    try {
      if (!guard(req, res)) return
      const body = await readJson(req)
      const cfg = loadConfig()
      const src = cfg.sources.find((s) => s.name === body.name)
      if (!src) return json(res, 404, { error: `技能源 "${body.name}" 未配置` })
      const result = await resetSource(src, cfg)
      saveConfig(cfg)
      json(res, 200, { ok: true, ...result })
    } catch (e) { json(res, 500, { error: String(e.message || e) }) }
  })

  register(`${API_PREFIX}/install`, async (req, res) => {
    try {
      if (!guard(req, res)) return
      const body = await readJson(req)
      const nameArg = (body.name || '').trim()
      const url = (body.url || '').trim()
      const ref = (body.ref || '').trim() || 'main'
      if (!NAME_RE.test(nameArg)) {
        return json(res, 400, { error: '技能名称必须为小写 kebab-case（如 my-skill）' })
      }
      if (!/^https?:\/\/.+/.test(url)) {
        return json(res, 400, { error: '仓库 URL 需为 https:// 或 http:// 形式' })
      }
      if (existsSync(destOf({ name: nameArg }))) {
        return json(res, 409, { error: `目标已存在：${destOf({ name: nameArg })}` })
      }
      // Pre-validate reachability before touching anything.
      let remoteHead
      try { remoteHead = await validateRemote(url, ref) }
      catch (e) { return json(res, 400, { error: `校验失败：${e.message || e}` }) }

      const cfg = loadConfig()
      const src = { name: nameArg, url, ref, auto: body.auto !== false }
      await installSource(src)
      if (!cfg.sources.some((s) => s.name === nameArg)) cfg.sources.push(src)
      addLog(cfg, `已安装 ${nameArg}（${url}）`, 'ok')
      saveConfig(cfg)
      json(res, 200, { ok: true, name: nameArg, remoteHead, path: destOf(src) })
    } catch (e) { json(res, 500, { error: String(e.message || e) }) }
  })

  register(`${API_PREFIX}/uninstall`, async (req, res) => {
    try {
      if (!guard(req, res)) return
      const body = await readJson(req)
      const cfg = loadConfig()
      const idx = cfg.sources.findIndex((s) => s.name === body.name)
      if (idx === -1) return json(res, 404, { error: `技能源 "${body.name}" 未配置` })
      const src = cfg.sources[idx]
      const dest = destOf(src)
      // Safety: only remove a path under the user skill root.
      if (!dest.startsWith(USER_SKILL_ROOT + sep) && dest !== USER_SKILL_ROOT) {
        return json(res, 403, { error: '目标不在用户技能目录内' })
      }
      if (existsSync(join(dest, '.git'))) {
        rmSync(dest, { recursive: true, force: true })
      }
      cfg.sources.splice(idx, 1)
      addLog(cfg, `已卸载 ${body.name}`, '')
      saveConfig(cfg)
      json(res, 200, { ok: true })
    } catch (e) { json(res, 500, { error: String(e.message || e) }) }
  })

  /* ---- plugin management (DSH Cordis plugins in the managed profile) ---- */

  register(`${API_PREFIX}/plugins/list`, async (req, res) => {
    try {
      if (!guard(req, res)) return
      const cfg = loadConfig()
      const profileDir = profileDirOf(cfg.profile)

      // profile manifest: explicit dependencies = plugins the USER installed.
      // DSH template bundles (@deepseek-ai/dsh-base, dsh-web-app, ...) are NOT
      // in dependencies, so they are excluded from management automatically.
      const manifest = readProfileManifest(profileDir)
      const declared = Object.keys(manifest.dependencies || {})
      const declaredSet = new Set(declared)
      const bundles = Array.isArray(manifest.dsh?.profile?.bundles) ? manifest.dsh.profile.bundles : []

      // live loader entries, but only those that map to a user-installed dep
      const live = []
      try {
        for (const entry of ctx.loader.entries()) {
          if (entry.options.group) continue
          const moduleName = entry.options.name || ''
          // only expose plugins the user explicitly installed into this profile
          if (!declaredSet.has(moduleName)) continue
          live.push({
            id: entry.id,
            moduleName,
            enabled: !entry.disabled,
            fiberPhase: entry.fiber === void 0 ? null : FIBER_PHASE[entry.fiber.state],
          })
        }
      } catch (e) { /* loader may be absent in some hosts */ }

      // user bundle layer = bundles declared by the user; system layer = the rest
      const userBundles = bundles.filter((b) => declaredSet.has(b))
      const systemCount = bundles.length - userBundles.length

      json(res, 200, {
        profile: cfg.profile,
        profileDir,
        // user-installed plugins that have a manifest declaration
        declared,
        // user-installed plugins actually mounted right now
        live,
        // which of the declared deps also join the profile bundle layer
        userBundles,
        // count of DSH system/template plugins (not user-managed, hidden)
        systemCount,
      })
    } catch (e) { json(res, 500, { error: String(e.message || e) }) }
  })

  register(`${API_PREFIX}/plugins/install`, async (req, res) => {
    try {
      if (!guard(req, res)) return
      const body = await readJson(req)
      const spec = (body.spec || '').trim()
      if (!spec) return json(res, 400, { error: '缺少要安装的包名/spec（如 dsh-skills-manage 或 https://github.com/x/y.git）' })
      const cfg = loadConfig()
      const profileDir = profileDirOf(cfg.profile)
      if (!existsSync(manifestPathOf(profileDir))) {
        return json(res, 400, { error: `profile "${cfg.profile}" 不存在：${profileDir}` })
      }
      const before = readProfileManifest(profileDir)
      const beforeDeps = new Set(Object.keys(before.dependencies || {}))
      const anchor = /^\.{1,2}(?:[\\/].*)?$/.test(spec) ? join(process.cwd(), spec) : spec
      const result = await runPnpm(['add', anchor], profileDir)
      if (!result.ok) return json(res, 500, { error: result.error || 'pnpm add 失败' })
      reconcilePlugins(profileDir, beforeDeps)
      addLog(cfg, `已安装插件 ${spec}（重启 DSH 后生效）`, 'ok')
      saveConfig(cfg)
      json(res, 200, { ok: true, spec, restartNeeded: true })
    } catch (e) { json(res, 500, { error: String(e.message || e) }) }
  })

  register(`${API_PREFIX}/plugins/remove`, async (req, res) => {
    try {
      if (!guard(req, res)) return
      const body = await readJson(req)
      const pkg = (body.name || '').trim()
      if (!pkg) return json(res, 400, { error: '缺少要移除的包名' })
      const cfg = loadConfig()
      const profileDir = profileDirOf(cfg.profile)
      const before = readProfileManifest(profileDir)
      const beforeDeps = new Set(Object.keys(before.dependencies || {}))
      const result = await runPnpm(['remove', pkg], profileDir)
      if (!result.ok) return json(res, 500, { error: result.error || 'pnpm remove 失败' })
      reconcilePlugins(profileDir, beforeDeps)
      addLog(cfg, `已移除插件 ${pkg}（重启 DSH 后生效）`, 'warn')
      saveConfig(cfg)
      json(res, 200, { ok: true, name: pkg, restartNeeded: true })
    } catch (e) { json(res, 500, { error: String(e.message || e) }) }
  })

  // Startup auto-check: run async, never block boot.
  const cfg = loadConfig()
  if (cfg.autoStartup) {
    // small delay so the tree settles; failures are logged, not thrown
    setTimeout(() => { runStartupCheck(cfg).catch((e) => console.error('[skill-manager-huahai] startup check:', e)) }, 1500)
  }
}
