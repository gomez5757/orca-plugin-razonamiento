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
