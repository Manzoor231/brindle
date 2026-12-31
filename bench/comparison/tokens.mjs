import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { getEncoding } from 'js-tiktoken'

const here = dirname(fileURLToPath(import.meta.url))
const o = getEncoding('o200k_base')
const c = getEncoding('cl100k_base')
const counts = s => ({bytes:Buffer.byteLength(s), o200k:o.encode(s).length, cl100k:c.encode(s).length})
const read = f=>readFileSync(join(here,f),'utf8')
const services = {}
for (const name of ['service.brin','service.go','express.mjs','hono.mjs','fastify.mjs','elysia.mjs','plain.mjs']) {
  const text = read(name)
  const common = name.endsWith('.mjs') ? read('common.mjs') : ''
  services[name] = {entry:counts(text), includingShared:counts(text+common)}
}
const examples = {
  Brindle: {
    expression:'fn twice(x: Int) -> Int { x * 2 }',
    record:'type User { id: Int, active: Bool }',
    sum:'fn sum(xs: List[Int]) -> Int {\n  var n = 0\n  for x in xs { n += x }\n  n\n}',
    identity:'fn id[T](x: T) -> T { x }'
  },
  TypeScript: {
    expression:'function twice(x: number): number { return x * 2 }',
    record:'type User = { id: number, active: boolean }',
    sum:'function sum(xs: number[]): number {\n  let n = 0\n  for (const x of xs) { n += x }\n  return n\n}',
    identity:'function id<T>(x: T): T { return x }'
  },
  Go: {
    expression:'func twice(x int) int { return x * 2 }',
    record:'type User struct { ID int; Active bool }',
    sum:'func sum(xs []int) int {\n  n := 0\n  for _, x := range xs { n += x }\n  return n\n}',
    identity:'func id[T any](x T) T { return x }'
  },
  Blood: {
    expression:'fn twice(x: i64) -> i64 { x * 2 }',
    record:'struct User { id: i64, active: bool }',
    sum:'fn sum(xs: Vec<i64>) -> i64 {\n  let n: i64 = 0\n  for x in xs { n += x }\n  n\n}',
    identity:'fn id<T>(move x: T) -> T { move x }'
  },
  Rust: {
    expression:'fn twice(x: i64) -> i64 { x * 2 }',
    record:'struct User { id: i64, active: bool }',
    sum:'fn sum(xs: &[i64]) -> i64 {\n  let mut n = 0;\n  for x in xs { n += x; }\n  n\n}',
    identity:'fn id<T>(x: T) -> T { x }'
  },
  Zig: {
    expression:'fn twice(x: i64) i64 { return x * 2; }',
    record:'const User = struct { id: i64, active: bool };',
    sum:'fn sum(xs: []const i64) i64 {\n  var n: i64 = 0;\n  for (xs) |x| { n += x; }\n  return n;\n}',
    identity:'fn id(x: anytype) @TypeOf(x) { return x; }'
  }
}
const snippets = {}
for (const [language,parts] of Object.entries(examples)) {
  const total = Object.values(parts).join('\n')
  snippets[language] = {
    total:counts(total),
    examples:Object.fromEntries(Object.entries(parts).map(([k,v])=>[k,{source:v,...counts(v)}]))
  }
}
const resultDir = join(here,'../results')
mkdirSync(resultDir,{recursive:true})
writeFileSync(process.argv[2] ?? join(resultDir,'tokens.json'),JSON.stringify({services,snippets},null,2)+'\n')
console.table(Object.fromEntries(Object.entries(snippets).map(([k,v])=>[k,v.total])))
console.table(Object.fromEntries(Object.entries(services).map(([k,v])=>[k,v.entry])))
