import { pathToFileURL, fileURLToPath } from 'node:url'
import { realpathSync } from 'node:fs'
import { analyze } from './compiler.mjs'
import { api, format, nodeAt, range, renameEdits, signature } from './inspect.mjs'
import { projectPath, serveRpc } from './rpc.mjs'

function toDiagnostic(d) {
  return {range:range(d.span),code:d.code,source:'brin',severity:d.severity==='error'?1:2,
    message:d.message+'\n'+d.hint,data:{fix:d.fix}}
}
const location = (files,span) => ({uri:pathToFileURL(files[span.file]).href,range:range(span)})
const toEdit = e=>({range:range(e.span),newText:e.text})
const fullRange = s => {
  const lines = s.split('\n')
  return {start:{line:0,character:0},end:{line:lines.length-1,character:lines.at(-1).length}}
}

export async function lsp(base) {
  const root = realpathSync(base)
  const overlay = new Map()
  let shutdown = false
  return serveRpc('lsp',async(method,p,send)=>{
    if (method==='initialize') return {
      serverInfo:{name:'brin',version:'0.1.0'},
      capabilities:{
        positionEncoding:'utf-16',textDocumentSync:{openClose:true,change:1,save:{includeText:true}},
        hoverProvider:true,definitionProvider:true,documentSymbolProvider:true,referencesProvider:true,
        renameProvider:true,codeActionProvider:true,documentFormattingProvider:true,
        completionProvider:{triggerCharacters:['.']}
      }
    }
    if (method==='shutdown') { shutdown=true; return null }
    if (method==='exit') process.exit(shutdown ? 0 : 1)
    if (shutdown || !p.textDocument?.uri) return undefined
    const uri = p.textDocument.uri
    const file = projectPath(root,fileURLToPath(uri),false,true)
    function publish(diagnostics) {
      send({method:'textDocument/publishDiagnostics',params:{uri,version:p.textDocument.version,diagnostics}})
    }
    if (method==='textDocument/didClose') {
      overlay.delete(file)
      publish([])
      return null
    }
    if (['textDocument/didOpen','textDocument/didChange','textDocument/didSave'].includes(method)) {
      const text = p.contentChanges?.at(-1)?.text ?? p.textDocument.text ?? p.text
      if (typeof text==='string') {
        if (Buffer.byteLength(text)>1048576 || !text.isWellFormed()) throw Error('Invalid source buffer or file too large')
        overlay.set(file,text)
      }
      const {output} = analyze(file,'lint',{overlay})
      publish(output.diagnostics.filter(d=>d.span.file===0).map(toDiagnostic))
      return null
    }
    if (method==='textDocument/formatting') {
      const result = format(file,{overlay})
      if (!result.ok || !result.changed) return []
      const {input} = analyze(file,'parse',{overlay,only:true})
      return [{range:fullRange(input.sources[0].source),newText:result.source}]
    }
    if (method==='textDocument/codeAction') {
      const {output} = analyze(file,'lint',{overlay})
      return output.diagnostics.filter(d=>d.fix && d.fix.span.file===0 &&
        d.span.start.line-1<=p.range.end.line && d.span.end.line-1>=p.range.start.line).map(d=>({
        title:d.hint,kind:'quickfix',diagnostics:[toDiagnostic(d)],edit:{changes:{[uri]:[toEdit(d.fix)]}}
      }))
    }
    const {input,output} = analyze(file,'ast',{overlay})
    const {nodes,facts,files} = output
    if (method==='textDocument/documentSymbol') {
      return (nodes[output.roots[0]]?.kids??[]).map(id=>nodes[id]).filter(n=>n.span.file===0).map(n=>({
        name:n.text,kind:n.tag==='type'?23:n.tag==='use'?2:12,range:range(n.span),selectionRange:range(n.site)
      }))
    }
    if (method==='textDocument/completion') {
      const before = input.sources[0].source.split('\n')[p.position.line]?.slice(0,p.position.character)??''
      const prefix = /([A-Za-z_]\w*)\.\w*$/.exec(before)?.[1]
      // An unfinished member access is often not parseable. Recover public
      // signatures from the imported module without editing the user's buffer.
      const unit = input.sources.find(f=>f.name===prefix)
      if (prefix && !unit) {
        // Complete a simple local like req. by inserting an unknown name into
        // a private overlay. The checker resolves the receiver before the
        // field and exposes its nominal type even on the expected error.
        const lines = input.sources[0].source.split('\n')
        const line = lines[p.position.line] ?? ''
        const start = before.lastIndexOf('.') + 1
        const end = p.position.character
        lines[p.position.line] = line.slice(0,start) + '__completion' + line.slice(end).replace(/^\w*/,'')
        const temp = new Map(overlay)
        temp.set(file,lines.join('\n'))
        const probe = analyze(file,'ast',{overlay:temp})
        const found = probe.output.nodes.find(n=>n.tag==='member' && n.text==='__completion' &&
          n.site.file===0 && n.site.start.line===p.position.line+1 && n.site.start.column===start+1)
        const ty = found && probe.output.facts[found.kids[0]]?.ty
        if (!ty || !ty.includes('.')) return []
        const [mod,record] = ty.split('[')[0].split('.')
        const doc=api(probe.input,probe.output,{all:true}).modules.find(m=>m.name===mod)?.entries
          .find(e=>e.kind==='type' && e.name===record)
        return (doc?.params??[]).filter(f=>f.kind==='field').map(f=>({label:f.name,kind:5,detail:f.type}))
      }
      if (unit && !output.ok) {
        const alt = analyze(unit.path,'ast',{overlay})
        return api(alt.input,alt.output,{entryOnly:true}).modules.flatMap(m=>m.entries.map(e=>({label:e.name,kind:e.kind==='type'?22:3,detail:e.signature,documentation:e.description})))
      }
      return api(input,output,{all:true}).modules.filter(m=>prefix ? m.name===prefix : [input.entry,'core'].includes(m.name))
        .flatMap(m=>m.entries.map(e=>({label:e.name,kind:e.kind==='type'?22:3,detail:e.signature,documentation:e.description})))
    }
    if (!p.position) return undefined
    const id = nodeAt(output,p.position)
    if (!id) return null
    const target = facts[id]?.target || id
    const decl = nodes[target]
    if (method==='textDocument/definition') return location(files,decl.site)
    if (method==='textDocument/hover') {
      const info = ['fn','type'].includes(decl.tag) ? signature(input,output,target) : decl.text + ': ' + (facts[target]?.ty || decl.tag)
      const doc = ['fn','type'].includes(decl.tag)
        ? api(input,output,{all:true}).modules.flatMap(m=>m.entries).find(e=>e.node===target)?.description : ''
      return {contents:{kind:'plaintext',value:doc ? info+'\n\n'+doc : info},range:range(nodes[id].site)}
    }
    if (method==='textDocument/references') {
      const refs = p.context?.includeDeclaration ? [location(files,decl.site)] : []
      for (let i=1;i<nodes.length;i++) if (facts[i]?.target===target && nodes[i].tag!=='call') refs.push(location(files,nodes[i].site))
      return refs
    }
    if (method==='textDocument/rename') {
      if (!output.ok) throw Error('Check the file before renaming')
      const edits = renameEdits(output,id,p.newName)
      const {textEdit} = await import('./inspect.mjs')
      const updated = new Map(overlay)
      updated.set(file,textEdit(input.sources[0].source,edits))
      const next = analyze(file,'ast',{overlay:updated}).output
      if (!next.ok || next.nodes.length!==nodes.length || facts.some((f,i)=>f.target!==next.facts[i]?.target))
        throw Error('Rename changes name resolution')
      return {changes:{[uri]:edits.map(toEdit)}}
    }
    return undefined
  })
}
