import { spawn } from 'node:child_process'
import { resolve, dirname, join, basename } from 'node:path'
import { mkdirSync, existsSync, writeFileSync, unlinkSync } from 'node:fs'
import { randomUUID } from 'node:crypto'
import { analyze, artifact, atomicWrite, report, findEntry } from './compiler.mjs'

const help = [
  'Brindle 0.1.0',
  '  brin new DIRECTORY',
  '  brin check|ast|build|run|debug|test [FILE or DIRECTORY] [--json]',
  '  brin build FILE -o server.mjs',
  '  brin run FILE -- ARGS...',
  '  brin debug FILE [--inspect]',
  '  brin test FILE [--json]'
].join('\n')

export function parseArgs(args) {
  const positional = []
  const flags = {}
  let rest = []
  for (let i = 0; i < args.length; i++) {
    const x = args[i]
    if (x === '--') { rest = args.slice(i + 1); break }
    if (['--json','--inspect','--write','--check','--apply','--public'].includes(x)) flags[x.slice(2)] = true
    else if (['-o','--out','--node','--replace','--revision','--name','--root'].includes(x)) {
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

function create(dir) {
  if (!dir || existsSync(dir)) throw Error('Choose a new project directory')
  mkdirSync(dir, { recursive: true })
  writeFileSync(join(dir,'brin.json'), JSON.stringify({name: basename(dir),entry:'main.brin',dependencies:{}}, null, 2) + '\n')
  writeFileSync(join(dir,'.gitignore'), '.brindle/\n.env\n*.sqlite*\n')
  writeFileSync(join(dir,'main.brin'), [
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
  if (cmd === 'new') {
    const result = create(path)
    console.log(flags.json ? JSON.stringify(result) : 'Created ' + result.path)
    return 0
  }
  if (!['ast','build','check','run','test','debug'].includes(cmd)) throw Error('Unknown command: ' + cmd)
  if (positional.length > 1) throw Error('Use -- before program arguments')
  const entry = findEntry(path)
  const action = cmd === 'check' || cmd === 'ast' ? cmd : 'emit'
  const { input, output } = analyze(entry, action, { tests: cmd === 'test' })
  if (cmd === 'ast') {
    console.log(JSON.stringify(output))
    return output.ok ? 0 : 1
  }
  if (!output.ok || cmd === 'check') {
    report(output, flags.json)
    return output.ok ? 0 : 1
  }
  const save = cmd === 'build'
  const file = save ? resolve(flags.out ?? join(dirname(entry), '.brindle', input.entry + '.mjs'))
    : join(dirname(entry), '.brindle', cmd + '-' + randomUUID() + '.mjs')
  if (!file.endsWith('.mjs')) throw Error('Build output must end in .mjs')
  atomicWrite(file, artifact(input, output))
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
