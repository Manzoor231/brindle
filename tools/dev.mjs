import { statSync, existsSync, unlinkSync, readdirSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { randomUUID } from 'node:crypto'
import { once } from 'node:events'
import { analyze, artifact, atomicWrite, report } from './compiler.mjs'
import { startChild } from './cli.mjs'

// A compile failure leaves the last checked service alive. Wait for its
// listener to drain before launching the replacement on the same port.
export async function develop(entry, args) {
  const dir = dirname(entry)
  const target = join(dir,'.brindle','dev-' + randomUUID() + '.mjs')
  let child, stopping = false, running = false, last = ''
  let paths = [entry]
  const fingerprint = () => {
    const names = readdirSync(dir).filter(x=>x.endsWith('.brin') || x==='brin.json' || x==='brin.lock')
    return [...new Set([...paths,...names.map(x=>join(dir,x))])].map(path=>{
      const s = statSync(path,{throwIfNoEntry:false,bigint:true})
      return path + ':' + s?.mtimeNs + ':' + s?.size
    }).join('\n')
  }
  async function stopChild() {
    if (!child || child.exitCode !== null || child.signalCode) return
    const end = once(child,'exit')
    child.kill('SIGTERM')
    const timer = setTimeout(()=>child.kill('SIGKILL'),4500)
    await end
    clearTimeout(timer)
  }
  async function reload() {
    if (stopping || running) return
    running = true
    try {
      const current = fingerprint()
      if (current === last) return
      last = current
      const {input,output} = analyze(entry,'emit')
      paths = output.files
      last = fingerprint()
      if (!output.ok) { report(output); return }
      const code = artifact(input,output)
      await stopChild()
      if (stopping) return
      atomicWrite(target,code)
      console.error(JSON.stringify({kind:'reload',revision:output.revision}))
      child = startChild(target, { debug:true,args })
    } catch (e) { console.error(e.message) }
    finally { running = false }
  }
  await new Promise(resolve=>{
    const timer = setInterval(reload,250)
    const stop = async()=>{
      if (stopping) return
      stopping = true
      clearInterval(timer)
      await stopChild()
      if (existsSync(target)) unlinkSync(target)
      process.off('SIGINT',stop)
      process.off('SIGTERM',stop)
      resolve()
    }
    process.once('SIGINT',stop)
    process.once('SIGTERM',stop)
    void reload()
  })
  return 0
}
