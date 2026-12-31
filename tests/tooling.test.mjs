import test from 'node:test'
import assert from 'node:assert/strict'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { spawn, spawnSync } from 'node:child_process'
import { once } from 'node:events'
import { mkdtempSync, writeFileSync, readFileSync, mkdirSync, rmSync, symlinkSync, unlinkSync } from 'node:fs'
import { setTimeout as delay } from 'node:timers/promises'
import { analyze, root } from '../tools/compiler.mjs'
import { checkedEdit, format, fix, publicDocs } from '../tools/inspect.mjs'

const bin = join(root,'bin/brin')
function temp(t,source) {
  const dir = mkdtempSync(join(root,'.build/dev-'))
  const file = join(dir,'main.brin')
  t.after(()=>rmSync(dir,{recursive:true,force:true}))
  writeFileSync(file,source)
  return {dir,file}
}
const cli = (args, opts={})=>spawnSync(process.execPath,[bin,...args],{encoding:'utf8',timeout:30000,...opts})

test('tooling works across every shipped source file',()=>{
  for (const path of ['lib/core.brin','lib/io.brin','lib/brook.brin','lib/cache.brin','lib/db.brin',
    'examples/hello.brin','examples/notes/main.brin','examples/notes/notes.brin','examples/first.brin']) {
    const {output} = analyze(path,'lint')
    assert.deepEqual(output.diagnostics,[],path)
    const r = format(path)
    assert.equal(r.ok,true)
    assert.equal(format(path,{overlay:new Map([[r.files[0],r.source]])}).changed,false,path)
  }
  const doc = publicDocs('lib/brook.brin',{entryOnly:true})
  const get = doc.modules[0].entries.find(e=>e.name==='get')
  assert.equal(get.throws,true)
  assert.equal(get.params[0].type,'Json')
})

test('formatter retains comments and strings while normalizing syntax',t=>{
  const {file} = temp(t,'fn main(){let x=-1;print("a//b,🌍")} // note\n')
  const before = readFileSync(file,'utf8')
  const r = format(file)
  assert.notEqual(before,r.source)
  assert.match(r.source, /let x = -1;/)
  assert.match(r.source,/print\("a\/\/b,🌍"\)/)
  assert.ok(r.source.includes('// note'))
  assert.equal(readFileSync(file,'utf8'),before)
  assert.equal(format(file,{write:true}).source,r.source)
  assert.equal(format(file).changed,false)
})

test('rechecking catches a stale revision and ill-typed AST edits',t=>{
  const {file} = temp(t,'fn main() { let n = 2; print(show(n)) }')
  const {output} = analyze(file,'ast')
  const id = output.nodes.findIndex(n=>n.tag==='int')
  const args = {revision:output.revision,node:id,apply:true}
  const bad = checkedEdit(file,{...args,text:'"two"'})
  assert.equal(bad.applied,false)
  assert.equal(bad.diagnostics[0].code,'T001')
  assert.ok(checkedEdit(file,{...args,text:'9'}).applied)
  assert.throws(()=>checkedEdit(file,{...args,text:'3'}),/Stale/)
  assert.match(readFileSync(file,'utf8'), /n = 9/)
})

test('semantic rename updates references, leaving comments and strings alone',t=>{
  const {file} = temp(t,'fn main() { let title = "title"; print(title) } // title')
  const {output} = analyze(file,'ast')
  const id = output.nodes.findIndex(n=>n.tag==='let')
  const r = checkedEdit(file,{revision:output.revision,node:id,rename:true,text:'item',apply:true})
  assert.equal(r.applied,true)
  assert.equal(r.source,'fn main() { let item = "title"; print(item) } // title')
  assert.equal(r.edits.length,2)
})

test('verified fixes handle three stages and refuse a partial repair',t=>{
  const {file} = temp(t,'async fn main()! { let mut n = 2; sleep(n) }')
  const result = fix(file,{apply:true})
  assert.equal(result.ok,true)
  assert.equal(result.applied,true)
  assert.equal(result.source,'async fn main()! { let n = 2; await sleep(n)? }')
  const bad = 'async fn main()! { sleep(1); totally_unknown() }'
  writeFileSync(file,bad)
  assert.equal(fix(file,{apply:true}).applied,false)
  assert.equal(readFileSync(file,'utf8'),bad)
})

test('offline package integrity check and private symbol boundary',t=>{
  const {dir,file} = temp(t,'use math\nfn main() { print(show(math.double(12))) }')
  mkdirSync(join(dir,'deps'))
  const pkg = join(dir,'deps','math.brin')
  writeFileSync(pkg,'pub fn double(x: Int) -> Int { x * 2 }\nfn hidden() {}')
  const cmd = (...a)=>cli(['pkg',...a],{cwd:dir})
  assert.equal(cmd('add','math',pkg).status,0)
  assert.equal(cmd('verify').status,0)
  assert.equal(cli(['run',file]).stdout,'24\n')
  const vendored = join(dir,'vendor/math.brin')
  unlinkSync(vendored)
  assert.equal(cmd('install').status,0)
  writeFileSync(file,'use math\nfn main() { math.hidden() }')
  assert.equal(analyze(file).output.diagnostics[0].code,'M006')
  writeFileSync(vendored,'pub fn hidden() {}')
  assert.equal(cmd('verify').status,2)
  assert.throws(()=>analyze(file),/Integrity/)
  assert.equal(cmd('install').status,2)
  writeFileSync(vendored,readFileSync(pkg))
  assert.equal(cmd('remove','math').status,0)
  assert.deepEqual(JSON.parse(cmd('list').stdout).modules,{})
})

const request = (id,method,params={})=>({jsonrpc:'2.0',id,method,params})
function mcp(dir,calls,flags=[]) {
  const r=cli(['mcp','--root',dir,...flags],{input:calls.map(x=>JSON.stringify(x)).join('\n')+'\n'})
  assert.equal(r.status,0,r.stderr)
  return r.stdout.trim().split('\n').map(line=>JSON.parse(line))
}
test('MCP discovers APIs, guards edit rights, checks and tests',t=>{
  const {dir,file} = temp(t,'fn main() {}\ntest "sum" { assert 1 + 1 == 2 }')
  symlinkSync(join(root,'lib/core.brin'),join(dir,'link.brin'))
  const call = (id,name,args={})=>request(id,'tools/call',{name:'brin_'+name,arguments:{path:'main.brin',...args}})
  const replies = mcp(dir,[request(1,'initialize',{protocolVersion:'2025-06-18'}),request(2,'tools/list'),
    call(3,'check'),call(4,'ast'),call(5,'test'),call(6,'check',{path:'link.brin'}),
    request(7,'resources/read',{uri:'brin://lib/core'}),call(8,'fix',{apply:true})])
  assert.equal(replies[0].result.protocolVersion,'2025-06-18')
  assert.ok(replies[1].result.tools.some(t=>t.name==='brin_ast'))
  assert.equal(replies[2].result.structuredContent.ok,true)
  assert.equal(replies[4].result.isError,true)
  assert.equal(replies[5].result.isError,true)
  assert.match(replies[6].result.contents[0].text,/parse_int/)
  assert.equal(replies[7].result.isError,true)
  const {nodes,revision} = replies[3].result.structuredContent
  const node = nodes.find(n=>n.tag==='int' && n.text==='2').id
  const run = mcp(dir,[call(1,'test'),call(2,'edit',{node,text:'(1 + 1)',revision,apply:true}),
    call(3,'new',{path:'project',api:true}),call(4,'check',{path:'project/main.brin'})],['--allow-run','--write'])
  assert.equal(run[0].result.structuredContent.passed,1)
  assert.equal(run[1].result.structuredContent.applied,true)
  assert.ok(readFileSync(file,'utf8').includes('(1 + 1)'))
  assert.equal(run[2].result.structuredContent.ok,true)
  assert.equal(run[3].result.structuredContent.ok,true)
})

function lsp(dir,requests) {
  const framed = requests.map(x=>{
    const body=JSON.stringify(x)
    return 'Content-Length: '+Buffer.byteLength(body)+'\r\n\r\n'+body
  }).join('')
  const r = cli(['lsp','--root',dir],{input:framed})
  assert.equal(r.status,0,r.stderr)
  return r.stdout.split(/Content-Length: \d+\r\n\r\n/).filter(Boolean).map(s=>JSON.parse(s))
}
test('LSP uses unsaved UTF-16 buffers, hover, references and quick fixes',t=>{
  const {dir,file}=temp(t,'fn main() {}')
  const uri=pathToFileURL(file).href
  const text='fn main() { let value = "🍎"; print(value) }'
  const pos={line:0,character:text.lastIndexOf('value')+1}
  const q=(id,name,extra={})=>request(id,'textDocument/'+name,{textDocument:{uri},position:pos,...extra})
  const replies=lsp(dir,[request(1,'initialize'),q(undefined,'didOpen',{textDocument:{uri,version:1,text}}),
    q(2,'definition'),q(3,'hover'),q(4,'references',{context:{includeDeclaration:true}}),
    q(5,'rename',{newName:'fruit'}),q(6,'formatting'),
    q(undefined,'didChange',{contentChanges:[{text:'async fn main()! { sleep(1) }'}]}),
    q(7,'codeAction',{range:{start:{line:0,character:0},end:{line:0,character:28}}}),request(8,'shutdown')])
  const get=id=>replies.find(r=>r.id===id)?.result
  assert.equal(get(1).capabilities.positionEncoding,'utf-16')
  assert.equal(get(2).range.start.character,text.indexOf('value'))
  assert.match(get(3).contents.value,/Text/)
  assert.equal(get(4).length,2)
  assert.equal(get(5).changes[uri].length,2)
  assert.ok(get(6)[0].newText.includes('\n  let value'))
  assert.equal(get(7)[0].edit.changes[uri][0].newText,'await ')
  assert.ok(replies.some(r=>r.params?.diagnostics?.[0]?.code==='E001'))
})

test('development watcher keeps last good server on error and reloads a repair',{timeout:35000},async t=>{
  const {dir,file}=temp(t,readFileSync(join(root,'examples/hello.brin'),'utf8'))
  const src = readFileSync(file,'utf8')
  const child = spawn(process.execPath,[bin,'dev',file],{cwd:dir,env:{...process.env,BRIN_HOST:'127.0.0.1',BRIN_PORT:'0'},stdio:['ignore','ignore','pipe']})
  let log=''
  child.stderr.on('data',chunk=>{log+=chunk})
  async function waitFor(fn) {
    for(let i=0;i<180;i++) {if(fn())return; await delay(50)}
    throw Error(log)
  }
  const ports=()=>[...log.matchAll(/"port":(\d+)/g)].map(m=>Number(m[1]))
  const read=async port=>(await (await fetch('http://127.0.0.1:'+port+'/hello/Ada')).json()).greeting
  try {
    await waitFor(()=>ports().length===1)
    assert.equal(await read(ports()[0]),'Hello, Ada')
    writeFileSync(file,'fn main() {')
    await waitFor(()=>log.includes('P001'))
    assert.equal(await read(ports()[0]),'Hello, Ada')
    writeFileSync(file,src.replace('Hello, ','Hi, '))
    await waitFor(()=>ports().length===2)
    assert.equal(await read(ports()[1]),'Hi, Ada')
  } finally {
    if (child.exitCode===null) { const end=once(child,'exit'); child.kill('SIGTERM'); await end }
  }
})
test('unsaved modules resolve across buffers and completion recovers a partial record access',t=>{
  const {dir}=temp(t,'fn main() {}')
  const source = join(dir,'service.brin')
  const other = join(dir,'models.brin')
  const uri = pathToFileURL(source).href
  const open = (path,text)=>request(undefined,'textDocument/didOpen',
    {textDocument:{uri:pathToFileURL(path).href,version:1,text}})
  const body = 'use models\nfn name(person: models.Person) -> Text { person. }'
  const replies=lsp(dir,[request(1,'initialize'),
    open(other,'pub type Person { name: Text, age: Int }'),
    open(source,body),
    request(2,'textDocument/completion',{textDocument:{uri},position:{line:1,character:body.split('\n')[1].indexOf('person.')+7}}),
    request(undefined,'textDocument/didChange',{textDocument:{uri,version:2},contentChanges:[{text:body.replace('person. }','person.name }')}]}),
    request(3,'textDocument/definition',{textDocument:{uri},position:{line:1,character:body.split('\n')[1].indexOf('person.')+8}}),
    request(4,'shutdown')])
  assert.deepEqual(replies.find(r=>r.id===2)?.result.map(f=>f.label),['name','age'],JSON.stringify(replies))
  assert.equal(replies.find(r=>r.id===3)?.result.uri,pathToFileURL(other).href)
  assert.ok(replies.filter(r=>r.params?.uri===uri).at(-1).params.diagnostics.every(d=>d.severity!==1))
  assert.throws(()=>readFileSync(source),{code:'ENOENT'})
  assert.throws(()=>readFileSync(other),{code:'ENOENT'})
})

test('symbol docs, grammar and reproducible build flags work without loading a model', t=>{
  const {dir,file}=temp(t,'fn main() { print("ready") }')
  const sig='fn check(value: Int) -> Bool'
  const call=(id,name,args)=>request(id,'tools/call',{name:'brin_'+name,arguments:args})
  const r=mcp(dir,[call(1,'doc',{module:'brook',symbol:'post'}),call(2,'grammar',{signature:sig,typed:true})])
  const entries=r[0].result.structuredContent.modules[0].entries
  assert.equal(entries.length,1)
  assert.equal(entries[0].name,'post')
  assert.equal(entries[0].result,'Unit')
  assert.match(entries[0].description,/201/)
  const grammar=r[1].result.structuredContent.grammar
  assert.match(grammar,/^root ::= "fn check/)
  assert.equal(cli(['grammar','--typed','--signature',sig]).stdout,grammar)
  assert.notEqual(cli(['grammar','--typed','--signature','fn f(x: Blob) -> Text']).status,0)
  const output=join(dir,'deploy.mjs')
  assert.equal(cli(['build',file,'--no-map','-o',output]).status,0)
  const script=readFileSync(output,'utf8')
  assert.ok(!script.includes(dir))
  assert.doesNotMatch(script,/sourceMappingURL|\/\*@\d+:/)
  const ran=spawnSync(process.execPath,[output],{encoding:'utf8'})
  assert.equal(ran.stdout,'ready\n')
})
test('project checks use one revision, exclude unrelated files and include sibling failures',t=>{
  const {dir,file}=temp(t,'use models\n\nfn main() {\n  print(models.value())\n}\n\ntest "entry" {\n  assert true\n}\n')
  const helper=join(dir,'models.brin')
  const body='pub fn value() -> Text {\n  "ready"\n}\n\ntest "helper" {\n  assert true\n}\n'
  writeFileSync(helper,body)
  writeFileSync(join(dir,'unused.brin'),'test "outside graph" { assert false }')
  const verify=()=>JSON.parse(cli(['verify',dir,'--json']).stdout)
  const initial=verify()
  assert.equal(initial.ok,true,JSON.stringify(initial))
  assert.equal(initial.tests.total,2)
  assert.deepEqual(initial.formatting.changed,[])
  assert.equal(initial.revision,analyze(file,'check').output.revision)
  assert.equal(JSON.parse(cli(['test',file,'--json']).stdout).total,1)
  const call=request(1,'tools/call',{name:'brin_verify',arguments:{path:'main.brin'}})
  assert.equal(mcp(dir,[call])[0].result.isError,true)
  assert.equal(mcp(dir,[call],['--allow-run'])[0].result.structuredContent.tests.passed,2)
  writeFileSync(helper,body.replace('assert true','assert false'))
  const broken=verify()
  assert.equal(broken.ok,false)
  assert.equal(broken.tests.passed,1)
  assert.equal(broken.tests.results.at(-1).name,'models / helper')
  assert.notEqual(broken.revision,initial.revision)
  writeFileSync(helper,body.replace('  "ready"','let extra = 3\n"ready"'))
  const unclean=verify()
  assert.equal(unclean.ok,false)
  assert.equal(unclean.tests.ok,true)
  assert.deepEqual(unclean.formatting.changed,[helper])
  assert.equal(unclean.diagnostics[0].code,'W001')
  assert.equal(unclean.files[unclean.diagnostics[0].span.file],helper)
  writeFileSync(helper,body.replace('"ready"','true'))
  const invalid=verify()
  assert.equal(invalid.ok,false)
  assert.equal(invalid.tests,null)
  assert.equal(invalid.diagnostics[0].code,'T001')
})
