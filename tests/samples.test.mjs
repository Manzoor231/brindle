import test from 'node:test'
import assert from 'node:assert/strict'
import { readdirSync, mkdtempSync, writeFileSync, readFileSync, rmSync } from 'node:fs'
import { join, relative } from 'node:path'
import { spawnSync } from 'node:child_process'
import { analyze, artifact, root } from '../tools/compiler.mjs'
import { format } from '../tools/inspect.mjs'

function run(t, input, output) {
  const dir = mkdtempSync(join(root,'.build/samples-'))
  t.after(()=>rmSync(dir,{recursive:true,force:true}))
  const file = join(dir,'app.mjs')
  writeFileSync(file,artifact(input,output))
  const p = spawnSync(process.execPath,['--enable-source-maps',file],
    {cwd:dir,env:{BRIN_HOST:'127.0.0.1',BRIN_PORT:'0'},encoding:'utf8',timeout:15000,killSignal:'SIGKILL'})
  assert.ifError(p.error)
  assert.equal(p.status,0,p.stdout+p.stderr)
  return p.stdout.trim()
}

for (const group of ['lib','examples']) {
  const dir = join(root,group)
  for (const item of readdirSync(dir,{recursive:true,withFileTypes:true})) {
    if (!item.isFile() || !item.name.endsWith('.brin')) continue
    const file = join(item.parentPath,item.name)
    if (file.includes('/.brindle/')) continue
    test('shipped module ' + relative(root,file),t=>{
      const check=analyze(file,'lint')
      assert.deepEqual(check.output.diagnostics,[])
      assert.equal(format(file).changed,false, 'Run brin fmt '+file+' --write')
      const {output}=analyze(file,'parse',{only:true})
      const count=output.nodes.filter(n=>n.tag==='test').length
      if (group==='examples') assert.ok(count>0,'Include at least one test per demo module')
      if (!count) return
      const compiled=analyze(file,'emit',{tests:true})
      assert.equal(compiled.output.ok,true,JSON.stringify(compiled.output.diagnostics))
      const result = JSON.parse(run(t,compiled.input,compiled.output).split('\n').at(-1))
      assert.equal(result.passed,count,JSON.stringify(result.results))
    })
  }
}

for (const name of ['language','framework','README']) {
  const text=readFileSync(name==='README'?join(root,'README.md'):join(root,'docs',name+'.md'),'utf8')
  const blocks=[...text.matchAll(/\x60\x60\x60(?:text|brin)\n([\s\S]*?)\x60\x60\x60/g)]
  for (const [i,block] of blocks.entries()) {
    test('documentation snippet '+name+' #'+(i+1),t=>{
      const dir=mkdtempSync(join(root,'.build/manual-'))
      t.after(()=>rmSync(dir,{recursive:true,force:true}))
      const file=join(dir,'main.brin')
      const source=block[1]
      writeFileSync(file,source)
      const tests=/^test /m.test(source)
      const main=/^.*fn main\(/m.test(source)
      const {input,output}=analyze(file,tests||main?'emit':'check',{tests})
      assert.equal(output.ok,true,JSON.stringify(output.diagnostics))
      if (!source.includes('brook.listen(') && (tests || main)) {
        const line=run(t,input,output)
        if (tests) assert.equal(JSON.parse(line).ok,true)
        else assert.equal(line,name==='language'?'Check logs':'Ada')
      }
    })
  }
}
