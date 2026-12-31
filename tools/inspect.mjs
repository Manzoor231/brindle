import { join, dirname } from 'node:path'
import { existsSync } from 'node:fs'
import { analyze, atomicWrite, compiler, lib, findEntry, identifier, readText } from './compiler.mjs'

const declKinds = new Set(['type','fn','let','var','param','field','generic','for','try'])
const refKinds = new Set(['name','member','typeRef','named','assign'])
const bytes = (s,a,b) => Buffer.from(s).subarray(a,b).toString('utf8')
function sourceOf(file,n) { return bytes(file.source,n.span.start.offset,n.span.end.offset) }

export function libraryFile(name) {
  const local = join(lib,name + '.brin')
  return identifier(name) && existsSync(local) ? local : findEntry(name)
}

export function signature(input, output, id) {
  const node = output.nodes[id]
  const file = input.sources[node.span.file]
  const body = node.tag === 'fn' && !node.native ? output.nodes[node.kids.at(-1)] : null
  return bytes(file.source,node.span.start.offset,body?.span.start.offset ?? node.span.end.offset)
    .trim().replace(/\s+/g,' ')
}

export function api(input, output, { all=false, entryOnly=false }={}) {
  const modules = []
  for (const root of output.roots) {
    const unit = output.nodes[root]
    const file = input.sources[unit.span.file]
    if (entryOnly && file.name !== input.entry) continue
    const entries = []
    const lines = file.source.split('\n')
    for (const id of unit.kids) {
      const n = output.nodes[id]
      if (!['fn','type'].includes(n.tag) || (!n.exposed && !(all && file.name === input.entry))) continue
      const comment = []
      for (let i=n.span.start.line-2; i>=0 && /^\s*\/\//.test(lines[i]); i--)
        comment.unshift(lines[i].replace(/^\s*\/\/\/?\s?/, '').trimEnd())
      const params = n.kids.filter(child=>['field','param','generic'].includes(output.nodes[child].tag))
        .map(child => {
          const p = output.nodes[child]
          return { name:p.text, kind:p.tag, type:sourceOf(file,p).split(':').slice(1).join(':').trim() || null }
        })
      const result = n.tag === 'fn' ? (n.kids.at(-2) ? sourceOf(file,output.nodes[n.kids.at(-2)]) : 'Unit') : null
      entries.push({name:n.text,kind:n.tag,node:id,result,signature:signature(input,output,id),description:comment.join('\n'),
        exported:n.exposed, async:n.is_async, throws:n.throws, params, span:n.site})
    }
    modules.push({name:file.name,path:file.path,entries})
  }
  return {version:1, ok:output.ok, revision:output.revision, modules, diagnostics:output.diagnostics}
}

export function inspectFile(file) {
  const {input,output} = analyze(file,'ast')
  return { ...output, modules:input.sources.map(s=>s.name) }
}

export function publicDocs(file, options={}) {
  const {input,output} = analyze(file,'ast')
  const doc = api(input,output,options)
  if (options.symbol !== undefined) {
    if (!identifier(options.symbol)) throw Error('Expected a symbol name')
    for (const m of doc.modules) m.entries = m.entries.filter(e=>e.name === options.symbol)
    if (doc.ok && !doc.modules.some(m=>m.entries.length)) throw Error('Unknown symbol ' + options.symbol)
  }
  return doc
}

export function textEdit(source, edits) {
  let buf = Buffer.from(source)
  let last = buf.length + 1
  for (const e of [...edits].sort((a,b)=>b.span.start.offset-a.span.start.offset)) {
    const from = e.span.start.offset, to = e.span.end.offset
    if (from<0 || to<from || to>buf.length || to>last) throw Error('Overlapping or invalid edits')
    buf = Buffer.concat([buf.subarray(0,from),Buffer.from(e.text),buf.subarray(to)])
    last = from
  }
  return new TextDecoder('utf-8',{fatal:true}).decode(buf)
}

export function renameEdits(output, node, text, file=0) {
  if (!identifier(text)) throw Error('Expected an identifier')
  const {nodes, facts} = output
  const n = nodes[node]
  const decl = n && declKinds.has(n.tag) ? node : facts[node]?.target
  const def = nodes[decl]
  if (!def || !declKinds.has(def.tag) || def.span.file !== file) throw Error('Select a declaration in this source file')
  const edits = []
  for (let id=1; id<nodes.length; id++) {
    const cur = nodes[id]
    if (id !== decl && !(refKinds.has(cur.tag) && facts[id]?.target === decl)) continue
    if (cur.site.file !== file) throw Error('Rename affects another file. Edit the project as a unit.')
    edits.push({span:cur.site, text})
  }
  return edits
}

export function checkedEdit(entry, { revision, node, text, rename=false, apply=false }) {
  const current = analyze(entry,'ast')
  const { output, input } = current
  if (output.revision !== revision) throw Error('Stale AST. Inspect the current revision before editing.')
  if (!output.ok) throw Error('Resolve diagnostics with brin fix or edit the source before refactoring')
  const n = output.nodes[node]
  if (!Number.isSafeInteger(node) || node <= 0 || !n || n.span.file !== 0 || n.tag === 'module')
    throw Error('Select a source node in the entry module')
  if (typeof text !== 'string' || Buffer.byteLength(text)>65536) throw Error('Expected replacement text up to 64 KiB')
  const file = input.sources[0]
  if (file.trusted) throw Error('Automatic edits are disabled for the toolchain library')
  const edits = rename ? renameEdits(output,node,text) : [{span:n.span,text}]
  const source = textEdit(file.source, edits)
  const next = analyze(entry,'ast',{overlay:new Map([[file.path,source]])}).output
  if (next.ok && rename) {
    // All previous bindings must still resolve to the same declaration id.
    // A rename cannot change the tree shape or capture a different variable.
    if (next.nodes.length !== output.nodes.length || output.facts.some((f,i)=>next.facts[i]?.target!==f.target))
      throw Error('Rename changes name resolution')
  }
  if (next.ok && apply) {
    if (analyze(entry,'check').output.revision !== revision) throw Error('Project changed during validation')
    atomicWrite(file.path,source,file.source)
  }
  return {ok:next.ok, before:revision, revision:next.revision, applied:next.ok && apply, edits,
    source, files:next.files, diagnostics:next.diagnostics}
}

export function fix(entry, {apply=false}={}) {
  const initial = analyze(entry, 'lint')
  const file = initial.input.sources[0]
  if (file.trusted) throw Error('Automatic edits are disabled for the toolchain library')
  let source = file.source
  let next = initial.output
  let count = 0
  const seen = new Set()
  for (let i=0; i<12; i++) {
    const edits = next.diagnostics.filter(d=>d.fix && d.fix.span.file===0 && ['E001','E003','P010','T013','W002','P001'].includes(d.code)).map(d=>d.fix)
    if (!edits.length || seen.has(source)) break
    seen.add(source)
    source = textEdit(source, edits)
    count += edits.length
    next = analyze(entry,'lint',{overlay:new Map([[file.path,source]])}).output
  }
  const changed = file.source !== source
  if (apply && changed && next.ok) {
    if (analyze(entry,'check').output.revision !== initial.output.revision) throw Error('Project changed during fix')
    atomicWrite(file.path, source, file.source)
  }
  return {ok:next.ok, changed, count, applied:apply && changed && next.ok, source, files:next.files,
    revision:next.revision,diagnostics:next.diagnostics}
}

function treeShape(output) {
  return JSON.stringify(output.nodes.map(({site,span,...n})=>n))
}
export function format(file, {write=false,overlay=new Map()}={}) {
  const {input,output} = analyze(file,'fmt',{only:true,overlay})
  if (!output.ok) return output
  const text = output.formatted[0]
  const src = input.sources[0]
  const changed = src.source !== text
  if (changed) {
    const before = compiler({...input,action:'parse'})
    const after = compiler({...input,action:'parse',sources:[{...src,source:text}]})
    if (!after.ok || treeShape(before) !== treeShape(after)) throw Error('Formatting changed the parse tree')
    if (write) atomicWrite(src.path,text,src.source)
  }
  return {ok:true, source:text, changed, files:output.files, diagnostics:[]}
}

// Source positions at the protocol boundary are zero-based UTF-16.
export function position(p) { return {line:p.line-1,character:p.column-1} }
export function range(span) { return {start:position(span.start),end:position(span.end)} }
export function nodeAt(output,pos,file=0) {
  let best = 0, width = Infinity
  for (let i=1;i<output.nodes.length;i++) {
    const n = output.nodes[i]
    if (n.site.file !== file || !refKinds.has(n.tag) && !declKinds.has(n.tag) && n.tag!=='use') continue
    const r = range(n.site)
    if (pos.line !== r.start.line || pos.character < r.start.character || pos.character > r.end.character) continue
    const w = n.site.end.offset - n.site.start.offset
    if (w < width) { best=i; width=w }
  }
  return best
}
