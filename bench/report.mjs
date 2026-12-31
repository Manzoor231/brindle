import { readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import assert from 'node:assert/strict'
import tasks from './ai/backend.mjs'

const dir=dirname(fileURLToPath(import.meta.url))
const read=name=>readFileSync(join(dir,name),'utf8')
const get=name=>JSON.parse(read(name+'.json'))
const check=process.argv.includes('--check')
const save=(name,body)=>{
  const path=join(dir,'../docs/'+name)
  if (check) assert.ok(readFileSync(path,'utf8')===body,'Regenerate '+name+' using node bench/report.mjs')
  else writeFileSync(path,body)
}
const fmt=n=>Math.round(n).toLocaleString('en-US')
const median=xs=>{
  const a=[...xs].sort((a,b)=>a-b)
  return (a[Math.floor((a.length-1)/2)]+a[Math.floor(a.length/2)])/2
}
const table=rows=>rows.map(row=>'| '+row.join(' | ')+' |').join('\n')
const scores=get('ai/backend-scores')
const typed=get('ai/typed-scores')
const followup=get('ai/bounded-scores')
const responses=name=>read('ai/'+name+'-responses.jsonl').trim().split('\n').map(line=>JSON.parse(line))
const plain=responses('backend')
const guided=responses('typed')
const bounded=responses('bounded')
const http=get('results/http-release'), compilation=get('results/compile-final')
const batch=get('results/batch'), counts=get('results/tokens')
const human={ 'service.brin':'Brook', 'service.go':'Go', 'plain.mjs':'Node','express.mjs':'Express',
  'hono.mjs':'Hono','fastify.mjs':'Fastify','elysia.mjs':'Elysia' }

assert.equal(http.runs.length,70)
assert.equal(http.summary.length,14)
assert.equal(http.runs.reduce((n,r)=>n+r.errors,0),0)
for(const r of http.summary) {
  const samples=http.runs.filter(x=>x.framework===r.framework && x.route===r.route)
  assert.equal(samples.length,5)
  assert.equal(new Set(samples.map(s=>s.block)).size,5)
  for(const key of ['rps','p95us','p99us','idle_KiB','peak_KiB'])
    assert.ok(Math.abs(r[key]-median(samples.map(x=>x[key])))<0.01)
}
assert.equal(compilation.runs.length,120)
for(const r of compilation.summary) {
  const subset=compilation.runs.filter(x=>x.n===r.n && x.mode===r.mode)
  assert.equal(subset.length,5)
  assert.equal(r.ms,median(subset.map(x=>x.ms)))
}
for (const r of batch.summary) {
  const subset=batch.runs.filter(x=>x.framework===r.target)
  assert.equal(subset.length,13)
  assert.equal(r.ms,median(subset.map(x=>x.ms)))
}
const profiles=[
  ['Brindle',scores,plain,'Brindle'],
  ['Brindle + typed grammar',typed,guided,'Brindle'],
  ['TypeScript',scores,plain,'TypeScript'],
  ['Revised grammar · follow-up',followup,bounded,'Brindle']
]
const ai=profiles.map(([name,set,raw,language])=>{
  const summary=set.summary[language]
  const attempts=set.attempts.filter(a=>a.language===language)
  assert.equal(tasks.length,summary.tasks)
  assert.equal(attempts.filter(a=>a.compiled).length,summary.compiled)
  assert.equal(attempts.filter(a=>a.passed).length,summary.passed)
  return {name,...summary,rows:tasks.map(task=>{
    const row=raw.find(x=>x.language===language && x.id===task.id)
    const result=attempts.find(x=>x.id===task.id)
    assert.ok(row.input.endsWith(task.description))
    if(set===typed || set===followup) assert.equal(row.input,plain.find(x=>x.language===language && x.id===task.id).input)
    return {...result,output:row.output}
  })}
})
assert.deepEqual(bounded.filter(row=>row.output!==guided.find(x=>x.id===row.id).output).map(r=>r.id),[23])
assert.equal(ai[3].compiled,24)
assert.equal(ai[3].passed,13)
function paired(field) {
  const n=(a,b)=>ai[0].rows.filter((r,i)=>r[field]===a && ai[1].rows[i][field]===b).length
  return [n(false,true),n(true,false),n(true,true),n(false,false)]
}
const [newComp,lostComp,sameComp]=paired('compiled')
const [newPass,lostPass,both,neither]=paired('passed')
const aiSummary=table([
  ['Mode','Compiled','All cases passed','Mean prompt tokens','Mean answer tokens'],
  ['---','---:','---:','---:','---:'],
  ...ai.map(r=>[r.name,r.compiled+'/'+r.tasks,r.passed+'/'+r.tasks,r.meanPromptTokens.toFixed(2),r.meanResponseTokens.toFixed(2)])
])
const compilationChange=lostComp
  ? 'Only the constrained answer compiled on '+newComp+' tasks. Only the unconstrained answer compiled on '+lostComp+'.'
  : 'With the grammar, the model produced compilable answers on '+newComp+' additional tasks and all '+sameComp+' tasks where its unconstrained answer compiled.'
const pairedText=compilationChange+' Both passed on '+both+' tasks, only the constrained answer passed on '+newPass+', only the unconstrained answer passed on '+lostPass+', and neither passed on '+neither+'.'
const row=(name,route)=>http.summary.find(r=>r.framework===name && r.route===route)
const range=route=>{const r=row('Brook',route);return fmt(r.min_rps)+'–'+fmt(r.max_rps)}
const web=table([...new Set(http.summary.map(r=>r.framework))].map(name=>[name,...['get','post'].flatMap(route=>{
  const s=row(name,route)
  return [fmt(s.rps),(s.p95us/1000).toFixed(2),(s.peak_KiB/1024).toFixed(1)]
})]))
const cli=compilation.summary.find(r=>r.n===1000 && r.mode==='brin check')
const tsc=compilation.summary.find(r=>r.n===1000 && r.mode==='tsc check')
const less=key=>((1-cli[key]/tsc[key])*100).toFixed(1)+'%'
const checkComparison='For 1,000 generated functions, the median end-to-end Brindle check took **'+less('ms')+' less time** and had **'+less('peak_KiB')+' lower peak RSS** than the TypeScript check. This compares the two command-line tools on the same small task. It does not predict editor latency on a large application.'
const stages=[...new Set(compilation.summary.map(r=>r.mode))]
const build=table(stages.map(name=>{
  const matches=compilation.summary.filter(r=>r.mode===name).sort((a,b)=>a.n-b.n)
  return [name,...matches.map(r=>r.ms.toFixed(2)),(matches.at(-1).peak_KiB/1024).toFixed(1)]
}))
const payload={ai,tasks:tasks.map(t=>t.description),http:http.summary,compile:compilation.summary,
  batch:batch.summary,tokens:Object.entries(counts.services).map(([file,r])=>({name:human[file],...r})),
  calls:http.runs.reduce((s,r)=>s+r.ok,0)}
const fields={
  AI:aiSummary, PAIRED:pairedText, CHECKS:checkComparison, TOTAL:fmt(payload.calls),HTTP:web,
  GETRANGE:range('get'),POSTRANGE:range('post'),COMPILE:build,
  BATCH:table(batch.summary.map(s=>[s.target,s.ms.toFixed(2),s.min_ms.toFixed(2)+'–'+s.max_ms.toFixed(2),s.cpu_ms.toFixed(2)])),
  SNIPPETS:table(Object.entries(counts.snippets).map(([name,r])=>[name,r.total.bytes,r.total.o200k,r.total.cl100k])),
  SERVICES:table(payload.tokens.map(r=>[r.name,r.entry.o200k,r.includingShared.o200k,r.entry.cl100k,r.includingShared.cl100k]))
}
const document=read('report.md.in').replace(/@@([A-Z]+)@@/g,(_,k)=>{assert.ok(Object.hasOwn(fields,k),k);return fields[k]})
save('benchmarks.md',document)
save('benchmarks.html',read('dashboard.html.in').replace('@@DATA@@',()=>JSON.stringify(payload).replaceAll('<','\\u003c')))
console.log(check?'Verified':'Generated',payload.calls,'HTTP responses,',compilation.runs.length,'compile runs,',
  batch.runs.length,'batch executions and',tasks.length*profiles.length,'backend attempts')
