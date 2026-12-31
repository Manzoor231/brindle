import { build } from 'esbuild'
import { spawnSync } from 'node:child_process'
import { mkdirSync, renameSync, writeFileSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('../', import.meta.url))
const output = join(root, '.build')
mkdirSync(output, { recursive: true })
const flags = process.argv.slice(2)
function blood(...args) {
  const cmd = process.env.BLOOD_BIN || 'blood'
  const r = spawnSync(cmd, args, {
    cwd: join(root, 'compiler'), encoding: 'utf8',
    stdio: args[0] === '--version' ? 'pipe' : 'inherit'
  })
  if (r.error) throw Error('Blood 0.0.28 required. See README.md. ' + r.error.message)
  if (r.status !== 0) process.exit(r.status || 1)
  return r.stdout
}
if (!flags.includes('--host-only')) {
  const version = blood('--version')
  if (!/^blood 0\.0\.28\b/.test(version)) throw Error('Expected Blood 0.0.28, found ' + version.trim())
  blood('check')
  blood('test')
  blood('build', ...(flags.includes('--dev') ? ['--dev'] : []), '-o', join(output, 'brinc.next'))
  renameSync(join(output,'brinc.next'), join(output,'brinc'))
}
for (const name of ['pure', 'host']) {
  const result = await build({
    absWorkingDir: root, entryPoints: ['runtime/' + name + '.mjs'], bundle: true,
    format: 'esm', platform: 'node', target: 'node24', write: false,
    // Keep the emitted artifact independent of the consumer's node_modules.
    define: {'process.env.WS_NO_BUFFER_UTIL':'"1"', 'process.env.WS_NO_UTF_8_VALIDATE':'"1"'},
    external: ['bufferutil','utf-8-validate'],
    banner: name === 'host' ? { js: 'import {createRequire as _brinRequire} from "node:module";const require=_brinRequire(import.meta.url);' } : {}
  })
  const host = result.outputFiles[0].text
  if (!host.includes('function startBrindle(')) throw Error('Runtime entrypoint renamed')
  const notice = name === 'host' ?
    '/* ws license\n' + readFileSync(join(root, 'node_modules/ws/LICENSE'), 'utf8').replaceAll('*/', '* /') + '\n*/\n' : ''
  writeFileSync(join(output, name + '.mjs'), notice + host)
}
console.log('Prepared .build/brinc, .build/pure.mjs and .build/host.mjs')
