import { spawnSync } from 'node:child_process'
import { readFileSync, realpathSync, statSync, existsSync, writeFileSync, renameSync,
  lstatSync, mkdirSync, unlinkSync } from 'node:fs'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { createHash, randomUUID } from 'node:crypto'
import { dirname, basename, join, relative, resolve, isAbsolute, sep } from 'node:path'

export const root = fileURLToPath(new URL('../', import.meta.url))
export const lib = join(root, 'lib')
export const digest = s => createHash('sha256').update(s).digest('hex')
export const identifier = s => /^[A-Za-z_][A-Za-z_0-9]*$/.test(s)
export function inside(base, path) {
  const r = relative(base, path)
  return r !== '..' && !r.startsWith('..' + sep) && !isAbsolute(r)
}

export function readText(path, limit = 1048576) {
  const s = statSync(path)
  if (!s.isFile() || s.size > limit) throw Error('Expected a regular file of at most ' + limit + ' bytes: ' + path)
  return new TextDecoder('utf-8', { fatal: true, ignoreBOM: true }).decode(readFileSync(path))
}

export function atomicWrite(file, text, original) {
  const dir = dirname(file)
  mkdirSync(dir, { recursive: true })
  const tmp = join(dir, '.brin-' + randomUUID() + '.tmp')
  const existing = lstatSync(file, { throwIfNoEntry: false })
  if (existing && !existing.isFile()) throw Error('Refusing to overwrite a link or non-file: ' + file)
  try {
    writeFileSync(tmp, text, { flag: 'wx', mode: existing?.mode ?? 0o600 })
    if (original !== undefined && readText(file) !== original) throw Error('The file changed during editing')
    renameSync(tmp, file)
  } finally {
    if (existsSync(tmp)) unlinkSync(tmp)
  }
}

export function compiler(input) {
  const data = JSON.stringify(input)
  if (Buffer.byteLength(data) >= 16 * 1024 * 1024) throw Error('Compiler input exceeds 16 MiB')
  const r = spawnSync(join(root, '.build/brinc'), [], {
    input: data, encoding: 'utf8', maxBuffer: 128 * 1024 * 1024, timeout: 30000
  })
  if (r.error) throw Error('Unable to run the Blood compiler. Run npm run build. ' + r.error.message)
  if (r.status !== 0 && r.status !== 1 || !r.stdout)
    throw Error('Compiler process failed: ' + (r.stderr || r.signal || r.status))
  return JSON.parse(r.stdout)
}

export function readManifest(dir) {
  const file = join(dir, 'brin.json')
  const lockPath = join(dir, 'brin.lock')
  for (const f of [file,lockPath]) {
    if (lstatSync(f, {throwIfNoEntry:false})?.isSymbolicLink()) throw Error('Manifest and lock files cannot be links')
  }
  const manifest = existsSync(file) ? JSON.parse(readText(file, 65536)) : {}
  const lock = existsSync(lockPath) ? JSON.parse(readText(lockPath, 262144)) : { version: 1, modules: {} }
  if (lock.version !== 1 || !lock.modules || typeof lock.modules !== 'object') throw Error('Invalid brin.lock')
  return { manifest, lock, file, lockPath }
}

export function findEntry(input = '.') {
  let path = resolve(input)
  if (statSync(path).isDirectory()) {
    const {manifest} = readManifest(path)
    const entry = manifest.entry ?? 'main.brin'
    if (typeof entry !== 'string' || basename(entry) !== entry || !entry.endsWith('.brin')) throw Error('Invalid project entry')
    path = join(path, entry)
  }
  if (!path.endsWith('.brin')) throw Error('Expected a .brin file or project directory')
  return realpathSync(path)
}

export function moduleFile(dir, name, project) {
  if (!identifier(name)) throw Error('Invalid module name')
  const builtin = join(lib, name + '.brin')
  if (existsSync(builtin)) return { path: builtin, trusted: true }
  if (Object.hasOwn(project.manifest.dependencies ?? {}, name)) {
    const locked = Object.hasOwn(project.lock.modules, name) && project.lock.modules[name]
    if (!locked || locked.source !== project.manifest.dependencies[name]) throw Error('Dependency is not locked: ' + name)
    const path = join(dir, 'vendor', name + '.brin')
    if (!inside(dir, realpathSync(path)) || digest(readText(path)) !== locked.sha256)
      throw Error('Integrity check failed for ' + name)
    return { path, trusted: false, locked:true }
  }
  const path = join(dir, name + '.brin')
  if (!existsSync(path)) return null
  if (!inside(dir, realpathSync(path))) throw Error('Module escapes project directory')
  return { path, trusted: false }
}

// The compiler's own lexer discovers imports. Modules never gain native
// authority from their name or a project manifest.
export function sourcesFor(file, { overlay = new Map(), only = false } = {}) {
  const virtual = resolve(file)
  const entryFile = overlay.has(virtual) && virtual.endsWith('.brin') && !existsSync(virtual)
    ? virtual : findEntry(file)
  const dir = dirname(entryFile)
  const project = readManifest(dir)
  const entry = basename(entryFile, '.brin')
  const known = new Map()
  function add(name, source) {
    if (!source || known.has(name)) return
    const { path, trusted } = source
    const text = (!trusted || dir === lib) && source.locked !== true && overlay.has(path) ? overlay.get(path) : readText(path)
    if (Buffer.byteLength(text)>1048576 || !text.isWellFormed()) throw Error('Invalid source buffer or file too large')
    known.set(name, { name, path, source: text, trusted })
    if (known.size > 128) throw Error('Module limit exceeded')
  }
  if (!only && dir !== lib && existsSync(join(lib, entry + '.brin'))) throw Error('Module name ' + entry + ' is reserved')
  add(entry, { path: entryFile, trusted: dir === lib })
  if (!only) {
    add('core', moduleFile(dir, 'core', project))
    let start = 0
    while (start < known.size) {
      const group = [...known.values()].slice(start)
      start = known.size
      // An exact ASCII keyword is necessary. The negative fast path avoids
      // launching a discovery process for graphs with no use declarations.
      const candidates = group.filter(f=>/\buse\b/.test(f.source))
      if (!candidates.length) continue
      const info = compiler({ action: 'imports', entry, sources: candidates })
      for (const names of info.imports) for (const name of names) {
        if (known.has(name)) continue
        const path = join(dir,name+'.brin')
        const resolved = moduleFile(dir,name,project)
        add(name, resolved ?? (overlay.has(path) ? {path, trusted:false} : null))
      }
    }
  }
  return { entry, sources: [...known.values()] }
}

export function analyze(file, action = 'check', options = {}) {
  const input = sourcesFor(file, options)
  const dir=dirname(input.sources[0].path)
  const local_modules = options.all ? input.sources.filter(f=>!f.trusted && dirname(f.path)===dir).map(f=>f.name) : []
  const output = compiler({ ...input, action, tests: !!options.tests, local_modules })
  output.revision = digest(JSON.stringify(input.sources.map(f => [f.name, f.source])))
  return { input, output }
}

export function report(output, json = false) {
  const { version, ok, files, diagnostics, revision } = output
  if (json) console.log(JSON.stringify({version, ok, files, diagnostics, revision}))
  else if (diagnostics.length) {
    for (const d of diagnostics) {
      const {file, start} = d.span
      console.error(files[file] + ':' + start.line + ':' + start.column + ' ' + d.severity + ' ' + d.code + ' ' + d.message + '\n  ' + d.hint)
    }
  } else console.log('ok')
}

function vlq(value) {
  let n = value < 0 ? ((-value) << 1) | 1 : value << 1
  let s = ''
  do {
    const digit = n & 31
    n >>>= 5
    s += 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/'[digit | (n ? 32 : 0)]
  } while (n)
  return s
}

// One mapping at each statement and function boundary. No source text is
// embedded in the binary. Node's --enable-source-maps remaps stack frames.
export function artifact(input, output, {sourceMap=true}={}) {
  if (!output.ok || !output.code) throw Error('Build needs a successfully checked entry')
  const io = input.sources.some(f => f.trusted && f.name === 'io')
  const host = readFileSync(join(root, '.build', io ? 'host.mjs' : 'pure.mjs'), 'utf8')
  if (!sourceMap) return host + output.code.replace(/^\/\*@\d+:\d+:\d+\*\//gm,'')
  let last = [0,0,0]
  const lines = (host + output.code).split('\n')
  const mappings = lines.map((line, idx) => {
    const m = /^\/\*@(\d+):(\d+):(\d+)\*\//.exec(line)
    if (!m) return ''
    lines[idx] = line.slice(m[0].length)
    const at = [Number(m[1]), Number(m[2]) - 1, Number(m[3]) - 1]
    const segment = 'A' + at.map((x, i) => vlq(x - last[i])).join('')
    last = at
    return segment
  }).join(';')
  const map = { version: 3, sources: input.sources.map(f => pathToFileURL(f.path).href), names: [], mappings }
  return lines.join('\n') + '\n//# sourceMappingURL=data:application/json;base64,' + Buffer.from(JSON.stringify(map)).toString('base64') + '\n'
}
