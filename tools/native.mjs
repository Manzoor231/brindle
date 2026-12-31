import { lstatSync, mkdirSync, mkdtempSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { spawnSync, spawn } from 'node:child_process'
import { root, atomicWrite } from './compiler.mjs'
import { waitChild } from './cli.mjs'

export function nativeSource(output) {
  if (!output.ok || !output.code) throw Error('Native emission requires a checked entry')
  return readFileSync(join(root,'runtime/native.blood'),'utf8') + output.code
}

function buildNative(source, dir, dev) {
  writeFileSync(join(dir,'main.blood'),source)
  writeFileSync(join(dir,'package.blood'),'Package { name: "nativeapp", version: "0.1.0", entry: "nativeapp.main" }\n')
  const blood = (...args)=>{
    const proc = spawnSync(process.env.BLOOD_BIN || 'blood',args,{
      cwd:dir,encoding:'utf8',timeout:300000,killSignal:'SIGKILL',maxBuffer:4*1024*1024
    })
    if (proc.error) throw Error('Native builds require Blood 0.0.28 and Clang 16+. ' + proc.error.message)
    if (proc.status!==0) throw Error('Blood native code generation failed. ' +
      (proc.stdout + proc.stderr).slice(-4096))
    return proc.stdout
  }
  if (!/^blood 0\.0\.28\b/.test(blood('--version'))) throw Error('Use Blood 0.0.28 for this target')
  const file = join(dir,'binary')
  blood('build', ...(dev ? ['--dev'] : []),'-o',file)
  return file
}

export async function nativeCommand(cmd, entry, input, output, flags, args) {
  const source = nativeSource(output)
  const save = cmd==='build'
  const blood = flags.target==='blood'
  const folder=join(dirname(entry),'.brindle')
  const file = resolve(flags.out ?? join(folder,input.entry+(blood?'.blood':'')))
  if (save && blood) {
    if (!file.endsWith('.blood')) throw Error('Blood source output must end in .blood')
    atomicWrite(file,source)
  } else {
    const parent = save ? dirname(file) : folder
    mkdirSync(parent,{recursive:true})
    const dir = mkdtempSync(join(parent,'.brin-native-'))
    try {
      if (save) {
        const old=lstatSync(file,{throwIfNoEntry:false})
        if (file.endsWith('.brin') || file.endsWith('.blood') || (old && (!old.isFile() || !(old.mode&0o111))))
          throw Error('Choose a new file or an existing executable for native output')
      }
      const binary = buildNative(source,dir,flags.dev)
      if (!save) return await waitChild(spawn(binary,args,{stdio:'inherit'}))
      renameSync(binary,file)
    } finally { rmSync(dir,{recursive:true,force:true}) }
  }
  console.log(flags.json ? JSON.stringify({ok:true,target:flags.target,file,revision:output.revision}) : file)
  return 0
}
