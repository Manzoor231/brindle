import { readFileSync, existsSync, readdirSync } from 'node:fs'
import { dirname, join, relative, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import assert from 'node:assert/strict'

const root=fileURLToPath(new URL('../',import.meta.url))
const files=['README.md','AGENTS.md','bench/README.md','probes/README.md',
  ...readdirSync(join(root,'docs')).filter(k=>k.endsWith('.md')).map(n=>'docs/'+n)]
let checked=0
for (const file of files) {
  const text=readFileSync(join(root,file),'utf8')
    .replace(/\x60{3}[\s\S]*?\x60{3}/g,'')
    .replace(/\x60[^\x60\n]*\x60/g,'')
  for (const item of text.matchAll(/\[[^\]]*\]\(([^) ]+)\)/g)) {
    const url=item[1]
    if (/^https?:\/\//.test(url)) continue
    const path=decodeURIComponent(url.split('#')[0])
    const actual=resolve(root,dirname(file),path)
    assert.ok(!relative(root,actual).startsWith('..') && existsSync(actual),file+' missing link '+url)
    checked++
  }
}
console.log('Verified',checked,'local documentation links')
