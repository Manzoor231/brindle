// Deterministic conformance samples. Expectations come from exact BigInt
// evaluation of independently generated expression trees and text primitives.
import test from 'node:test'
import assert from 'node:assert/strict'
import { join } from 'node:path'
import { mkdtempSync, writeFileSync, rmSync } from 'node:fs'
import { spawnSync } from 'node:child_process'
import { analyze, artifact, root } from '../tools/compiler.mjs'
import { format } from '../tools/inspect.mjs'

function directory(t) {
  const path = mkdtempSync(join(root, '.build/corpus-'))
  t.after(() => rmSync(path, {recursive:true,force:true}))
  return path
}
function generator(seed) {
  let n = seed >>> 0
  return limit => {
    n = (Math.imul(n,1664525) + 1013904223) >>> 0
    return Math.floor(limit * n / 4294967296)
  }
}
function integerCorpus() {
  const next = generator(40585)
  const operators = ['+', '-', '*', '/', '%']
  const space = () => ['', ' ', '  ', '\t'][next(4)]
  function expr(depth) {
    if (!depth || !next(4)) {
      const value = BigInt(next(81) - 40)
      return [String(value),value]
    }
    const [a,x] = expr(depth - 1)
    const [b,y] = expr(depth - 1)
    const op = operators[next(y === 0n ? 3 : 5)]
    const v = op === '+' ? x+y : op === '-' ? x-y : op === '*' ? x*y : op === '/' ? x/y : x%y
    if (v > 9007199254740991n || v < -9007199254740991n) return ['1',1n]
    return ['(' + a + space() + op + space() + b + ')', v]
  }
  const body = ['fn main(){'], expected = []
  for (let i = 0; i < 192; i++) {
    const [expression, value] = expr(4)
    body.push('  print( show(' + expression + ') ) // expression ' + (i+1))
    expected.push(String(value))
  }
  // These are parsed without parentheses. Test both precedence and associativity.
  body.push('  print(show(1+2*3-4/2))','  print(show(16/4/2))',
    '  print(show(22-3-4))','  print(show(9007199254740991/7))','}')
  expected.push('5','2','15',String(9007199254740991n / 7n))
  return {source:body.join('\n')+'\n',expected:expected.join('\n')+'\n'}
}

function runEmitted(file) {
  const {input,output}=analyze(file,'emit')
  assert.equal(output.ok,true,JSON.stringify(output.diagnostics))
  const js=file+'.mjs'
  writeFileSync(js,artifact(input,output))
  const child=spawnSync(process.execPath,[js],{encoding:'utf8',timeout:5000})
  assert.equal(child.status,0,child.stderr)
  return child.stdout
}

test('196 integer expressions agree with exact arithmetic before and after formatting',t=>{
  const file=join(directory(t),'main.brin')
  const {source,expected}=integerCorpus()
  writeFileSync(file,source)
  assert.equal(runEmitted(file),expected)
  const formatted=format(file,{write:true})
  assert.ok(formatted.changed)
  assert.equal((formatted.source.match(/\/\/ expression /g)??[]).length,192)
  assert.equal(format(file).changed,false)
  assert.equal(runEmitted(file),expected)
})

test('the native release agrees with the BigInt corpus',
  {timeout:320000,skip:process.env.BRIN_TEST_NATIVE!=='1'},t=>{
    const file=join(directory(t),'main.brin')
    const {source,expected}=integerCorpus()
    writeFileSync(file,source)
    const child=spawnSync(process.execPath,[join(root,'bin/brin'),'run',file,'--target','native'],
      {encoding:'utf8',timeout:300000,maxBuffer:8*1024*1024})
    assert.equal(child.status,0,child.stderr.slice(0,2000))
    assert.equal(child.stdout,expected)
  })

test('record, Unicode, JSON and list round trips preserve 128 generated strings',t=>{
  const file=join(directory(t),'main.brin'), next=generator(27182818)
  const alphabet=['a','å','\n','\b','🪺','\u2028','\t','\0','\u001f','"','\\','é','中',' ','$','/','\u0301','Ω']
  const values = Array.from({length:128},()=>Array.from({length:next(29)},()=>alphabet[next(alphabet.length)]).join(''))
  const source = [
    'type Sample { text: Text, length: Int, bytes: Int }',
    'fn main()! {',
    '  let xs = ' + JSON.stringify(values),
    '  for s in xs {',
    '    let r = Sample(text: s, length: length(s), bytes: bytes(s))',
    '    let copy = decode[Sample](encode(r))?',
    '    assert copy.text == s',
    '    assert slice(s, 0, length(s))? == s',
    '    print(encode(copy))',
    '  }',
    '}'
  ].join('\n')
  writeFileSync(file,source)
  const data=runEmitted(file).trimEnd().split('\n').map(line=>JSON.parse(line))
  assert.deepEqual(data,values.map(text=>({text,length:[...text].length,bytes:Buffer.byteLength(text)})))
  assert.equal(format(file,{write:true}).ok,true)
  assert.equal(format(file).changed,false)
})

test('diagnostics stay bounded and span the exact erroneous expression on CRLF and Unicode input',t=>{
  const file=join(directory(t),'main.brin')
  const values=Array.from({length:85},(_,i)=>'fn wrong'+i+'() -> Int { let _label = "🙂字"; "bad'+i+'" }')
  const source=values.join('\r\n')+'\r\n'
  writeFileSync(file,source)
  const {output}=analyze(file,'check')
  assert.equal(output.ok,false)
  assert.equal(output.diagnostics.length,64)
  for (const [i,{code,span,hint}] of output.diagnostics.entries()) {
    const target='"bad'+i+'"'
    assert.equal(code,'T001')
    assert.ok(hint.length)
    assert.equal(span.file,0)
    assert.equal(span.start.line,i+1)
    assert.equal(span.start.column,values[i].indexOf(target)+1)
    assert.equal(Buffer.from(source).subarray(span.start.offset,span.end.offset).toString(),target)
  }
})
