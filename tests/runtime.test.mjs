import test from 'node:test'
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { mkdtempSync, rmSync, writeFileSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { root, analyze, artifact } from '../tools/compiler.mjs'
import { core } from '../runtime/core.mjs'
import { Failure } from '../runtime/value.mjs'

function buildProgram(t, source, tests=false) {
  const dir = mkdtempSync(join(root,'.build/runtime-'))
  t.after(()=> rmSync(dir, {recursive:true,force:true}))
  const path = join(dir,'main.brin')
  writeFileSync(path,source)
  const {input,output} = analyze(path,'emit',{tests})
  assert.equal(output.ok,true,JSON.stringify(output.diagnostics))
  const file = join(dir, 'out.mjs')
  writeFileSync(file,artifact(input,output))
  return { file, dir }
}
function execute(t, source, tests=false) {
  const {file,dir} = buildProgram(t,source,tests)
  const proc = spawnSync(process.execPath,['--enable-source-maps',file], {encoding:'utf8',cwd:dir,timeout:10000})
  assert.ifError(proc.error)
  return proc
}

test('checked integer arithmetic, truncating division and short circuit',t=>{
  const r=execute(t,[
    'fn main() {',
    '  assert -7 / 2 == -3',
    '  assert -7 % 2 == -1',
    '  assert true || 1 / 0 == 0',
    '  assert !(false && 1 / 0 == 0)',
    '  var value = 10; value *= 5; value /= 2; value -= 3; value %= 7',
    '  assert value == 1',
    '}'
  ].join('\n'))
  assert.equal(r.status,0,r.stderr)
})

test('finally runs when arithmetic traps and catch cannot swallow a trap',t=>{
  for (const expr of ['1 / 0','9007199254740991 + 1','9007199254740991 * -3','4 % 0']) {
    const r=execute(t,'fn main() { try { print(show('+expr+')) } catch e { print(e.message) } finally { print("released") } }')
    assert.equal(r.status,1)
    assert.equal(r.stdout,'released\n')
    assert.equal(JSON.parse(r.stderr).code,'trap')
  }
})

test('cleanup after return, branch tail, propagated error and loop exit',t=>{
  const r=execute(t,[
    'fn parse(s: Text) -> Int {',
    '  try { if s == "" { return 0 } else { parse_int(s)? } }',
    '  catch err { -1 } finally { print("done") }',
    '}',
    'fn work()! { try { let _item = at([1], 1)? } finally { print("item") } }',
    'fn main() {',
    '  assert parse("") == 0; assert parse("7") == 7; assert parse("no") == -1',
    '  try { work()? } catch e { assert e.code == "range" }',
    '  for i in [1,2] { try { if i == 1 { continue } else { break } } finally { print(show(i)) } }',
    '}'
  ].join('\n'))
  assert.equal(r.status,0,r.stderr)
  assert.equal(r.stdout,'done\ndone\ndone\nitem\n1\n2\n')
})

test('list builders do not mutate snapshots and map/filter preserve order',t=>{
  const r=execute(t,[
    'fn main()! {',
    '  let buf: Builder[Int] = builder()',
    '  let alias = buf; push(buf, 1); let xs = snapshot(buf); push(alias, 2)',
    '  assert size(xs) == 1; assert size(snapshot(buf)) == 2',
    '  let doubled = map(snapshot(buf), fn(n: Int) -> Int { n * 2 })',
    '  let big = filter(doubled, fn(n: Int) -> Bool { n > 2 })',
    '  assert at(big, 0)? == 4',
    '}'
  ].join('\n'))
  assert.equal(r.status,0,r.stderr)
})

test('only I/O applications carry the transport and worker code', t=>{
  const {file}=buildProgram(t,'fn main() { print("hi") }')
  assert.doesNotMatch(readFileSync(file,'utf8'),/node:sqlite|node:http|WebSocketServer/)
})

test('queue closure resolves waiters and preserves only committed items', async()=>{
  const rt=core({})
  const first=rt['core.channel'](null,1)
  const pending=rt['core.receive'](null,first)
  rt['core.close'](null,first)
  await assert.rejects(pending,e=>e instanceof Failure && e.code==='closed')
  const second=rt['core.channel'](null,1)
  await rt['core.send'](null,second,'a')
  const writer=rt['core.send'](null,second,'b')
  rt['core.close'](null,second)
  await assert.rejects(writer,e=>e.code==='closed')
  assert.equal(await rt['core.receive'](null,second),'a')
  await assert.rejects(rt['core.receive'](null,second),e=>e.code==='closed')
})
test('wire integers preserve literal precision and duplicate checks respect JSON escapes and nesting',()=>{
  const defs = {Value:()=>[['s','Text'],['n','Int']]}
  const decode = core(defs)['core.decode']
  const values = [{s:'"s": 1.0 }, \\\\ []',n:1},{s:'🧭',n:-2}]
  assert.deepEqual(decode(['List','Value'],JSON.stringify(values)), values)
  for (const n of ['3.0','1e3','-3E0','9007199254740992','0.99999999999999999']) {
    assert.throws(()=>decode('Int',n),e=>e instanceof Failure && e.code==='invalid')
  }
  assert.equal(decode('Int','9007199254740991'),9007199254740991)
  assert.throws(()=>decode('Value','{"s":"a","n":1,"\\u006e":2}'),/Duplicate/)
  assert.throws(()=>decode('Value','{"s":"\\ud800","n":1}'),/Text/)
  assert.throws(()=>decode('Value','['.repeat(1000)+'0'+']'.repeat(1000)),/nesting/)
  assert.throws(()=>decode('Value','{"s":"a","n":2,"__proto__":{}}'),/unknown fields/)
})
