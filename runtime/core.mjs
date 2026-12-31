import { Failure, fail, codecs } from './value.mjs'
import { setTimeout as delay } from 'node:timers/promises'

// Bounded FIFO with backpressure. Close rejects blocked writers, allows
// committed values to drain, and releases every waiting reader.
class Channel {
  constructor(capacity) {
    if (capacity < 1 || capacity > 65536) fail('range', 'Channel capacity must be 1..65536')
    this.capacity = capacity
    this.values = []
    this.readers = []
    this.writers = []
    this.closed = false
  }
  async send(value) {
    if (this.closed) fail('closed', 'Channel is closed')
    if (this.readers.length) { this.readers.shift().resolve(value); return }
    if (this.values.length < this.capacity) { this.values.push(value); return }
    if (this.writers.length >= 4096) fail('busy', 'Too many channel writers')
    return new Promise((resolve, reject) => this.writers.push({ value, resolve, reject }))
  }
  async receive() {
    if (this.values.length) {
      const item = this.values.shift()
      if (this.writers.length) {
        const writer = this.writers.shift()
        this.values.push(writer.value)
        writer.resolve()
      }
      return item
    }
    if (this.closed) fail('closed', 'Channel is closed')
    if (this.readers.length >= 4096) fail('busy', 'Too many channel readers')
    return new Promise((resolve, reject) => this.readers.push({ resolve, reject }))
  }
  close() {
    this.closed = true
    for (const waiter of [...this.readers, ...this.writers]) waiter.reject(new Failure('closed', 'Channel is closed'))
    this.writers.length = this.readers.length = 0
  }
}

async function runTests(tests) {
  const results = []
  for (const [name, fn] of tests) {
    try {
      await fn()
      results.push({ name, ok: true })
    } catch (err) {
      results.push({ name, ok: false, code: err.code ?? 'trap', message: err.message, stack: err.stack })
    }
  }
  const passed = results.filter(r => r.ok).length
  const ok = passed === results.length && passed > 0
  process.stdout.write(JSON.stringify({ kind: 'tests', ok, passed, total: results.length, results }) + '\n')
  if (!ok) process.exitCode = 1
}

export function core(defs) {
  return {
    ...codecs(defs),
    int(n) {
      const value = Math.trunc(n)
      if (!Number.isSafeInteger(value)) throw new RangeError('Int overflow or division by zero')
      return value
    },
    failure: e => new Failure(e.code, e.message),
    caught(e) {
      if (!(e instanceof Failure)) throw e
      return { code: e.code, message: e.message }
    },
    assert(ok, location) {
      if (!ok) throw new Error('assertion failed at ' + location)
    },
    async all(tasks) {
      const settled = await Promise.allSettled(tasks.map(run => run()))
      const bad = settled.find(item => item.status === 'rejected')
      if (bad) throw bad.reason
      return settled.map(item => item.value)
    },
    tests: runTests,
    'core.print': s => { process.stdout.write(s + '\n') },
    'core.show': String,
    'core.parse_int': s => {
      if (!/^-?(0|[1-9][0-9]*)$/.test(s) || !Number.isSafeInteger(Number(s)))
        fail('invalid', 'Expected a decimal integer')
      return Number(s)
    },
    'core.length': s => [...s].length,
    'core.bytes': s => Buffer.byteLength(s),
    'core.trim': s => s.trim(),
    'core.lower': s => s.toLowerCase(),
    'core.upper': s => s.toUpperCase(),
    'core.starts': (s, part) => s.startsWith(part),
    'core.ends': (s, part) => s.endsWith(part),
    'core.contains': (s, part) => s.includes(part),
    'core.split': (s, separator) => separator ? s.split(separator) : [...s],
    'core.join': (parts, separator) => parts.join(separator),
    'core.slice': (s, start, end) => {
      const chars = [...s]
      if (start < 0 || end < start || end > chars.length) fail('range', 'Invalid slice')
      return chars.slice(start, end).join('')
    },
    'core.size': (_, xs) => xs.length,
    'core.at': (_, xs, i) => {
      if (i < 0 || i >= xs.length) fail('range', 'List index out of bounds')
      return xs[i]
    },
    'core.append': (_, xs, value) => [...xs, value],
    'core.concat': (_, xs, ys) => xs.concat(ys),
    'core.builder': () => [],
    'core.push': (_, items, value) => { items.push(value) },
    'core.snapshot': (_, items) => items.slice(),
    'core.table': () => new Map(),
    'core.put': (_, m, k, v) => { m.set(k, v) },
    'core.remove': (_, m, k) => { m.delete(k) },
    'core.has': (_, m, k) => m.has(k),
    'core.lookup': (_, m, k) => {
      if (!m.has(k)) fail('missing', 'Key not found')
      return m.get(k)
    },
    'core.keys': (_, m) => [...m.keys()],
    'core.count': (_, m) => m.size,
    'core.now_ms': Date.now,
    'core.sleep': async ms => {
      if (ms < 0 || ms > 2147483647) fail('range', 'Invalid timeout')
      await delay(ms)
    },
    'core.channel': (_, capacity) => new Channel(capacity),
    'core.send': (_, ch, value) => ch.send(value),
    'core.receive': (_, ch) => ch.receive(),
    'core.close': (_, ch) => ch.close()
  }
}
