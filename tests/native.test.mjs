import { spawnSync } from 'node:child_process'
import { writeFileSync, mkdtempSync, rmSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import test from 'node:test'
import assert from 'node:assert/strict'
import { analyze, root } from '../tools/compiler.mjs'

const cli = args=>spawnSync(process.execPath,[join(root,'bin/brin'),...args],
  {encoding:'utf8',timeout:300000})
const dirFor = t=>{
  const d=mkdtempSync(join(root,'.build/native-'))
  t.after(()=>rmSync(d,{recursive:true,force:true}))
  return d
}

test('source target emits a complete Blood application and refuses incompatible operations',t=>{
  const dir=dirFor(t)
  const out=join(dir,'main.blood')
  const p=cli(['build',join(root,'examples/ledger.brin'),'--target','blood','-o',out])
  assert.equal(p.status,0,p.stderr)
  const body=readFileSync(out,'utf8')
  assert.match(body,/^namespace nativeapp/)
  assert.match(body,/pub fn main\(\)/)
  assert.match(body,/struct Record\d+/)
  assert.doesNotMatch(body,/node:|core\.encode/)
  const rejected=cli(['build',join(root,'examples/hello.brin'),'--target','blood','--json','-o',out])
  assert.equal(rejected.status,1,rejected.stderr)
  const d=JSON.parse(rejected.stdout).diagnostics[0]
  assert.equal(d.code,'B001')
  assert.equal(d.span.file,0)
  assert.equal(readFileSync(out,'utf8'),body)
  for(const line of ['let testval = table[Int]()','let f = fn(x: Int) -> Int { x }','try {} finally {}',
    'let word = "a" < "b"', 'print(lower("X"))']) {
    const file=join(dir,'trial.brin')
    writeFileSync(file,'fn main() { '+line+' }')
    const {output}=analyze(file,'native')
    assert.equal(output.diagnostics[0].code,'B001',JSON.stringify(output.diagnostics))
    assert.equal(output.code,'')
  }
})

const native = process.env.BRIN_TEST_NATIVE==='1' ? test : test.skip

native('native and Node targets agree on the ledger example', {timeout:320000},t=>{
  const dir=dirFor(t)
  const exe=join(dir,'ledger')
  const built=cli(['build',join(root,'examples/ledger.brin'),'--target','native','--json','-o',exe])
  assert.equal(built.status,0,built.stderr+built.stdout)
  const output=spawnSync(exe,[],{cwd:dir,encoding:'utf8',timeout:5000})
  assert.equal(output.status,0,output.stderr)
  assert.deepEqual(JSON.parse(output.stdout),{total:850,count:2})
  assert.equal(output.stdout,cli(['run',join(root,'examples/ledger.brin')]).stdout)
})

native('native strings, generic records, lists, unit calls and arithmetic match Node', {timeout:320000},t=>{
  const dir=dirFor(t)
  const file=join(dir,'snippet.brin')
  const text='雪🌿$value$$${never} " \\ \u0000 \b\t\n\r\fx\u007f'
  const module = [
    'type Box[T] { data: T }',
    'fn wrap[T](x: T) -> Box[T] { Box(data: x) }',
    'fn wire[T: Json](x: T) -> Text { encode(wrap(x)) }',
    'fn double(n: Int) -> Int { n * 2 }',
    'fn count(xs: List[Int]) -> Int { var n = 0; for x in xs { n += x }; n }',
    'fn boom() { print(lower("dead-code")) }',
    'fn main()! {',
    '  let original = ' + JSON.stringify(text),
    '  assert length(original) == '+[...text].length,
    '  assert bytes(original) == '+Buffer.byteLength(text),
    '  print(wire(original))',
    '  let xs = append([1, 2], 3)',
    '  let ys = concat(xs, [4, 5])',
    '  assert size(xs) == 3; assert size(ys) == 5',
    '  assert count(ys) == 15; assert sum(ys) == 15',
    '  var s = "first"; s += " last"; print(s)',
    '  assert contains(s," "); assert starts(s,"fi"); assert ends(s,"st")',
    '  let n = parse_int("-123")?; assert n / 10 == -12; assert n % 10 == -3',
    '  assert parse_int("9007199254740991")? == 9007199254740991',
    '  assert !false && (true || 1 / 0 == 0)',
    '  var i = 0; while i < 3 { i += 1; if i == 1 { continue }; if i == 3 { break }; print(show(i)) }',
    '  print(show(double(at(ys, 3)?)))',
    '  print(encode([true,false]))',
    '}'
  ].join('\n')
  writeFileSync(file,module)
  const a=cli(['run',file])
  assert.equal(a.status,0,a.stderr)
  const b=cli(['run',file,'--target','native','--dev'])
  assert.equal(b.status,0,b.stderr)
  assert.equal(b.stdout,a.stdout)
  assert.equal(JSON.parse(b.stdout.split('\n')[0]).data,text)
})

native('native failure propagation and integer traps agree at the public boundary', {timeout:600000},t=>{
  const dir=dirFor(t)
  for(const [body,code] of [
    ['let n = parse_int("01")?; print(show(n))','invalid'],
    ['let n = at([1], -1)?; print(show(n))','range'],
    ['fail Error(code: "blocked", message: "no")','blocked'],
    ['var n = 9007199254740991; n += 1; print(show(n))','trap']
  ]) {
    const file=join(dir,'failing.brin')
    writeFileSync(file,'fn main()! { '+body+' }')
    const a=cli(['run',file])
    assert.equal(a.status,1,a.stderr)
    assert.equal(JSON.parse(a.stderr).code,code)
    const b=cli(['run',file,'--target','native','--dev'])
    assert.equal(b.status,code==='trap'?101:1,b.stderr)
    if (code!=='trap') assert.equal(JSON.parse(b.stderr).code,code)
    assert.equal(b.stdout,a.stdout)
  }
})
