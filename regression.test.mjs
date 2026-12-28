import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { runInNewContext } from 'node:vm'
const source = readFileSync(new URL('./main.mjs', import.meta.url), 'utf8')
const start = source.indexOf('    let busy = false, again = false')
let timer, calls = 0, finish
const env = {
  clearInterval, statusTimer: undefined,
  status: () => { calls++; return new Promise(resolve => { finish = resolve }) },
  setInterval: (fn, delay) => { assert.equal(delay, 3000); timer = fn }
}
runInNewContext(source.slice(start, source.indexOf('\n  }', start)), env)
timer()
timer()
assert.equal(calls, 1)
finish()
await new Promise(resolve => setImmediate(resolve))
assert.equal(calls, 2)
finish()

const context = runInNewContext(source.slice(source.indexOf('function isCompactionItem'),
  source.indexOf('function extractClaudeSid')) + '\nextractContextUsage')
const state = {}
const previous = { observedAt: 1, body: { contextUsage: {
  used: { kind: 'report', capturedAt: 1, usedTokens: 70000, percentage: 23, windowTokens: 300000 }
} } }
const compact = { observedAt: 2, body: { kind: 'status', presentation: 'compaction', compaction: { tokensAfter: 18000 } } }
assert.equal(context([previous, compact], state, [], null).tokens, undefined)
const estimate = { used: { kind: 'estimate', capturedAt: 3, usage: {
  inputTokens: 700, cacheReadInputTokens: 270000, cacheCreationInputTokens: 6000, outputTokens: 5000
} } }
const actual = context([], state, [estimate], null)
assert.equal(actual.tokens, 276700)
assert.equal(actual.ctx, 92)
assert.equal(context([previous, compact], state, [previous.body.contextUsage], null).tokens, 276700)
assert.equal(context([], state, [], { at: 4, tokens: 280000 }).tokens, 280000)
assert.equal(context([], state, [], null).tokens, 276700)
assert.equal(context([], {}, [{ used: { kind: 'percentage', percentage: 45, capturedAt: 5 } }], null).ctx, 45)
assert.equal(context([], state, [{ used: { kind: 'unknown', capturedAt: 5 } }], null).tokens, undefined)
