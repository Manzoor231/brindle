import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, rmSync, writeFileSync, symlinkSync, mkdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { spawn, spawnSync } from 'node:child_process'
import { once } from 'node:events'
import { createInterface } from 'node:readline'
import { randomBytes } from 'node:crypto'
import { WebSocket } from 'ws'
import { root } from '../tools/compiler.mjs'

const auth = s => ({ Authorization:'Bearer ' + s })
const editor = randomBytes(32).toString('hex')
const files = randomBytes(32).toString('hex')
const post = (v,token=editor,method='POST') => ({
  method, headers:{ ...auth(token), 'content-type':'application/json' }, body:JSON.stringify(v)
})
async function server(dir, vars={}) {
  const child = spawn(process.execPath,['--enable-source-maps',join(dir,'server.mjs')],{
    cwd:dir, stdio:['ignore','pipe','pipe'],
    env:{ ...process.env, BRIN_HOST:'127.0.0.1', BRIN_PORT:'0', BRIN_LOG:'on',
      BRIN_DB:'demo.sqlite', BRIN_POOL:'2', BRIN_FILES:join(dir,'files'), BRIN_DATA:join(dir,'data'),
      BRIN_TOKEN_EDITOR:editor, BRIN_TOKEN_FILES:files, ...vars }
  })
  const log = []
  const lines = createInterface({input:child.stderr})
  const info = await new Promise((resolve,reject) => {
    const timeout = setTimeout(()=> {child.kill('SIGKILL'); reject(Error('listen timeout'))},15000)
    child.on('exit',()=> { clearTimeout(timeout); reject(Error(log.join('\n'))) })
    lines.on('line',line=>{
      log.push(line)
      if (line.includes('"kind":"listening"')) { clearTimeout(timeout); resolve(JSON.parse(line)) }
    })
  })
  const url = 'http://127.0.0.1:' + info.port
  const get = (path,opts={}) => fetch(url + path,{signal:AbortSignal.timeout(8000),...opts})
  async function stop() {
    if (child.exitCode != null || child.signalCode) return
    const end = once(child,'exit')
    child.kill('SIGTERM')
    const timeout = setTimeout(()=>child.kill('SIGKILL'),6000)
    const [exit,signal] = await end
    clearTimeout(timeout)
    assert.equal(exit,0,signal ?? log.join('\n'))
  }
  return { child, url, log, get, stop }
}

test('live Brook notes API', {timeout: 75000}, async t=>{
  const dir = mkdtempSync(join(root,'.build/http-'))
  let svc
  t.after(async()=> { await svc?.stop(); rmSync(dir,{recursive:true,force:true}) })
  const built = spawnSync(process.execPath,[join(root,'bin/brin'),'build',join(root,'examples/notes'),'-o',join(dir,'server.mjs')],{encoding:'utf8'})
  assert.equal(built.status,0,built.stdout+built.stderr)
  svc = await server(dir)
  const { get } = svc
  await t.test('request id, headers, middleware, HEAD and methods', async()=>{
    assert.equal((await (await get('/')).json()).openapi,'/openapi.json')
    const r = await get('/health')
    assert.deepEqual(await r.json(),{ok:true})
    assert.match(r.headers.get('x-request-id'),/^[a-f0-9-]{36}$/)
    assert.equal(r.headers.get('x-content-type-options'),'nosniff')
    assert.equal(r.headers.get('cache-control'),'no-store')
    assert.equal(r.headers.get('x-api'),'notes-v1')
    assert.equal((await get('/health',{method:'HEAD'})).status,200)
    const rejected = await get('/health',{method:'PUT'})
    assert.equal(rejected.status,405)
    assert.equal(rejected.headers.get('allow'),'GET, HEAD')
    assert.equal((await get('/notes/1',{method:'POST'})).headers.get('allow'),'GET, HEAD, PUT, DELETE')
    assert.equal((await get('/unknown')).status,404)
  })
  await t.test('automatic OpenAPI captures the declared body, result and roles',async()=>{
    const spec = await (await get('/openapi.json')).json()
    assert.equal(spec.openapi,'3.1.0')
    const route = spec.paths['/notes'].post
    assert.deepEqual(route.security,[{bearer:[]}])
    assert.equal(route['x-role'],'editor')
    const body = route.requestBody.content['application/json'].schema
    assert.deepEqual(body.required,['title','body'])
    assert.equal(body.additionalProperties,false)
    assert.deepEqual(spec.paths['/notes'].get.parameters,[{
      name:'limit',in:'query',required:false,schema:{type:'integer',minimum:1,maximum:100,default:20}
    }])
    for (const method of ['get','put','delete']) {
      const id=spec.paths['/notes/{id}'][method].parameters[0]
      assert.deepEqual(id,{name:'id',in:'path',required:true,
        schema:{type:'integer',minimum:1,maximum:Number.MAX_SAFE_INTEGER}})
    }
    assert.equal(route.responses['201'].content['application/json'].schema.properties.id.type,'integer')
  })
  await t.test('auth before input parsing, with distinct roles',async()=>{
    const denied = await get('/notes',{method:'POST'})
    assert.equal(denied.status,401)
    assert.equal(denied.headers.get('www-authenticate'),'Bearer')
    assert.equal((await get('/notes',post({},'bad'))).status,401)
    // The authorization check precedes parameter validation and body reads.
    assert.equal((await get('/notes/bad',{method:'PUT'})).status,401)
    assert.equal((await get('/notes/bad',{method:'PUT',headers:auth(editor)})).status,400)
    assert.equal((await get('/notes',post({},files))).status,403)
    assert.equal((await get('/files/secret.txt',{headers:auth(editor)})).status,403)
  })
  await t.test('strict decoding, media type, routes and request limits', async()=>{
    for (const invalid of [{},{title:4,body:'v'},{title:'t',body:'v',extra:0},{title:' ',body:'v'},null,[]]) {
      const r = await get('/notes',post(invalid))
      assert.equal(r.status,400,JSON.stringify(invalid))
    }
    const bad = await get('/notes',post({title:'OK',body:3}))
    assert.equal((await bad.json()).message,'$.body must be Text')
    assert.equal((await get('/notes',{...post(null),body:'{'})).status,400)
    assert.equal((await get('/notes',{method:'POST',headers:auth(editor),body:'hi'})).status,415)
    assert.equal((await get('/notes',post({title:'a',body:'x'.repeat(70000)}))).status,413)
    for (const path of ['/notes/xyz','/notes/0','/notes/01','/notes/%2f','/notes/%ZZ','/notes?limit=0','/notes?limit=101','/notes?limit=','/notes?limit=02','/notes?limit=-1','/notes?limit=3e1','/notes/9007199254740992','/notes?limit=2&limit=1','/notes?x=%ZZ','/notes?x=%C2','/notes?x=%00','/notes?%78=1&x=2','/notes/%0a']) {
      assert.equal((await get(path)).status,400,path)
    }
  })
  await t.test('rejects duplicate and escaped duplicate fields before a controller runs',async()=>{
    for (const body of ['{"title":"a","title":"b","body":""}', '{"title":"a","\\u0074itle":"b","body":""}']) {
      const r = await get('/notes',{...post(null), body})
      assert.equal(r.status,400)
      assert.equal((await r.json()).message,'Duplicate JSON field')
    }
    const invalid = post({title:'test',body:'abc'})
    invalid.headers['content-type']='application/json; charset=utf-16'
    assert.equal((await get('/notes', invalid)).status,415)
    assert.deepEqual(await (await get('/notes')).json(),[])
  })
  let id
  await t.test('CRUD uses parameter binding, caching and invalidation',async()=>{
    const draft = {title:"Ada's notebook",body:'東京 /🌱'}
    const r = await get('/notes',post(draft))
    assert.equal(r.status,201)
    const note = await r.json()
    id = note.id
    assert.deepEqual(note,{...draft,id:1})
    assert.deepEqual(await (await get('/notes/'+id)).json(),note)
    assert.deepEqual(await (await get('/notes/'+id)).json(),note)
    const edited = {title:'Revised',body:'hello'}
    assert.equal((await get('/notes/'+id,post(edited,editor,'PUT'))).status,200)
    assert.deepEqual(await (await get('/notes/'+id)).json(),{id,...edited})
    assert.deepEqual(await (await get('/notes?limit=1')).json(),[{id,...edited}])
  })
  await t.test('concurrent requests use both pool slots without losing writes',async()=>{
    const replies = await Promise.all(Array.from({length:16},(_,i)=>get('/notes',post({title:'Item '+i,body:'checked'}))))
    const values = await Promise.all(replies.map(r=>r.json()))
    assert.equal(new Set(values.map(v=>v.id)).size,16,JSON.stringify(values))
    assert.ok(replies.every(r=>r.status===201))
    assert.equal((await (await get('/notes')).json()).length,17)
    assert.equal((await (await get('/notes?limit=2')).json()).length,2)
    assert.equal((await (await get('/notes?limit=100')).json()).length,17)
  })
  await t.test('protected file handling confines names and rejects links',async()=>{
    const data = 'tiny\nβ'
    const r = await get('/files/a.txt',post({data},files,'PUT'))
    assert.deepEqual(await r.json(),{bytes:Buffer.byteLength(data)})
    const read = await get('/files/a.txt',{headers:auth(files)})
    assert.equal(await read.text(),data)
    assert.match(read.headers.get('content-disposition'),/^attachment;/)
    assert.equal((await get('/files/a%2Fb',{headers:auth(files)})).status,400)
    writeFileSync(join(dir,'outside'),'private')
    symlinkSync(join(dir,'outside'),join(dir,'files','link'))
    const link = await get('/files/link',{headers:auth(files)})
    assert.ok(link.status>=400)
    assert.doesNotMatch(await link.text(),/private|stack|outside/)
    assert.equal(readFileSync(join(dir,'outside'),'utf8'),'private')
  })
  await t.test('SSE arrives in order and WebSockets echo text',async()=>{
    const sse = await get('/events')
    assert.match(sse.headers.get('content-type'),/^text\/event-stream/)
    const reader = sse.body.getReader()
    const first = await reader.read()
    assert.match(Buffer.from(first.value).toString(),/sequence":1/)
    let all = Buffer.from(first.value).toString()
    for (;;) {
      const next = await reader.read()
      if (next.done) break
      all += Buffer.from(next.value).toString()
    }
    assert.equal(all,'data: {"sequence":1}\n\ndata: {"sequence":2}\n\ndata: {"sequence":3}\n\n')
    const uri = svc.url.replace('http:', 'ws:') + '/echo'
    const ws = new WebSocket(uri,{handshakeTimeout:5000})
    try {
      await once(ws,'open')
      const msg = once(ws,'message',{signal:AbortSignal.timeout(5000)})
      ws.send('hello 🌱')
      assert.equal((await msg)[0].toString(),'hello 🌱')
    } finally { ws.close() }
    const denied = new WebSocket(uri,{origin:'https://elsewhere.invalid',handshakeTimeout:5000})
    const [error] = await new Promise(resolve=>denied.on('error',e=>resolve([e])))
    assert.match(error.message,/403/)
  })
  await t.test('restart preserves committed data and runs migrations again',async()=>{
    await svc.stop()
    assert.ok(svc.log.some(line=>line.includes('"route":"/notes/:id"')))
    assert.ok(!svc.log.join('').includes(editor))
    assert.ok(!svc.log.join('').includes(files))
    svc = await server(dir)
    const r = await svc.get('/notes/'+id)
    assert.equal((await r.json()).title,'Revised')
    assert.equal((await svc.get('/notes/'+id,{method:'DELETE',headers:auth(editor)})).status,200)
    assert.equal((await svc.get('/notes/'+id)).status,404)
  })
  await t.test('unset and undersized credentials fail closed',async()=>{
    await svc.stop()
    svc = await server(dir,{BRIN_TOKEN_EDITOR:'short',BRIN_TOKEN_FILES:''})
    assert.equal((await svc.get('/notes',post({},'short'))).status,401)
    assert.equal((await svc.get('/files/a.txt',{headers:auth('')})).status,401)
  })
})
