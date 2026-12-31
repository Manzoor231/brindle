import { readFileSync, writeFileSync } from 'node:fs'
import { join, resolve, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { isDeepStrictEqual } from 'node:util'
import { getQuickJS, shouldInterruptAfterDeadline } from 'quickjs-emscripten'
import ts from 'typescript'
import { buildSync } from 'esbuild'
import { compiler, root } from '../../tools/compiler.mjs'
const { default:tasks, languages, prompt } = await import(process.env.BACKEND ? './backend.mjs' : process.env.HOLDOUT ? './holdout.mjs' : './tasks.mjs')

const dir = dirname(fileURLToPath(import.meta.url))
if (process.env.BACKEND && !process.argv[3]) throw Error('Supply an explicit results file for backend evaluation')
const input = process.argv[2] || join(dir,'responses.jsonl')
const results = process.argv[3] || join(dir,'scores.json')
const rows = readFileSync(input,'utf8').trim().split('\n').map(s => JSON.parse(s))
const core = {name:'core', source:readFileSync(join(root,'lib/core.brin'),'utf8'), trusted:true, path:'lib/core.brin'}

// No generated source is evaluated in Node. Compile both languages, then
// execute in a fresh QuickJS WebAssembly instance with no OS bindings.
const Q = await getQuickJS()
const runtime = buildSync({
  stdin: { contents: readFileSync(join(root,'runtime/core.mjs'),'utf8')
    .replace("import { setTimeout as delay } from 'node:timers/promises'", 'const delay=()=>{throw Error("no timers")}'),
    resolveDir: join(root,'runtime') },
  bundle:true, write:false, platform:'neutral', format:'iife', globalName:'support', target:'es2022'
}).outputFiles[0].text
const tsOptions = {strict:true, noEmitOnError:true, skipLibCheck:true, types:[], noResolve:true,
  target:ts.ScriptTarget.ES2022, module:ts.ModuleKind.None, lib:['lib.es2022.d.ts']}
const baseHost = ts.createCompilerHost(tsOptions)
const sourceKey = resolve(dir,'submission.ts')
const libDir = dirname(ts.getDefaultLibFilePath(tsOptions))
const libs = new Map()

function typescript(s, t) {
  const typ = type => ({Int:'number',Bool:'boolean',Text:'string','List[Int]':'number[]'})[type]
  const sig = t.args.map(([name,type]) => name + ':' + typ(type)).join(',')
  const text = s + '\nconst __check: (' + sig + ') => ' + typ(t.result) + ' = solve;\n'
  const host = { ...baseHost, getSourceFile(f,opts) {
    if (f === sourceKey) return ts.createSourceFile(f,text,opts)
    if (dirname(f) !== libDir || !/^lib\.[\w.-]+\.d\.ts$/.test(f.slice(libDir.length+1))) return undefined
    if (!libs.has(f)) libs.set(f, baseHost.getSourceFile(f,opts))
    return libs.get(f)
  }}
  const program = ts.createProgram([sourceKey],tsOptions,host)
  const diagnostics = ts.getPreEmitDiagnostics(program)
  if (diagnostics.length) {
    const d = diagnostics[0]
    return { error:'TS' + d.code, message:ts.flattenDiagnosticMessageText(d.messageText,' ') }
  }
  let code = ''
  program.emit(undefined,(_,body) => {code = body})
  return {code:'(async()=>{\n' + code + '\nreturn ' + JSON.stringify(t.cases.map(c=>c[0])) + '.map(args=>solve(...args))})()'}
}

function brin(s,t) {
  const args = [...t.args.map(a=>a[1]), t.result]
  const harness = t.cases.map(([values]) => 'print(encode(solve(' + values.map(v=>JSON.stringify(v)).join(',') + ')))').join('\n')
  const source = s + '\nfn main() {\nlet __check: Fn[' + args.join(',') + '] = solve\n' + harness + '\n}'
  const output = compiler({ action:'emit',entry:'submission',sources:[{name:'submission',path:'submission.brin',source},core] })
  if (!output.ok) return {error:output.diagnostics[0].code,message:output.diagnostics[0].message}
  return { code:'(async()=>{\nconst lines=[]; const process={stdout:{write:s=>lines.push(s)}};\n' +
    runtime + '\nconst startBrindle=fn=>fn(support.core);\n' + output.code + '\nreturn lines.map(s=>JSON.parse(s))})()' }
}

function execute(code) {
  const ctx = Q.newContext()
  ctx.runtime.setMemoryLimit(16 * 1024 * 1024)
  ctx.runtime.setMaxStackSize(512 * 1024)
  ctx.runtime.setInterruptHandler(shouldInterruptAfterDeadline(Date.now() + 500))
  let p
  try {
    p = ctx.unwrapResult(ctx.evalCode(code))
    ctx.unwrapResult(ctx.runtime.executePendingJobs())
    const state = ctx.getPromiseState(p)
    if (state.type === 'pending') throw Error('pending promise')
    const handle = state.type === 'fulfilled' ? state.value : state.error
    const value = ctx.dump(handle)
    handle.dispose()
    if (state.type === 'rejected') throw Error(value?.message || 'exception')
    return value
  } finally { p?.dispose(); ctx.dispose() }
}

function stripFence(s) {
  const v = s.trim()
  if (!v.startsWith('```') || !v.endsWith('```')) return v
  return v.slice(3,-3).replace(/^[a-zA-Z0-9_+-]*[ \t]*\r?\n/,'').trim()
}

const attempts = []
if (process.env.CONSTRAIN) languages.splice(1)
for (const lang of languages) for (const t of tasks) {
  const matches = rows.filter(r=>r.id===t.id && r.language===lang)
  if (matches.length !== 1 || matches[0].input !== prompt(t,lang)) throw Error('Missing, duplicate or wrong prompt')
  const row = matches[0]
  const source = stripFence(row.output)
  const r = lang === 'Brindle' ? brin(source,t) : typescript(source,t)
  const attempt = { id:t.id, language:lang, compiled:!r.error, passed:false, promptTokens:row.promptTokens,
    outputTokens:row.outputTokens, error:r.error, message:r.message }
  if (!r.error) {
    try {
      const actual = execute(r.code)
      attempt.passed = isDeepStrictEqual(actual,t.cases.map(c=>c[1]))
      if (!attempt.passed) attempt.error = 'wrong result'
    } catch (e) { attempt.error='runtime'; attempt.message=e.message }
  }
  attempts.push(attempt)
}
const summary = Object.fromEntries(languages.map(lang => {
  const a = attempts.filter(x=>x.language === lang)
  const mean = name => +(a.reduce((n,r)=>n+r[name],0) / a.length).toFixed(2)
  return [lang,{tasks:a.length,compiled:a.filter(x=>x.compiled).length,passed:a.filter(x=>x.passed).length,
    meanPromptTokens:mean('promptTokens'), meanResponseTokens:mean('outputTokens')}]
}))
writeFileSync(results, JSON.stringify({summary,attempts},null,2) + '\n')
console.log(summary)
