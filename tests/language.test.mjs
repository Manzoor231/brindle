import test from 'node:test'
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { readFileSync, mkdtempSync, writeFileSync, rmSync } from 'node:fs'
import { join } from 'node:path'
import { compiler, root } from '../tools/compiler.mjs'

const core = {name:'core', source:readFileSync(join(root, 'lib/core.brin'),'utf8'), trusted:true, path:'lib/core.brin'}
function check(source, action='check') {
  return compiler({action, entry:'main', sources:[{name:'main',path:'main.brin',source},core]})
}

const cases = [
  ['P001', 'fn main() {'],
  ['L002', 'fn main() { print("unclosed) }'],
  ['L004', 'fn main() { let x = 9007199254740992 }'],
  ['T001', 'fn main() { let x: Text = 1 }'],
  ['T001', 'fn main() { let xs = [1, true] }'],
  ['T013', 'fn main() { let x = 1; x = 2 }'],
  ['T007', 'fn main() { print() }'],
  ['T008', 'type User { id: Int }\nfn main() { let u = User(bad: 1) }'],
  ['T009', 'fn main() { let x = table() }'],
  ['T016', 'fn main()! { let t = decode[Table[Int]]("{}")? }'],
  ['T016', 'type R { next: List[R] }\nfn main() { print(schema[R]()) }'],
  ['T016', 'fn stringify[T](v: T) -> Text { return encode(v) }'],
  ['T024', 'type Bad { then: Fn[Int] }'],
  ['F001', 'fn value() -> Text { if false { return "v" } }'],
  ['F002', 'fn f() { return; print("x") }'],
  ['F003', 'fn f() { break }'],
  ['N003', 'fn f(x: Int) { let x = 3 }'],
  ['N001', 'fn f() { print(y) }'],
  ['E001', 'async fn f()! { sleep(1)? }'],
  ['E002', 'async fn f() { await print("hi") }'],
  ['E003', 'fn f()! { let x = parse_int("1") }'],
  ['E004', 'fn f()! { print("hi")? }'],
  ['E005', 'fn f() { let x = parse_int("1")? }'],
  ['M004', 'native fn write()']
]
for (const [code,source] of cases) test('reject ' + code + ' ' + source, () => {
  const r = check(source)
  assert.equal(r.ok, false)
  assert.equal(r.diagnostics[0].code, code, JSON.stringify(r.diagnostics))
  assert.ok(r.diagnostics[0].hint.length > 0)
})

test('typed AST links local uses and identifies UTF-16 columns', () => {
  const d = check('fn main() { let x = "🎯"; print(x) }','ast')
  assert.equal(d.ok, true)
  const i = d.nodes.findIndex(n => n.tag === 'name' && n.text === 'x')
  assert.equal(d.nodes[d.facts[i].target].tag, 'let')
  assert.equal(d.facts[i].ty, 'Text')
  assert.equal(d.nodes[i].site.start.column, 'fn main() { let x = "🎯"; print('.length + 1)
})

test('sequence of diagnostic edits reaches valid code', () => {
  let s = 'async fn f()! { sleep(5) }'
  for (const code of ['E001', 'E003']) {
    const d = check(s).diagnostics[0]
    assert.equal(d.code, code)
    const {span,text} = d.fix
    s = s.slice(0,span.start.offset) + text + s.slice(span.end.offset)
  }
  assert.equal(check(s).ok,true)
})

export function cli(args, opts={}) {
  return spawnSync(process.execPath,[join(root,'bin/brin'),...args],{cwd:root,encoding:'utf8',timeout:30000,...opts})
}
test('first program runs and its embedded tests execute', () => {
  const r = cli(['run','examples/first.brin'])
  assert.equal(r.status,0,r.stderr)
  assert.deepEqual(JSON.parse(r.stdout),{left:4,right:6})
  const t = cli(['test','examples/first.brin','--json'])
  assert.equal(t.status,0,t.stderr)
  assert.equal(JSON.parse(t.stdout).passed,2)
})

test('fresh project builds outside the source tree', t => {
  const dir = mkdtempSync(join(root,'.build/case-'))
  t.after(() => rmSync(dir,{recursive:true,force:true}))
  const project = join(dir,'app')
  const output = join(dir,'dist','example.mjs')
  assert.equal(cli(['new', project]).status, 0)
  const built = cli(['build', project, '-o',output])
  assert.equal(built.status,0,built.stderr)
  const run = spawnSync(process.execPath,[output],{encoding:'utf8',cwd:dir})
  assert.equal(run.status,0,run.stderr)
  assert.match(run.stdout,/Hello/)
  writeFileSync(join(project,'main.brin'),'fn main() {\n  assert false\n}\n')
  const d = cli(['debug', project])
  assert.equal(d.status,1)
  assert.match(JSON.parse(d.stderr).stack,/main\.brin:2:/)
})
test('emission follows first-class and recursive functions and checks dead bodies', () => {
  const program = [
    'fn odd(n: Int) -> Bool { if n == 0 { false } else { even(n - 1) } }',
    'fn even(n: Int) -> Bool { if n == 0 { true } else { odd(n - 1) } }',
    'fn dead() { print("unused-statement") }',
    'fn main() { let ok = even; assert ok(8) }',
    'test "entry" { dead() }'
  ].join('\n')
  const r = check(program,'emit')
  assert.equal(r.ok,true,JSON.stringify(r.diagnostics))
  assert.doesNotMatch(r.code,/unused-statement|core\.print/)
  const p = compiler({action:'emit',entry:'main',tests:true,sources:[{name:'main',path:'main.brin',source:program},core]})
  assert.match(p.code,/unused-statement/)
  assert.match(p.code,/core\.print/)
  assert.equal(check(program.replace('"unused-statement"','false'),'emit').ok, false)
})
