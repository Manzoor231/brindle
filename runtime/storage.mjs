import { Worker, parentPort, workerData } from 'node:worker_threads'
import { constants } from 'node:fs'
import { mkdir, open, rename, unlink, lstat } from 'node:fs/promises'
import { join, resolve } from 'node:path'
import { createHash, randomUUID, timingSafeEqual } from 'node:crypto'
import { Failure, fail } from './value.mjs'

const fileLimit = 1024 * 1024
const roots = {
  files: resolve(process.env.BRIN_FILES || '.brindle/files'),
  data: resolve(process.env.BRIN_DATA || '.brindle/data')
}

async function safePath(root, name) {
  if (!/^[A-Za-z0-9][A-Za-z0-9._-]{0,126}$/.test(name)) fail('invalid','Invalid file name')
  try {
    await mkdir(root, {recursive:true, mode:0o700})
    if (!(await lstat(root)).isDirectory()) fail('io','Expected a directory')
  } catch { fail('io','Storage directory unavailable') }
  return join(root, name)
}

async function readFile(name) {
  const path = await safePath(roots.files, name)
  let file
  try {
    file = await open(path, constants.O_RDONLY | constants.O_NOFOLLOW | constants.O_NONBLOCK)
    const stat = await file.stat()
    if (!stat.isFile() || stat.nlink !== 1) fail('invalid', 'Not an ordinary file')
    if (stat.size > fileLimit) fail('too_large','File limit exceeded')
    const bytes = Buffer.alloc(stat.size)
    let offset = 0
    while (offset < stat.size) {
      const result = await file.read(bytes, offset, stat.size - offset)
      if (!result.bytesRead) break
      offset += result.bytesRead
    }
    return new TextDecoder('utf-8', { fatal:true }).decode(bytes.subarray(0,offset))
  } catch (e) {
    if (e instanceof Failure) throw e
    if (e.code === 'ENOENT') fail('missing','File not found')
    fail('io','Cannot read text file')
  } finally { await file?.close().catch(() => {}) }
}

async function writeFile(name, data) {
  if (Buffer.byteLength(data) > fileLimit) fail('too_large','File limit exceeded')
  const target = await safePath(roots.files, name)
  const temp = join(roots.files, '.' + randomUUID())
  let file
  try {
    file = await open(temp, 'wx', 0o600)
    await file.writeFile(data, 'utf8')
    await file.sync()
    await file.close()
    await rename(temp, target)
  } catch {
    if (file) { await file.close().catch(() => {}); await unlink(temp).catch(() => {}) }
    fail('io','Cannot save text file')
  }
}

// DatabaseSync is synchronous. Each connection owns a worker, so a busy
// SQLite connection never executes a query on the HTTP event loop.
export async function databaseWorker() {
  const { DatabaseSync } = await import('node:sqlite')
  const db = new DatabaseSync(workerData.path, {
    allowExtension: false, enableForeignKeyConstraints:true,
    enableDoubleQuotedStringLiterals:false, timeout:3000
  })
  db.exec('PRAGMA trusted_schema = OFF; PRAGMA journal_mode = WAL; PRAGMA synchronous = NORMAL')
  parentPort.on('message', ({id, op, sql, args}) => {
    try {
      let value
      switch (op) {
        case 'close': db.close(); break
        case 'script': db.exec(sql); break
        case 'run': value = db.prepare(sql).run(...args).changes; break
        case 'rows': {
          const rows = []
          let total = 0
          for (const row of db.prepare(sql).iterate(...args)) {
            const json = JSON.stringify(row)
            total += Buffer.byteLength(json) + 1
            if (rows.length >= 10000 || total > 4 * fileLimit) throw new RangeError('query result limit')
            rows.push(json)
          }
          value = '[' + rows.join(',') + ']'
          break
        }
        default: throw Error('Unsupported request')
      }
      parentPort.postMessage({id, value})
      if (op === 'close') parentPort.close()
    } catch (err) {
      const constraint = (err.errcode & 255) === 19
      const busy = (err.errcode & 255) === 5 || (err.errcode & 255) === 6
      parentPort.postMessage({id, error:constraint ? 'conflict' : busy ? 'busy' : 'database'})
    }
  })
  parentPort.postMessage({id:0})
}

const connections = new Set()
class Connection {
  constructor(path) {
    this.worker = new Worker(new URL(import.meta.url), {workerData:{brindleSql:true, path}})
    this.pending = new Map()
    this.id = 0
    this.closed = false
    this.ready = new Promise((resolve,reject) => this.pending.set(0,{resolve,reject}))
    this.worker.on('message', ({id,value,error}) => {
      const item = this.pending.get(id)
      if (!item) return
      this.pending.delete(id)
      if (error) item.reject(new Failure(error, 'Database operation failed'))
      else item.resolve(value)
    })
    const stop = () => {
      this.closed = true
      connections.delete(this)
      for (const p of this.pending.values()) p.reject(new Failure('database','Connection closed'))
      this.pending.clear()
    }
    this.worker.on('error', stop)
    this.worker.on('exit', stop)
    connections.add(this)
  }
  async request(op, sql = '', args = []) {
    if (this.closed) fail('closed', 'Closed database')
    if (this.pending.size >= 256) fail('busy', 'Too many queued queries')
    const id = ++this.id
    if (op === 'close') this.closed = true
    return new Promise((resolve,reject) => {
      this.pending.set(id,{resolve,reject})
      this.worker.postMessage({id,op,sql,args})
    })
  }
}

async function openDb(name) {
  const path = name === ':memory:' ? name : await safePath(roots.data, name)
  if (path !== ':memory:') {
    try {
      const f = await lstat(path)
      if (!f.isFile() || f.nlink !== 1) fail('database','Invalid database path')
    } catch (err) {
      if (err.code !== 'ENOENT') fail('database','Database unavailable')
    }
  }
  if (connections.size >= 16) fail('busy','Too many database connections')
  const conn = new Connection(path)
  await conn.ready
  return conn
}

export async function disposeDatabases() {
  await Promise.allSettled([...connections].map(c => c.worker.terminate()))
}

function hash(s) { return createHash('sha256').update(s).digest() }
export const storage = {
  'io.setting': (key, fallback) => /^BRIN_(HOST|PORT|LOG|MODE|DB|POOL|ORIGIN)$/.test(key) ? process.env[key] ?? fallback : fallback,
  'io.secret_matches': (key, candidate) => {
    if (!/^BRIN_TOKEN_[A-Z0-9_]+$/.test(key)) return false
    const secret = process.env[key]
    if (!secret || Buffer.byteLength(secret) < 24 || Buffer.byteLength(candidate) > 1024) return false
    return timingSafeEqual(hash(secret), hash(candidate))
  },
  'io.log': line => { process.stderr.write(line + '\n') },
  'io.checksum': text => hash(text).toString('hex'),
  'io.read_file': readFile,
  'io.write_file': writeFile,
  'io.open_db': openDb,
  'io.close_db': db => db.request('close'),
  'io.sql_script': (db, sql) => db.request('script',sql),
  'io.sql_run': (db, sql, args) => db.request('run',sql,args),
  'io.sql_rows': (db, sql, args) => db.request('rows',sql,args)
}
