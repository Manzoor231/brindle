import { join, relative } from 'node:path'
import { mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync, mkdirSync } from 'node:fs'
import { once } from 'node:events'
import { spawn } from 'node:child_process'
import { createInterface } from 'node:readline'
import { analyze, artifact, lib, root } from './compiler.mjs'
import { publicDocs } from './inspect.mjs'

const check = process.argv.includes('--check')
const folder = join(root,'docs/api')
function save(file, data) {
  const body = JSON.stringify(data, null, 2) + '\n'
  if (check) {
    if (body !== readFileSync(file,'utf8')) throw Error('Outdated ' + relative(root,file) + '. Run npm run docs.')
  } else writeFileSync(file,body)
}

async function getSchema(file) {
  const {input,output} = analyze(file,'emit')
  if (!output.ok) throw Error(JSON.stringify(output.diagnostics))
  const dir = mkdtempSync(join(root,'.build/docs-'))
  const path = join(dir,'notes.mjs')
  writeFileSync(path,artifact(input,output))
  const app = spawn(process.execPath,[path],{
    cwd:dir, stdio:['ignore','ignore','pipe'],
    env:{BRIN_HOST:'127.0.0.1',BRIN_PORT:'0',BRIN_DB:':memory:',BRIN_POOL:'1',BRIN_LOG:'off'}
  })
  const end = once(app,'exit')
  const timeout=setTimeout(()=>app.kill('SIGKILL'),15000)
  try {
    for await (const line of createInterface({input:app.stderr})) {
      if (!line.includes('"kind":"listening"')) throw Error('Unexpected server message ' + line)
      const {port} = JSON.parse(line)
      const response = await fetch('http://127.0.0.1:' + port + '/openapi.json', {signal:AbortSignal.timeout(5000)})
      if (!response.ok) throw Error('OpenAPI response ' + response.status)
      const schema=await response.json()
      if (schema.openapi !== '3.1.0' || !schema.paths['/notes']?.post) throw Error('Expected the Notes API')
      return schema
    }
    throw Error('No listening event')
  } finally {
    if (app.exitCode === null) app.kill('SIGTERM')
    const [status,signal]=await end
    clearTimeout(timeout)
    rmSync(dir,{recursive:true,force:true})
    if (status !== 0) throw Error('Demo exited unexpectedly ' + (signal || status))
  }
}

const modules = []
if (!check) mkdirSync(folder,{recursive:true})
for (const file of readdirSync(lib).filter(f=>f.endsWith('.brin')).sort()) {
  const api = publicDocs(join(lib,file),{entryOnly:true})
  if (!api.ok) throw Error(JSON.stringify(api.diagnostics))
  const unit = api.modules[0]
  unit.path = 'lib/' + file
  for (const item of unit.entries) {
    if (!item.description || !item.signature) throw Error('Undocumented symbol ' + unit.name + '.' + item.name)
  }
  modules.push({name:unit.name,file:unit.name+'.json',entries:unit.entries.length,
    symbols:unit.entries.map(e=>e.name)})
  save(join(folder,unit.name+'.json'),api)
}
save(join(folder,'index.json'),{version:1,modules})
const schema = await getSchema(join(root,'examples/notes'))
save(join(root,'examples/notes/openapi.json'),schema)
console.log(check ? 'Verified' : 'Generated', modules.reduce((n,m)=>n+m.entries,0),
  'public declarations and',Object.keys(schema.paths).length,'OpenAPI paths')
