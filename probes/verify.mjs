import { copyFileSync, mkdtempSync, mkdirSync, rmSync, unlinkSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { spawnSync } from 'node:child_process'
import assert from 'node:assert/strict'
const dir = dirname(fileURLToPath(import.meta.url))
const build = resolve(dir,'../.build')
mkdirSync(build,{recursive:true})
const cwd = mkdtempSync(join(build,'blood-probe-'))
function checked(command,args,expected=0) {
  const r = spawnSync(command,args,{cwd,encoding:'utf8',timeout:120000})
  assert.equal(r.status,expected,r.error?.message ?? (r.stdout+r.stderr))
  return r.stdout+r.stderr
}
const blood = process.env.BLOOD_BIN || 'blood'
try {
  for (const f of ['package.blood','main.blood']) copyFileSync(join(dir,f),join(cwd,f))
  const version = checked(blood,['--version']).trim()
  assert.match(version,/blood 0\.0\.28\b/)
  checked(blood,['check'])
  const tests = checked(blood,['test','--engine','native'])
  for (const mode of [[],['--dev']]) {
    checked(blood,['build',...mode,'-o','program'])
    assert.equal(checked('./program',[]),'hello from probe\n')
  }
  for (const [file,code] of [['failure','unhandled_failure'],['moved','use_after_move']]) {
    copyFileSync(join(dir,file+'.txt'),join(cwd,'negative.blood'))
    const report = checked(blood,['check'],1)
    assert.ok(report.includes(code),report)
    unlinkSync(join(cwd,'negative.blood'))
  }
  console.log(JSON.stringify({version, tests:tests.trim(),built:['dev','release'],
    rejected:['unhandled_failure','use_after_move']},null,2))
} finally {
  rmSync(cwd,{recursive:true,force:true})
}
