import { spawn } from 'node:child_process'
import { resolve, dirname, join, basename } from 'node:path'
import { readFileSync, mkdirSync, existsSync, writeFileSync, unlinkSync } from 'node:fs'
import { randomUUID } from 'node:crypto'
import { analyze, artifact, atomicWrite, report, findEntry, root } from './compiler.mjs'

import { packages } from './packages.mjs'
import { format, fix, checkedEdit, publicDocs, libraryFile } from './inspect.mjs'

const help = [
  'Brindle 0.1.0',
  '  brin new DIRECTORY [--api]',
  '  brin dev FILE',
  '  brin grammar --signature "fn inc(x: Int) -> Int" [--typed]',
  '  brin lsp [--root DIRECTORY]',
  '  brin mcp [--root DIRECTORY] [--write] [--allow-run]',
  '  brin doc [MODULE or FILE] [--public] [--symbol NAME]',
  '  brin fmt FILE [--write | --check] [--json]',
  '  brin lint|fix FILE [--json] [--apply]',
  '  brin edit FILE --node N --revision HASH --replace TEXT [--apply]',
  '  brin rename FILE --node N --revision HASH --name IDENTIFIER [--apply]',
  '  brin pkg add NAME FILE.brin | install | list | verify | remove NAME',
  '  brin check|ast|build|run|debug|test [FILE or DIRECTORY] [--json]',
  '  brin build FILE -o server.mjs [--no-map]',
  '  brin build FILE --target blood -o main.blood',
  '  brin check|build|run FILE --target native [--dev] [-o program]',
  '  brin run FILE -- ARGS...',
  '  brin debug FILE [--inspect]',
  '  brin test FILE [--all] [--json]',
  '  brin verify FILE [--json]'
].join('\n')

export function parseArgs(args) {
  const positional = []
  const flags = {}
  let rest = []
  for (let i = 0; i < args.length; i++) {
    const x = args[i]
    if (x === '--') { rest = args.slice(i + 1); break }
    if (['--json','--allow-run','--api','--inspect','--write','--check','--apply','--public','--no-map','--typed','--dev','--all'].includes(x)) flags[x.slice(2)] = true
    else if (['-o','--signature','--out','--node','--replace','--revision','--name','--root','--symbol','--target'].includes(x)) {
      if (i + 1 === args.length) throw Error('Missing value for ' + x)
      flags[x === '-o' ? 'out' : x.slice(2)] = args[++i]
    } else if (x.startsWith('-')) throw Error('Unknown option: ' + x)
    else positional.push(x)
  }
  return { positional, flags, rest }
}

export function startChild(path, { debug = false, inspect = false, args = [], env = process.env } = {}) {
  const nodeArgs = ['--enable-source-maps']
  if (inspect) nodeArgs.push('--inspect=127.0.0.1:0')
  return spawn(process.execPath, [...nodeArgs, path, ...args], {
    stdio: 'inherit', env: { ...env, BRIN_DEBUG: debug ? '1' : env.BRIN_DEBUG ?? '0' }
  })
}

export function waitChild(child) {
  return new Promise((resolve, reject) => {
    const interrupt = () => child.kill('SIGINT')
    const terminate = () => child.kill('SIGTERM')
    process.on('SIGINT', interrupt)
    process.on('SIGTERM', terminate)
    child.on('error', reject)
    child.on('exit', (code, signal) => {
      process.off('SIGINT', interrupt)
      process.off('SIGTERM', terminate)
      resolve(code ?? (signal === 'SIGINT' ? 130 : 143))
    })
  })
}

function create(dir, api=false) {
  if (!dir || existsSync(dir)) throw Error('Choose a new project directory')
  mkdirSync(dir, { recursive: true })
  writeFileSync(join(dir,'brin.json'), JSON.stringify({name: basename(dir),entry:'main.brin',dependencies:{}}, null, 2) + '\n')
  writeFileSync(join(dir,'.gitignore'), '.brindle/\n.env\n*.sqlite*\n')
  writeFileSync(join(dir,'main.brin'), api ? readFileSync(join(root,'examples/hello.brin'),'utf8') : [
    'fn greeting(name: Text) -> Text {',
    '  return "Hello, " + name',
    '}',
    '',
    'fn main() {',
    '  print(greeting("Brindle"))',
    '}',
    '',
    'test "greets a visitor" {',
    '  assert greeting("Ada") == "Hello, Ada"',
    '}',
    ''
  ].join('\n'))
  return {ok:true, path:resolve(dir)}
}

export async function main(argv) {
  const [cmd, ...args] = argv
  if (!cmd || cmd === '--help' || cmd === 'help' || cmd === '-h') { console.log(help); return 0 }
  if (cmd === '--version' || cmd === 'version') { console.log('brin 0.1.0'); return 0 }
  const {positional, flags, rest} = parseArgs(args)
  const [path] = positional
  const target = flags.target ?? 'node'
  if (!['node','native','blood'].includes(target)) throw Error('Unknown build target ' + target)
  if (target==='blood' && cmd!=='build' || target==='native' && !['check','run','build'].includes(cmd))
    throw Error('Use build --target blood, or check/run/build --target native')
  if (flags.dev && target!=='native') throw Error('--dev is for --target native')
  if (cmd === 'new') {
    const result = create(path,flags.api)
    console.log(flags.json ? JSON.stringify(result) : 'Created ' + result.path)
    return 0
  }
  if (cmd === 'grammar') {
    const {grammar} = await import('./grammar.mjs')
    const generator = flags.typed ? (await import('./typed-grammar.mjs')).typedGrammar : grammar
    process.stdout.write(generator(flags.signature))
    return 0
  }
  if (cmd === 'lsp') return (await import('./lsp.mjs')).lsp(flags.root ?? '.')
  if (cmd === 'mcp') return (await import('./mcp.mjs')).mcp(flags.root ?? '.', {write:flags.write,run:flags['allow-run']})
  if (cmd === 'pkg') {
    console.log(JSON.stringify(packages(flags.root ?? '.',positional)))
    return 0
  }
  if (cmd === 'doc') {
    const doc = publicDocs(path ? libraryFile(path) : findEntry('.'),{ all:!flags.public, entryOnly:true, symbol:flags.symbol })
    console.log(JSON.stringify(doc))
    return doc.ok ? 0 : 1
  }
  if (cmd === 'dev') return (await import('./dev.mjs')).develop(findEntry(path),rest)
  if (cmd === 'fmt') {
    if (flags.write && flags.check) throw Error('Choose --write or --check')
    const result = format(findEntry(path),{write:flags.write})
    if (flags.json) console.log(JSON.stringify(result))
    else if (!result.ok) report(result)
    else if (flags.check || flags.write) console.log(result.changed ? (flags.write ? 'formatted' : 'needs formatting') : 'ok')
    else process.stdout.write(result.source)
    return !result.ok || flags.check && result.changed ? 1 : 0
  }
  if (cmd === 'verify') {
    const {checkProject} = await import('./checks.mjs')
    const result=checkProject(findEntry(path),{verify:true})
    if (flags.json) console.log(JSON.stringify(result))
    else {
      if (result.diagnostics.length) report(result)
      for (const file of result.formatting?.changed ?? []) console.error('Needs formatting ' + file)
      if (result.tests) {
        for (const t of result.tests.results) if (!t.ok) console.error(t.name + ' ' + t.message)
        console.log(result.tests.passed + '/' + result.tests.total + ' tests passed')
      }
    }
    return result.ok ? 0 : 1
  }
  if (cmd === 'lint') {
    const {output} = analyze(findEntry(path),'lint',{all:flags.all})
    report(output,flags.json)
    return output.ok && !output.diagnostics.length ? 0 : 1
  }
  if (['fix','edit','rename'].includes(cmd)) {
    const entry = findEntry(path)
    const result = cmd === 'fix' ? fix(entry,{apply:flags.apply}) :
      checkedEdit(entry,{revision:flags.revision,node:Number(flags.node),rename:cmd==='rename',
        text:cmd==='rename' ? flags.name : flags.replace,apply:flags.apply})
    console.log(JSON.stringify(result))
    return result.ok ? 0 : 1
  }
  if (!['ast','build','check','run','test','debug'].includes(cmd)) throw Error('Unknown command: ' + cmd)
  if (positional.length > 1) throw Error('Use -- before program arguments')
  const entry = findEntry(path)
  const action = target!=='node' ? 'native' : cmd === 'check' || cmd === 'ast' ? cmd : 'emit'
  const { input, output } = analyze(entry, action, { tests: cmd === 'test', all:flags.all })
  if (cmd === 'ast') {
    console.log(JSON.stringify(output))
    return output.ok ? 0 : 1
  }
  if (!output.ok || cmd === 'check') {
    report(output, flags.json)
    return output.ok ? 0 : 1
  }
  if (target!=='node') return (await import('./native.mjs')).nativeCommand(cmd,entry,input,output,flags,rest)
  const save = cmd === 'build'
  const file = save ? resolve(flags.out ?? join(dirname(entry), '.brindle', input.entry + '.mjs'))
    : join(dirname(entry), '.brindle', cmd + '-' + randomUUID() + '.mjs')
  if (!file.endsWith('.mjs')) throw Error('Build output must end in .mjs')
  atomicWrite(file, artifact(input, output, {sourceMap: !flags['no-map']}))
  if (save) {
    console.log(flags.json ? JSON.stringify({ok:true, file, revision:output.revision}) : file)
    return 0
  }
  try {
    return await waitChild(startChild(file, {debug: cmd === 'debug', inspect: flags.inspect, args: rest}))
  } finally {
    if (existsSync(file)) unlinkSync(file)
  }
}
