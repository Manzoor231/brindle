import { mkdtempSync, writeFileSync, rmSync } from 'node:fs'
import { spawnSync } from 'node:child_process'
import { dirname, join } from 'node:path'
import { artifact, analyze } from './compiler.mjs'

// Compile a single graph snapshot. Run its generated test module directly,
// with no CLI grandchild and no inherited service secrets or data locations.
export function checkProject(file,{verify=false,all=false}={}) {
  const {input,output}=analyze(file,verify?'verify':'emit',{tests:true,all:verify || all})
  const {version,files,revision,diagnostics}=output
  const base={version,files,revision,diagnostics}
  if (!output.ok) return {...base,ok:false,formatting:null,tests:null}
  const changed = verify ? input.sources.filter((s,i)=>s.source!==output.formatted[i]).map(s=>s.path) : []
  const temp=mkdtempSync(join(dirname(input.sources[0].path),'.brin-test-'))
  try {
    const exe=join(temp,'suite.mjs')
    writeFileSync(exe,artifact(input,output),{mode:0o600})
    const child=spawnSync(process.execPath,['--enable-source-maps',exe],{
      cwd:temp, timeout:30000, killSignal:'SIGKILL', maxBuffer:2*1024*1024, encoding:'utf8',
      env:{BRIN_HOST:'127.0.0.1',BRIN_PORT:'0'}
    })
    if (child.error) throw child.error
    const body=child.stdout.trim().split('\n').at(-1)
    if (!body) throw Error('No test report. ' + child.stderr.slice(-1024))
    const tests=JSON.parse(body)
    if (tests.kind!=='tests' || child.status!==(tests.ok ? 0 : 1)) throw Error('Invalid test report')
    if (!verify) return {...tests,revision}
    const ok=tests.ok && changed.length===0 && !diagnostics.length
    return {...base,ok,formatting:{ok:changed.length===0,changed},tests}
  } finally { rmSync(temp,{recursive:true,force:true}) }
}
