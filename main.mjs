// Tracks the active tab of the focused Orca workspace (Claude, Antigravity, Codex, etc.).
// Optionally reads an external Claude Code terminal mod directory if configured or present.
import { createHash, randomUUID } from 'node:crypto'
import { existsSync, readdirSync, readFileSync, statSync, unlinkSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { homedir } from 'node:os'
import { basename, dirname, join } from 'node:path'

const require = createRequire(import.meta.url)

const DEFAULT_MOD_DIR = join(homedir(), '.claude', 'razonamiento-orca')
const DAY = 24 * 60 * 60 * 1000
const WEEK = 7 * DAY
const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
const norm = (p) => String(p ?? '').replace(/\\/g, '/').replace(/\/+$/, '').toLowerCase()

function resolveOrcaDataDir() {
  if (process.env.ORCA_USER_DATA_PATH) return process.env.ORCA_USER_DATA_PATH
  if (process.platform === 'win32') {
    const appData = process.env.APPDATA || join(homedir(), 'AppData', 'Roaming')
    return join(appData, 'orca')
  }
  if (process.platform === 'darwin') {
    return join(homedir(), 'Library', 'Application Support', 'orca')
  }
  const xdg = process.env.XDG_CONFIG_HOME || join(homedir(), '.config')
  return join(xdg, 'orca')
}

function runtimeClientCandidates() {
  const rel = join('resources', 'app.asar.unpacked', 'out', 'cli', 'runtime', 'client.js')
  const macRel = join('Resources', 'app.asar.unpacked', 'out', 'cli', 'runtime', 'client.js')
  const execDir = dirname(process.execPath)
  const list = [join(execDir, rel), join(execDir, '..', macRel)]
  if (process.platform === 'win32') {
    const localAppData = process.env.LOCALAPPDATA || join(homedir(), 'AppData', 'Local')
    list.push(join(localAppData, 'Programs', 'orca', rel))
  } else if (process.platform === 'darwin') {
    list.push(
      join('/Applications/Orca.app/Contents', macRel),
      join(homedir(), 'Applications', 'Orca.app', 'Contents', macRel),
    )
  } else {
    list.push(
      join('/opt/Orca', rel),
      join('/opt/orca', rel),
      join('/usr/lib/orca', rel),
      join('/usr/share/orca', rel),
    )
  }
  return list
}

function resolveModDir(configured) {
  const raw = typeof configured === 'string' ? configured.trim() : ''
  if (raw) {
    if (raw === '~') return homedir()
    if (raw.startsWith('~/') || raw.startsWith('~\\')) return join(homedir(), raw.slice(2))
    return raw
  }
  return DEFAULT_MOD_DIR
}

let modDir = DEFAULT_MOD_DIR

function modDirAvailable() {
  return Boolean(modDir) && existsSync(modDir)
}

function stamp(ms) {
  const d = new Date(ms)
  return `${DAYS[d.getDay()]} ${d.getDate()}, ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`
}

function projectWeekly(weekly, at) {
  const pct = weekly?.usedPercent
  if (typeof pct !== 'number' || !Number.isFinite(pct)) return null
  const reset = typeof weekly.resetsAt === 'number' ? weekly.resetsAt : Date.parse(weekly.resetsAt ?? '')
  if (!Number.isFinite(reset)) return { week: pct }
  const winMs =
    typeof weekly.windowMinutes === 'number' && weekly.windowMinutes > 0 ? weekly.windowMinutes * 60 * 1000 : WEEK
  const elapsed = winMs - (reset - at)
  const out = {}
  if (elapsed > 60 * 60 * 1000 && elapsed <= winMs) {
    out.week = Math.round((pct * winMs) / elapsed)
  }
  if (pct >= 100) {
    out.ends = `Usage limit until ${stamp(reset)}`
  } else if (out.week !== undefined && out.week > 100 && pct > 0) {
    out.ends = `Limit ${stamp(at + ((100 - pct) * elapsed) / pct)}`
  }
  return out
}

// id -> { id, cwd, at, usage, rev, epoch, mtime, blocks: [{ id, text, isDone, isPrompt, isAction, r }] }
const sessions = new Map()

function scanModFiles() {
  if (!modDirAvailable()) return
  let names
  try {
    names = readdirSync(modDir)
  } catch {
    return
  }
  for (const name of names) {
    if (!name.endsWith('.json')) continue
    const path = join(modDir, name)
    let mtime
    try {
      mtime = statSync(path).mtimeMs
    } catch {
      continue
    }
    const id = name.slice(0, -5)
    const known = sessions.get(id)
    if (known && known.mtime === mtime) continue
    let data
    try {
      data = JSON.parse(readFileSync(path, 'utf8'))
    } catch {
      // Caught mid-write: the next pass reads it whole.
      continue
    }
    const s = known ?? { id, cwd: data.cwd, at: 0, usage: {}, rev: 0, epoch: 1, mtime: 0, blocks: [] }
    s.mtime = mtime
    s.cwd = data.cwd
    s.at = data.at ?? mtime
    const rev = Math.max(Date.now(), s.rev + 1)
    let changed = false
    if (JSON.stringify(data.usage ?? {}) !== JSON.stringify(s.usage)) {
      s.usage = data.usage ?? {}
      changed = true
    }
    const byId = new Map(s.blocks.map((b) => [b.id, b]))
    for (const b of data.blocks ?? []) {
      const old = byId.get(b.id)
      if (!old) {
        s.blocks.push({ ...b, r: rev })
        changed = true
      } else if (old.text !== b.text || old.isDone !== b.isDone) {
        Object.assign(old, b, { r: rev })
        changed = true
      }
    }
    if (s.blocks.length > 400) s.blocks.splice(0, s.blocks.length - 400)
    if (changed) s.rev = rev
    sessions.set(id, s)
  }
}

let rpc = null
let RuntimeClientCtor = null
function orcaRpc() {
  if (!RuntimeClientCtor) {
    const out = runtimeClientCandidates().find((file) => existsSync(file))
    if (!out) throw new Error('orca_runtime_client_not_found')
    RuntimeClientCtor = require(out).RuntimeClient
  }
  if (!rpc) {
    const dataDir = resolveOrcaDataDir()
    rpc = new RuntimeClientCtor(existsSync(dataDir) ? dataDir : undefined, 15000)
  }
  return rpc
}

async function rpcCall(method, params = {}, options) {
  try {
    return (await orcaRpc().call(method, params, options)).result
  } catch (error) {
    // Reset client on transport failures so daemon restarts recover automatically.
    if (!error?.code || /timeout|unavailable|closed|enoent|econn|pipe/i.test(String(error.code) + ' ' + String(error.message))) {
      rpc = null
    }
    throw error
  }
}

function canonicalize(value) {
  if (value === null || typeof value !== 'object') return JSON.stringify(value ?? null)
  if (Array.isArray(value)) return `[${value.map(canonicalize).join(',')}]`
  const entries = Object.entries(value)
    .filter(([, entry]) => entry !== undefined)
    .sort(([left], [right]) => (left < right ? -1 : left > right ? 1 : 0))
  return `{${entries.map(([key, entry]) => `${JSON.stringify(key)}:${canonicalize(entry)}`).join(',')}}`
}

function conversationCommandFingerprint(sessionId, fields) {
  return createHash('sha256')
    .update(canonicalize({ method: 'agentSession.conversationCommand', sessionId, fields }))
    .digest('hex')
}

// orcaSessionId -> { id, title, agent, worktree, cwd, at, working, usage, rev, epoch, clearKey, clearedAt, claudeSid, seen, fetchedAt, usageAt, blocks, isOrcaChat: true }
const chats = new Map()

function upsertChatFromTab(tab, worktree, cwd) {
  const id = tab.sessionId
  if (!id) return null
  let s = chats.get(id)
  if (!s) {
    s = {
      id,
      title: tab.title || 'Chat',
      agent: tab.agent || '',
      worktree,
      cwd,
      at: 0,
      working: false,
      usage: {},
      rev: 0,
      epoch: 1,
      clearKey: '',
      clearedAt: 0,
      claudeSid: null,
      fence: null,
      supportsCompact: null,
      supportsClear: null,
      optionsAt: 0,
      seen: -1,
      fetchedAt: 0,
      usageAt: 0,
      blocks: [],
      isOrcaChat: true,
    }
    chats.set(id, s)
  }
  const nextAgent = tab.agent || s.agent || ''
  if (nextAgent !== s.agent) {
    s.agent = nextAgent
    s.supportsCompact = null
    s.supportsClear = null
    s.optionsAt = 0
  }
  s.title = tab.title || s.title || 'Chat'
  s.worktree = worktree
  if (cwd) s.cwd = cwd
  s.working = tab.chatStatus?.state === 'working'
  const updatedAt = tab.chatStatus?.updatedAt ?? 0
  if (updatedAt > s.at) s.at = updatedAt
  return s
}

const textOf = (body) =>
  (body.blocks ?? [])
    .filter((b) => b.type === 'text')
    .map((b) => b.text)
    .join('\n')
    .trim()

function actionOf(body) {
  const input = body.input ?? {}
  let what = input.file_path ?? input.path ?? input.command ?? input.query ?? ''
  what = (Array.isArray(what) ? what.join(' ') : String(what))
    // Strip common shell executable wrappers so only the inner command is shown.
    .replace(/^"?[A-Za-z]:[\\/][^"]*?\.exe"?\s+(-NoProfile\s+)?(-Command\s+)?/i, '')
    .replace(/^(?:\/(?:usr\/)?bin\/)?(?:ba|z|da)?sh\s+-[a-z]*c\s+/i, '')
  return `${body.name ?? 'tool'} ${what.replace(/\s+/g, ' ').slice(0, 90)}`.trim()
}

function isContextClearedItem(item) {
  const body = item?.body
  return body?.kind === 'status' && (body.presentation === 'context-cleared' || !!body.contextClear)
}

function isCompactionItem(item) {
  const body = item?.body
  return body?.kind === 'status' && body.presentation === 'compaction'
}

function extractContextUsage(items) {
  let compactedTokens = null
  for (let i = items.length - 1; i >= 0; i--) {
    if (compactedTokens === null && isCompactionItem(items[i])) {
      const after = items[i]?.body?.compaction?.tokensAfter
      if (typeof after === 'number' && Number.isFinite(after) && after > 0) {
        compactedTokens = after
      }
      continue
    }
    const cu = items[i]?.body?.contextUsage
    const used = cu?.used
    if (!used) continue
    if (compactedTokens !== null) {
      const win = cu.window?.tokens
      const ctx = win ? Math.round((compactedTokens / win) * 100) : undefined
      return { ctx, tokens: compactedTokens }
    }
    if (used.usedTokens !== undefined || used.percentage !== undefined) {
      return { ctx: used.percentage, tokens: used.usedTokens }
    }
    if (used.usage) {
      const u = used.usage
      const tokens =
        (u.inputTokens ?? 0) +
        (u.cacheReadInputTokens ?? 0) +
        (u.cacheCreationInputTokens ?? 0) +
        (u.outputTokens ?? 0)
      if (tokens > 0) {
        const win = cu.window?.tokens
        const ctx = win ? Math.round((tokens / win) * 100) : undefined
        return { ctx, tokens }
      }
    }
  }
  if (compactedTokens !== null) {
    return { ctx: undefined, tokens: compactedTokens }
  }
  return null
}

function extractClaudeSid(items) {
  for (let i = items.length - 1; i >= 0; i--) {
    const m = /^claude:([0-9a-f-]{36}):/i.exec(String(items[i]?.itemId ?? ''))
    if (m) return m[1]
  }
  return null
}

// Brings one native Orca chat up to date: reasoning, prompts, actions, context-clear, and usage.
async function refreshChat(s) {
  const now = Date.now()
  const historyDue =
    s.fetchedAt === 0 ||
    s.seen !== s.at ||
    (s.working && now - s.fetchedAt > 650) ||
    now - s.fetchedAt > 1500

  let changed = false
  const rev = Math.max(now, s.rev + 1)

  if (historyDue) {
    s.fetchedAt = now
    s.seen = s.at
    const { page } = await rpcCall('agentSession.history', { sessionId: s.id, direction: 'tail', limit: 200 })
    let items = page?.items ?? []
    const hasSubagents = items.some((item) => item.agentId)
    // Busy subagents fill the tail: page back when it no longer reaches what the panel already has.
    if (hasSubagents && items.length > 0 && items[0].sequence > (s.lastSeq ?? 0)) {
      let older = page
      for (let i = 0; i < 6 && older?.hasOlder && older.window?.nextCursor; i++) {
        if (items.filter((item) => !item.agentId).length >= 100 || items.some(isContextClearedItem)) break
        const params = { sessionId: s.id, direction: 'before', cursor: older.window.nextCursor, limit: 200 }
        older = (await rpcCall('agentSession.history', params)).page
        if (!older?.items?.length) break
        items = [...older.items, ...items]
      }
    }
    if (items.length) s.lastSeq = items[items.length - 1].sequence
    s.working = !!page?.working || s.working
    if (page?.fence !== undefined) s.fence = page.fence

    if (s.agent === 'claude') {
      const claudeSid = extractClaudeSid(items)
      if (claudeSid) s.claudeSid = claudeSid
    }

    let clearIdx = -1
    for (let i = items.length - 1; i >= 0; i--) {
      if (isContextClearedItem(items[i])) {
        clearIdx = i
        break
      }
    }
    // A clear pushed out of the window by subagents still counts.
    const keepClear = clearIdx < 0 && hasSubagents
    const clearKey = clearIdx >= 0 ? String(items[clearIdx].itemId) : keepClear ? s.clearKey : ''
    const clearedAt =
      clearIdx >= 0 ? Number(items[clearIdx].body?.contextClear?.clearedAt ?? 0) : keepClear ? s.clearedAt : 0
    // Only the main agent: subagents have their own panel.
    const activeItems = (clearIdx >= 0 ? items.slice(clearIdx + 1) : items).filter((item) => !item.agentId)

    if (clearKey !== s.clearKey) {
      s.clearKey = clearKey
      s.clearedAt = clearedAt
      s.blocks = []
      s.epoch += 1
      if (s.usage.ctx !== undefined || s.usage.tokens !== undefined) {
        const { ctx, tokens, ...rest } = s.usage
        s.usage = rest
      }
      changed = true
    }

    const byId = new Map(s.blocks.map((b) => [b.id, b]))
    const incoming = []
    activeItems.forEach((item, i) => {
      const body = item.body ?? {}
      let block = null
      if (body.kind === 'message' && body.role === 'reasoning') {
        block = { text: textOf(body), isDone: !(page?.working && i === activeItems.length - 1) }
      } else if (body.kind === 'message' && body.role === 'user') {
        block = { text: textOf(body), isPrompt: true, isDone: true }
      } else if (body.kind === 'tool-call') {
        block = { text: actionOf(body), isAction: true, isDone: true }
      } else if (isCompactionItem(item)) {
        const c = body.compaction
        const detail =
          c?.tokensBefore && c?.tokensAfter
            ? ` (${Math.round(c.tokensBefore / 1000)}k → ${Math.round(c.tokensAfter / 1000)}k)`
            : c?.tokensAfter
              ? ` (${Math.round(c.tokensAfter / 1000)}k)`
              : ''
        block = { text: `Context compacted${detail}`, isAction: true, isDone: true }
      }
      if (!block?.text) return
      block.id = item.itemId
      block.seq = item.sequence
      incoming.push(block)
    })

    if (incoming.length === 0) {
      if (s.blocks.length > 0 && !hasSubagents) {
        s.blocks = []
        s.epoch += 1
        changed = true
      }
    } else {
      // Preserve older prefix blocks if the 200-item tail window simply slid forward.
      const firstId = incoming[0].id
      const anchor = s.blocks.findIndex((b) => b.id === firstId)
      const prefix =
        anchor > 0
          ? s.blocks.slice(0, anchor)
          : anchor === -1 && hasSubagents
            ? s.blocks.filter((b) => b.seq < items[0].sequence)
            : []
      const rebuilt = [...prefix]
      for (const block of incoming) {
        const old = byId.get(block.id)
        if (!old) {
          rebuilt.push({ ...block, r: rev })
          changed = true
        } else if (old.text !== block.text || old.isDone !== block.isDone) {
          Object.assign(old, block, { r: rev })
          rebuilt.push(old)
          changed = true
        } else {
          rebuilt.push(old)
        }
      }
      if (rebuilt.length > 400) rebuilt.splice(0, rebuilt.length - 400)
      // Detect rewind/truncation so the panel resets cleanly instead of keeping stale DOM nodes.
      if (rebuilt.length < s.blocks.length || (anchor === -1 && s.blocks.length > 0 && prefix.length === 0)) {
        s.epoch += 1
        changed = true
      }
      s.blocks = rebuilt
    }

    // Context usage from native agentSession.history; optional external mod fallback for Claude.
    let ctxInfo = extractContextUsage(activeItems)
    if (!ctxInfo && s.agent === 'claude' && s.claudeSid) {
      const mod = sessions.get(s.claudeSid)
      if (mod?.usage && (!s.clearedAt || mod.at >= s.clearedAt)) {
        if (mod.usage.ctx !== undefined || mod.usage.tokens !== undefined) {
          ctxInfo = { ctx: mod.usage.ctx, tokens: mod.usage.tokens }
        }
      }
    }
    if (ctxInfo && (ctxInfo.ctx !== s.usage.ctx || ctxInfo.tokens !== s.usage.tokens)) {
      const { ctx, tokens, ...usage } = s.usage
      if (ctxInfo.ctx !== undefined) usage.ctx = ctxInfo.ctx
      if (ctxInfo.tokens !== undefined) usage.tokens = ctxInfo.tokens
      s.usage = usage
      changed = true
    }
  }

  if (s.optionsAt === 0 || now - s.optionsAt > 30000) {
    s.optionsAt = now
    const opts = await rpcCall('agentSession.options', { sessionId: s.id }).catch(() => null)
    if (opts) {
      const cmds = Array.isArray(opts.conversationCommands) ? opts.conversationCommands : []
      const supportsCompact = cmds.includes('compact')
      const supportsClear = cmds.includes('clear')
      if (supportsCompact !== s.supportsCompact || supportsClear !== s.supportsClear) {
        s.supportsCompact = supportsCompact
        s.supportsClear = supportsClear
        changed = true
      }
    }
  }

  if (now - s.usageAt > 60000) {
    s.usageAt = now
    const acct = await rpcCall('agentSession.accountUsage', { sessionId: s.id }).catch(() => null)
    const weekly = acct?.rateLimits?.weekly
    const refAt =
      typeof acct?.rateLimits?.updatedAt === 'number' && Number.isFinite(acct.rateLimits.updatedAt)
        ? acct.rateLimits.updatedAt
        : now
    let proj = projectWeekly(weekly, refAt)
    // Optional fallback: if Orca has no reading during rate limiting, check the latest saved mod entry.
    if (!proj && s.agent === 'claude' && sessions.size > 0) {
      const saved = [...sessions.values()]
        .filter((m) => now - m.at < DAY && (m.usage.week !== undefined || m.usage.ends))
        .sort((a, b) => b.at - a.at)[0]
      if (saved) proj = { week: saved.usage.week, ends: saved.usage.ends }
    }
    if (proj) {
      if (proj.week !== s.usage.week || proj.ends !== s.usage.ends) {
        const { week: _w, ends: _e, ...rest } = s.usage
        if (proj.week !== undefined) rest.week = proj.week
        if (proj.ends !== undefined) rest.ends = proj.ends
        s.usage = rest
        changed = true
      }
    }
  }

  if (changed) s.rev = rev
}

function clean() {
  if (!modDirAvailable()) return
  try {
    for (const name of readdirSync(modDir)) {
      if (!name.endsWith('.json') && !name.endsWith('.compact')) continue
      const path = join(modDir, name)
      if (Date.now() - statSync(path).mtimeMs > 3 * DAY) unlinkSync(path)
    }
  } catch {
    // Nothing to clean.
  }
}

export default async function activate(orca) {
  async function loadSettings() {
    if (!orca.settings?.get) return
    try {
      const raw = await orca.settings.get()
      const next = resolveModDir(raw?.externalModDir)
      if (next !== modDir) {
        modDir = next
        sessions.clear()
      }
    } catch (error) {
      orca.log(`settings error: ${error?.message ?? error}`)
    }
  }

  await loadSettings()
  clean()

  // Event-driven wakeup for active long-poll `wait` handlers.
  const waiters = new Set()
  function wake() {
    for (const fn of waiters) fn()
    waiters.clear()
  }
  function sleepOrWake(ms, signal) {
    return new Promise((resolve) => {
      if (signal?.aborted) return resolve()
      const done = () => {
        clearTimeout(timer)
        waiters.delete(done)
        signal?.removeEventListener('abort', done)
        resolve()
      }
      const timer = setTimeout(done, ms)
      waiters.add(done)
      signal?.addEventListener('abort', done, { once: true })
    })
  }

  if (orca.settings?.onDidChange) {
    try {
      orca.settings.onDidChange(async () => {
        await loadSettings()
        wake()
      })
    } catch {
      // Optional settings change hook.
    }
  }

  // Workspace/path fallback cache (used for terminal tabs or if window.list has no workspaceKey).
  let hostFocus = { at: 0, workspaceId: null, path: null }
  let wsList = { at: 0, byId: new Map(), all: [] }

  async function readHostWorkspace() {
    if (Date.now() - hostFocus.at < 1000) return hostFocus
    hostFocus.at = Date.now()
    try {
      const context = await orca.host.call('workspace.readContext')
      if (!context) {
        hostFocus = { at: Date.now(), workspaceId: null, path: null }
        return hostFocus
      }
      if (Date.now() - wsList.at > 10000 || (context.workspaceId && !wsList.byId.has(context.workspaceId))) {
        const { workspaces } = await orca.host.call('workspace.list')
        wsList = { at: Date.now(), byId: new Map(workspaces.map((w) => [w.id, w])), all: workspaces }
      }
      const found =
        (context.workspaceId && wsList.byId.get(context.workspaceId)) ||
        wsList.all.find((w) => w.name === context.displayName)
      hostFocus = {
        at: Date.now(),
        workspaceId: context.workspaceId ?? found?.id ?? null,
        path: found?.path ? norm(found.path) : null,
      }
    } catch (error) {
      orca.log(`focus: ${error?.code ?? error}`)
    }
    return hostFocus
  }

  // Live UI state from Orca runtime RPC: exact active workspace + exact active tab.
  let uiCache = { at: 0, data: null, pending: null }
  function invalidateUi() {
    uiCache.at = 0
    hostFocus.at = 0
  }

  async function getUiState() {
    if (uiCache.data && Date.now() - uiCache.at < 250) return uiCache.data
    if (uiCache.pending) return uiCache.pending
    uiCache.pending = (async () => {
      try {
        const [winRes, tabsRes] = await Promise.all([
          rpcCall('window.list', {}),
          rpcCall('session.tabs.listAll', {}),
        ])
        const windows = winRes?.windows ?? []
        const win =
          windows.find((w) => w.focused && w.live) ??
          windows.find((w) => w.windowKey === 'main' && w.live) ??
          windows.find((w) => w.live) ??
          null
        let wsKey = win?.view?.activeWorkspace?.workspaceKey ?? null
        let cwd = null
        if (!wsKey) {
          const hf = await readHostWorkspace()
          wsKey = hf.workspaceId
          cwd = hf.path
        }
        const snapshots = tabsRes?.snapshots ?? []
        const snap = wsKey
          ? snapshots.find((s) => norm(s.worktree) === norm(wsKey)) ?? null
          : null
        const activeGroup = snap ? (snap.tabGroups ?? []).find((g) => g.id === snap.activeGroupId) : null
        const activeTabId = activeGroup?.activeTabId ?? snap?.activeTabId ?? null
        const activeTab = snap
          ? (snap.tabs ?? []).find((t) => t.id === activeTabId) ?? (snap.tabs ?? []).find((t) => t.isActive) ?? null
          : null
        if (!cwd) {
          if (activeTab?.startupCwd) cwd = norm(activeTab.startupCwd)
          else if (wsKey && String(wsKey).includes('::')) cwd = norm(String(wsKey).split('::').slice(1).join('::'))
          else cwd = (await readHostWorkspace()).path
        }
        const data = {
          wsKey: wsKey ?? '',
          cwd,
          snap,
          activeTabId,
          activeTab,
          activeTabKey: `${norm(wsKey)}|${activeTabId ?? ''}`,
        }
        uiCache = { at: Date.now(), data, pending: null }
        return data
      } catch (error) {
        uiCache.pending = null
        orca.log(`uiState: ${error?.code ?? error}`)
        return null
      }
    })()
    return uiCache.pending
  }

  // Subscribe to workspace changes so switching workspaces wakes the panel instantly.
  if (orca.events?.on) {
    try {
      orca.events.on('workspace.changed', () => {
        invalidateUi()
        wake()
      })
    } catch {
      // Optional optimization; polling still covers it.
    }
  }

  // Temporary manual pick from the dropdown; auto-clears whenever the user clicks another tab/workspace.
  let manualPick = null // { forTabKey, sid }
  let lastActiveTabKey = ''

  function canCompactSession(s) {
    if (!s) return false
    if (!s.isOrcaChat) return modDirAvailable() && /^[0-9a-f-]{36}$/.test(String(s.id))
    if (s.supportsCompact === true) return true
    return s.agent === 'claude' && !!s.claudeSid && sessions.has(s.claudeSid) && modDirAvailable()
  }

  function canClearSession(s) {
    if (!s) return false
    return !!s.isOrcaChat && s.supportsClear === true
  }

  async function clearSession(s) {
    if (!s) return { isAsked: false, error: 'No active chat.' }
    if (!s.isOrcaChat) {
      return { isAsked: false, error: 'Clear is only available in native Orca chats.' }
    }
    if (s.supportsClear === null) {
      const opts = await rpcCall('agentSession.options', { sessionId: s.id }).catch(() => null)
      if (opts) {
        const cmds = Array.isArray(opts.conversationCommands) ? opts.conversationCommands : []
        s.supportsClear = cmds.includes('clear')
        s.supportsCompact = cmds.includes('compact')
        s.optionsAt = Date.now()
      }
    }
    if (!s.supportsClear) {
      return { isAsked: false, error: 'This chat does not support /clear.' }
    }
    try {
      const hist = await rpcCall('agentSession.history', { sessionId: s.id, direction: 'tail', limit: 1 })
      const page = hist?.page
      const fence = page?.fence ?? s.fence ?? null
      if (fence !== null) s.fence = fence
      const fields = { command: 'clear' }
      const payload = {
        envelope: {
          sessionId: s.id,
          clientOperationId: `${Date.now()}-${randomUUID().replace(/-/g, '')}`,
          expectedRuntimeFence: fence,
          payloadFingerprint: conversationCommandFingerprint(s.id, fields),
        },
        ...fields,
      }
      const res = await rpcCall('agentSession.conversationCommand', payload, { timeoutMs: 195000 })
      if (res?.ok) {
        const err = res.value?.error
        if (!err) {
          if (typeof res.fence === 'number') s.fence = res.fence
          s.fetchedAt = 0
          wake()
          return { isAsked: true }
        }
        orca.log(`clear value error (${s.agent}): ${err}`)
        return { isAsked: false, error: err }
      }
      const reason = res?.refusal?.message || res?.refusal?.code || 'clear_refused'
      orca.log(`clear refused (${s.agent}): ${reason}`)
      return { isAsked: false, error: reason }
    } catch (error) {
      const msg = error?.message ?? String(error)
      orca.log(`clear rpc error (${s.agent}): ${msg}`)
      return { isAsked: false, error: msg }
    }
  }

  async function compactSession(s) {
    if (!s) return { isAsked: false, error: 'No active chat.' }
    if (!s.isOrcaChat) {
      if (!/^[0-9a-f-]{36}$/.test(String(s.id ?? ''))) {
        return { isAsked: false, error: 'Invalid session ID.' }
      }
      if (!modDirAvailable()) {
        return { isAsked: false, error: 'External mod directory is not available.' }
      }
      writeFileSync(join(modDir, `${s.id}.json.compact`), '')
      return { isAsked: true }
    }

    if (s.supportsCompact === null) {
      const opts = await rpcCall('agentSession.options', { sessionId: s.id }).catch(() => null)
      if (opts) {
        s.supportsCompact = Array.isArray(opts.conversationCommands) && opts.conversationCommands.includes('compact')
        s.optionsAt = Date.now()
      }
    }

    const hasClaudeBridge =
      s.agent === 'claude' &&
      !!s.claudeSid &&
      sessions.has(s.claudeSid) &&
      modDirAvailable() &&
      /^[0-9a-f-]{36}$/.test(String(s.claudeSid))

    if (s.supportsCompact) {
      try {
        const hist = await rpcCall('agentSession.history', { sessionId: s.id, direction: 'tail', limit: 1 })
        const page = hist?.page
        const fence = page?.fence ?? s.fence ?? null
        if (fence !== null) s.fence = fence
        const fields = page?.working ? { command: 'compact', delivery: 'queue-if-active' } : { command: 'compact' }
        const payload = {
          envelope: {
            sessionId: s.id,
            clientOperationId: `${Date.now()}-${randomUUID().replace(/-/g, '')}`,
            expectedRuntimeFence: fence,
            payloadFingerprint: conversationCommandFingerprint(s.id, fields),
          },
          ...fields,
        }
        const res = await rpcCall('agentSession.conversationCommand', payload, { timeoutMs: 195000 })
        if (res?.ok) {
          const err = res.value?.error
          if (!err) {
            s.fetchedAt = 0
            wake()
            return { isAsked: true, queued: !!res.value?.queued }
          }
          orca.log(`compact value error (${s.agent}): ${err}`)
          if (!hasClaudeBridge) return { isAsked: false, error: err }
        } else {
          const reason = res?.refusal?.message || res?.refusal?.code || 'compact_refused'
          orca.log(`compact refused (${s.agent}): ${reason}`)
          if (!hasClaudeBridge) return { isAsked: false, error: reason }
        }
      } catch (error) {
        const msg = error?.message ?? String(error)
        orca.log(`compact rpc error (${s.agent}): ${msg}`)
        if (!hasClaudeBridge) return { isAsked: false, error: msg }
      }
    }

    if (hasClaudeBridge) {
      writeFileSync(join(modDir, `${s.claudeSid}.json.compact`), '')
      return { isAsked: true }
    }

    return { isAsked: false, error: 'This chat does not support compacting.' }
  }

  async function pick() {
    scanModFiles()
    const ui = await getUiState()

    if (!ui || !ui.snap) {
      // Optional fallback if Orca runtime RPC is unavailable and external mod files exist.
      const hf = await readHostWorkspace()
      const here = [...sessions.values()]
        .filter((s) => (hf.path ? norm(s.cwd) === hf.path : true) && Date.now() - s.at < 2 * DAY)
        .sort((a, b) => b.at - a.at)
      const current = (manualPick && here.find((s) => s.id === manualPick.sid)) ?? here[0] ?? null
      return {
        current,
        here: here.slice(0, 12).map((s) => ({
          id: s.id,
          at: s.at,
          agent: 'claude',
          label: (s.blocks.findLast((b) => b.isPrompt)?.text ?? 'Claude (terminal)').slice(0, 60),
        })),
        emptyMsg: ui ? 'No reasoning yet.' : 'Waiting for Orca runtime...',
      }
    }

    lastActiveTabKey = ui.activeTabKey
    if (manualPick && manualPick.forTabKey !== ui.activeTabKey) {
      manualPick = null
    }

    const { snap, activeTab, cwd } = ui
    const orderedIds = (snap.tabGroups ?? []).flatMap((g) => g.tabOrder ?? [])
    const tabsById = new Map((snap.tabs ?? []).map((t) => [t.id, t]))
    const orderedTabs = []
    const seenTabIds = new Set()
    for (const tid of orderedIds) {
      const t = tabsById.get(tid)
      if (t && !seenTabIds.has(t.id)) {
        orderedTabs.push(t)
        seenTabIds.add(t.id)
      }
    }
    for (const t of snap.tabs ?? []) {
      if (!seenTabIds.has(t.id)) orderedTabs.push(t)
    }

    // All native agent-session tabs in this workspace, in their real tab order.
    const workspaceChats = []
    const linkedClaudeSids = new Set()
    for (const t of orderedTabs) {
      if (t.type !== 'agent-session' || !t.sessionId) continue
      const s = upsertChatFromTab(t, snap.worktree, cwd)
      if (!s) continue
      workspaceChats.push(s)
      if (s.claudeSid) linkedClaudeSids.add(s.claudeSid)
    }

    // Optional Claude CLI terminal sessions in this folder (excluding files already linked to a native tab).
    const cliSessions =
      cwd && sessions.size > 0
        ? [...sessions.values()]
            .filter(
              (s) =>
                norm(s.cwd) === cwd &&
                Date.now() - s.at < 2 * DAY &&
                !linkedClaudeSids.has(s.id) &&
                (s.blocks.length > 0 || activeTab?.type === 'terminal'),
            )
            .sort((a, b) => (b.blocks.length > 0) - (a.blocks.length > 0) || b.at - a.at)
        : []

    const allCandidates = [...workspaceChats, ...cliSessions]
    let current = null
    let emptyMsg = 'No reasoning yet.'

    if (manualPick) {
      current = allCandidates.find((s) => s.id === manualPick.sid) ?? null
      if (!current) manualPick = null
    }

    if (!current) {
      if (activeTab?.type === 'agent-session' && activeTab.sessionId) {
        current = chats.get(activeTab.sessionId) ?? upsertChatFromTab(activeTab, snap.worktree, cwd)
      } else if (activeTab?.type === 'terminal') {
        current = cliSessions[0] ?? null
        if (!current) emptyMsg = 'No reasoning in this terminal.'
      } else {
        current = null
        emptyMsg = activeTab ? 'This tab is not an agent chat.' : 'No active chat.'
      }
    }

    if (current?.isOrcaChat) {
      await refreshChat(current).catch((error) => {
        const code = String(error?.code ?? error)
        if (code !== 'agent_session_identity_required') orca.log(`chat: ${code}`)
      })
      if (current.blocks.length === 0) {
        emptyMsg = current.clearKey ? 'Context cleared. No reasoning yet.' : 'No reasoning yet.'
      }
    }

    const here = [
      ...workspaceChats.map((s) => ({
        id: s.id,
        at: s.at,
        agent: s.agent || '',
        label: s.title,
      })),
      ...cliSessions.slice(0, 4).map((s) => ({
        id: s.id,
        at: s.at,
        agent: 'claude',
        label: `Terminal · ${(s.blocks.findLast((b) => b.isPrompt)?.text ?? 'Claude').slice(0, 45)}`,
      })),
    ]

    return { current, here, emptyMsg }
  }

  function answer(current, here, emptyMsg, input) {
    if (!current) {
      return {
        sid: null,
        agent: '',
        epoch: 0,
        rev: 0,
        isFull: true,
        canCompact: false,
        canClear: false,
        emptyMsg,
        blocks: [],
        usage: {},
        sessions: here,
      }
    }
    const isFull =
      input.sid !== current.id || (input.epoch !== undefined && input.epoch !== (current.epoch ?? 1))
    let blocks = (isFull ? current.blocks.slice(-200) : current.blocks.filter((b) => b.r > (input.rev ?? 0))).map(
      ({ r, seq, ...b }) => b,
    )
    // An answer holds at most 1 MiB: keep the newest that fit.
    while (blocks.length > 1 && JSON.stringify(blocks).length > 800000) {
      blocks = blocks.slice(Math.ceil(blocks.length / 4))
    }
    return {
      sid: current.id,
      agent: current.isOrcaChat ? (current.agent || '') : 'claude',
      name: current.title || basename(String(current.cwd ?? '').replace(/\\/g, '/')),
      epoch: current.epoch ?? 1,
      rev: current.rev,
      at: current.at,
      isFull,
      canCompact: canCompactSession(current),
      canClear: canClearSession(current),
      emptyMsg,
      blocks,
      usage: current.usage,
      sessions: here,
    }
  }

  // Instant dropdown switch: sets manualPick for the current tab and wakes any sleeping `wait`.
  orca.panels.handle('select', async (input) => {
    const sid = input?.sid ?? null
    invalidateUi()
    const ui = await getUiState()
    const activeSid = ui?.activeTab?.type === 'agent-session' ? ui.activeTab.sessionId : null
    if (!sid || sid === activeSid) {
      manualPick = null
    } else {
      manualPick = { forTabKey: ui?.activeTabKey ?? lastActiveTabKey, sid }
    }
    wake()
    return { ok: true }
  })

  // Long poll: responds immediately when active tab, epoch, revision, empty state, or tab list changes.
  orca.panels.handle('wait', async (input, { signal }) => {
    const req = input ?? {}
    const until = Date.now() + 20000
    for (;;) {
      const { current, here, emptyMsg } = await pick()
      const curSid = current?.id ?? null
      const curAgent = current ? (current.isOrcaChat ? (current.agent || '') : 'claude') : ''
      const curEpoch = current?.epoch ?? 0
      const curRev = current?.rev ?? 0
      const sessionsKey = here.map((s) => `${s.id}:${s.agent || ''}:${s.label}`).join('|')
      const curCanCompact = canCompactSession(current)
      const curCanClear = canClearSession(current)
      const isBehind =
        curSid !== (req.sid ?? null) ||
        (req.agent !== undefined && curAgent !== req.agent) ||
        (req.epoch !== undefined && curEpoch !== req.epoch) ||
        (current && curRev !== (req.rev ?? 0)) ||
        (req.canCompact !== undefined && curCanCompact !== req.canCompact) ||
        (req.canClear !== undefined && curCanClear !== req.canClear) ||
        (!current && req.emptyMsg !== undefined && emptyMsg !== req.emptyMsg) ||
        (req.sessionsKey !== undefined && sessionsKey !== req.sessionsKey)
      if (isBehind || Date.now() > until || signal?.aborted) {
        return answer(current, here, emptyMsg, req)
      }
      await sleepOrWake(250, signal)
    }
  })

  orca.panels.handle('compact', async (input) => {
    const { current } = await pick()
    const target =
      (input?.sid && (chats.get(input.sid) ?? sessions.get(input.sid))) || current
    return await compactSession(target)
  })

  orca.panels.handle('clear', async (input) => {
    const { current } = await pick()
    const target =
      (input?.sid && (chats.get(input.sid) ?? sessions.get(input.sid))) || current
    return await clearSession(target)
  })

  // Mirrors the active tab's usage & compact button in Orca's status bar.
  let shown = ''
  async function status() {
    const { current } = await pick()
    const u = current?.usage ?? {}
    const head = u.ends ?? (u.week !== undefined ? `Usage ${u.week}%` : '')
    const used = [
      u.ctx !== undefined ? `Context ${u.ctx}%` : '',
      u.tokens !== undefined ? `${Math.round(u.tokens / 1000)}k` : '',
    ]
      .filter(Boolean)
      .join(' · ')
    const text = [head, used].filter(Boolean).join(' · ')
    // From 200k tokens in use the context turns red: time to compact.
    const tone = u.tokens >= 200000 ? 'danger' : 'neutral'
    const compactable = canCompactSession(current)
    const next = `${current?.id ?? ''}|${text}|${tone}|${compactable}`
    if (next === shown) return
    shown = next
    await orca.host.call('statusBar.update', { id: 'usage', text: text || 'No usage data', tone, visible: !!current })
    await orca.host.call('statusBar.update', { id: 'compact', visible: compactable })
  }
  if (orca.host.has('statusBar.update')) {
    setInterval(() => void status().catch((error) => orca.log(`status: ${error?.code ?? error}`)), 1000)
  }

  orca.commands.register('compact', async () => {
    const { current } = await pick()
    if (!current) return 'No active chat to compact here.'
    const res = await compactSession(current)
    if (res.isAsked) {
      return res.queued ? 'Compaction queued for the end of this turn...' : 'Compacting chat...'
    }
    return res.error || 'This chat does not support compacting.'
  })
}
