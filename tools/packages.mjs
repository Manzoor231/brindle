import { resolve, join, relative, dirname, basename } from 'node:path'
import { realpathSync, existsSync, mkdirSync, lstatSync, unlinkSync } from 'node:fs'
import { readManifest, digest, atomicWrite, readText, identifier, lib, inside } from './compiler.mjs'

// Local, single-file packages. Resolution is offline and content locked.
// Installation copies data only. There are no lifecycle scripts.
export function packages(dir, [verb, name, path]) {
  const root = realpathSync(dir)
  const {manifest,lock,file,lockPath} = readManifest(root)
  const deps = Object.assign(Object.create(null), manifest.dependencies ?? {})
  const entries = Object.assign(Object.create(null), lock.modules)
  const vendor = join(root, 'vendor')
  function validate(key) {
    if (!identifier(key) || key === '__proto__' || existsSync(join(lib,key+'.brin')) || existsSync(join(root,key+'.brin')))
      throw Error('Invalid or conflicting package name: ' + key)
  }
  function save() {
    atomicWrite(file, JSON.stringify({...manifest,dependencies:deps},null,2)+'\n')
    atomicWrite(lockPath, JSON.stringify({version:1,modules:entries},null,2)+'\n')
  }
  function copy(key) {
    validate(key)
    const source = deps[key]
    if (typeof source !== 'string' || !source.endsWith('.brin')) throw Error('Only local .brin source packages are supported')
    const body = readText(resolve(root,source))
    const hash = digest(body)
    if (verb === 'install' && (entries[key]?.sha256 !== hash || entries[key].source !== source))
      throw Error('Package changed or missing from lock. Use pkg add to review and replace it.')
    mkdirSync(vendor,{recursive:true})
    if (!inside(root,realpathSync(vendor)) || lstatSync(vendor).isSymbolicLink()) throw Error('Unsafe vendor directory')
    const dest = join(vendor,key+'.brin')
    if (existsSync(dest) && (!entries[key] || digest(readText(dest)) !== entries[key].sha256))
      throw Error('Refusing to overwrite an untracked or modified vendored module')
    atomicWrite(dest,body)
    entries[key] = {source,sha256:hash}
  }
  if (verb === 'add') {
    validate(name)
    if (!path) throw Error('Usage: brin pkg add NAME FILE.brin')
    deps[name] = relative(root,realpathSync(path))
    copy(name)
    save()
  } else if (verb === 'install') {
    for (const key of Object.keys(deps)) copy(key)
  } else if (verb === 'verify') {
    for (const key of Object.keys(deps)) {
      validate(key)
      const dest = join(vendor,key+'.brin')
      if (!inside(root,realpathSync(dest)) || entries[key]?.source !== deps[key] || entries[key]?.sha256 !== digest(readText(dest)))
        throw Error('Integrity check failed: ' + key)
    }
  } else if (verb === 'remove') {
    validate(name)
    if (!Object.hasOwn(deps,name)) throw Error('No such dependency')
    const dest = join(vendor,name+'.brin')
    if (existsSync(dest)) {
      if (!inside(root,realpathSync(dest)) || !lstatSync(dest).isFile() || digest(readText(dest))!==entries[name]?.sha256)
        throw Error('Preserving modified dependency')
      unlinkSync(dest)
    }
    delete deps[name]
    delete entries[name]
    save()
  } else if (verb !== 'list') throw Error('Use pkg add, install, list, verify or remove')
  return {version:1,ok:true,modules:entries}
}
