import { realpathSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { spawnSync } from 'node:child_process'
import { analyze, artifact, lib, root } from './compiler.mjs'
import { publicDocs, format, checkedEdit, fix } from './inspect.mjs'
import { grammar } from './grammar.mjs'
import { typedGrammar } from './typed-grammar.mjs'
import { projectPath, serveRpc } from './rpc.mjs'

const string = {type:'string'}
const boolean = {type:'boolean'}
const path = {type:'string', description:'Source file relative to the project root, e.g. main.brin'}
const node = {type:'integer', minimum:1}
const revision = {type:'string',pattern:'^[a-f0-9]{64}$'}
function tool(name,description,props,required=['path'],write=false) {
  return {name:'brin_'+name,description,inputSchema:{type:'object',properties:props,required,additionalProperties:false},
    annotations:{readOnlyHint:!write,destructiveHint:write,openWorldHint:name==='test'}}
}
const resources = ['core','io','brook','db','cache'].map(name=>({
  name,uri:'brin://lib/'+name,description:'Public ' + name + ' signatures',mimeType:'application/json'
}))
function resource(name,symbol) {
  if (!resources.find(r=>r.name===name)) throw Error('Unknown standard module')
  return publicDocs(join(lib,name+'.brin'),{entryOnly:true,symbol})
}

function tools(write, run) {
  const available = [
    tool('grammar','Generate GBNF from a helper signature. Set typed for a restricted typed expression profile.',{signature:string,typed:boolean},['signature']),
    tool('check','Type check a module graph and return precise diagnostics.',{path}),
    tool('lint','Check and lint an entry module.',{path}),
    tool('doc','Inspect declarations in a project file or a standard module.',{path,symbol:string,module:{type:'string',enum:resources.map(r=>r.name)}},[]),
    tool('ast','List typed entry nodes or inspect one node and its children.',{path,node}),
    tool('fmt','Preview canonical formatting.',{path}),
    tool('fix','Preview or apply verified compiler fixes.',{path,apply:boolean},['path'],write),
    tool('edit','Replace an AST node and recheck. Supply a current revision.',{path,node,revision,text:string,apply:boolean},['path','node','revision','text'],write),
    tool('rename','Rename a symbol and its references without capturing other bindings.',{path,node,revision,text:string,apply:boolean},['path','node','revision','text'],write)
  ]
  if (write) available.push(tool('new','Create a new project in an unused directory.',{path:string,api:boolean},['path'],true))
  if (run) available.push(tool('test','Execute tests in a trusted project.',{path},['path'],true))
  return available
}

function result(data,isError=false) {
  return { isError, content:[{type:'text',text:JSON.stringify(data)}],structuredContent:data }
}
export async function mcp(base, {write=false, run=false}={}) {
  const directory = realpathSync(base)
  const list = tools(write,run)
  function call(name,args) {
    const def = list.find(t=>t.name===name)
    if (!def) throw Error('Unknown or disabled tool')
    if (!args || typeof args!=='object' || Array.isArray(args)) throw Error('Expected object arguments')
    const schema = def.inputSchema
    for (const key of schema.required) if (!Object.hasOwn(args,key)) throw Error('Missing '+key)
    for (const [k,v] of Object.entries(args)) {
      if (!Object.hasOwn(schema.properties,k)) throw Error('Unknown argument '+k)
      const field = schema.properties[k]
      if (field.type==='integer' ? !Number.isSafeInteger(v) || v<1 : typeof v !== field.type)
        throw Error('Invalid '+k)
    }
    const cmd = name.slice(5)
    if (cmd==='grammar') return {ok:true,grammar:(args.typed?typedGrammar:grammar)(args.signature)}
    if (cmd==='doc' && args.module) return resource(args.module,args.symbol)
    if (args.apply && !write) throw Error('Start brin mcp with --write to apply edits')
    const file = projectPath(directory,args.path,cmd==='new')
    if (cmd==='check' || cmd==='lint') {
      const {output} = analyze(file,cmd)
      return {ok:output.ok,files:output.files,revision:output.revision,diagnostics:output.diagnostics}
    }
    if (cmd==='doc') return publicDocs(file,{all:true,entryOnly:true,symbol:args.symbol})
    if (cmd==='ast') {
      const {output:r} = analyze(file,'ast')
      const nodes = []
      const focus = args.node
      if (focus && !r.nodes[focus]) throw Error('Unknown node')
      for (let i=1;i<r.nodes.length;i++) {
        const n = r.nodes[i]
        if (n.span.file!==0 || focus && i!==focus && !r.nodes[focus].kids.includes(i)) continue
        nodes.push({id:i,...n,...r.facts[i]})
      }
      return {ok:r.ok,revision:r.revision,diagnostics:r.diagnostics,nodes,files:r.files}
    }
    if (cmd==='fmt') return format(file)
    if (cmd==='fix') return fix(file,{apply:args.apply})
    if (cmd==='edit' || cmd==='rename') return checkedEdit(file,{...args,rename:cmd==='rename'})
    if (cmd==='test') {
      // Spawn the artifact itself. A CLI subprocess forwarding SIGTERM to a
      // wedged grandchild could otherwise block this synchronous RPC forever.
      const {input,output}=analyze(file,'emit',{tests:true})
      if (!output.ok) return {ok:false,diagnostics:output.diagnostics,files:output.files,revision:output.revision}
      const temp=mkdtempSync(join(directory,'.brin-test-'))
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
        const data=JSON.parse(body)
        if (data.kind!=='tests' || child.status!==(data.ok ? 0 : 1)) throw Error('Invalid test report')
        return {...data,revision:output.revision}
      } finally { rmSync(temp,{recursive:true,force:true}) }
    }
    const extra = args.api ? ['--api'] : []
    const r = spawnSync(process.execPath,[join(root,'bin/brin'),cmd,file,'--json',...extra], {
      cwd:directory, encoding:'utf8',timeout:30000,maxBuffer:2*1024*1024,
      env:{PATH:process.env.PATH, BRIN_HOST:'127.0.0.1'}
    })
    if (r.error) throw r.error
    const text = r.stdout.trim().split('\n').at(-1)
    if (!text) throw Error(r.stderr.slice(-2048) || 'Command failed')
    return JSON.parse(text)
  }

  return serveRpc('mcp',(method,p)=>{
    if (method==='initialize') {
      const versions = ['2025-11-25','2025-06-18','2025-03-26','2024-11-05']
      return {protocolVersion:versions.includes(p.protocolVersion)?p.protocolVersion:versions[0],
        capabilities:{tools:{listChanged:false},resources:{listChanged:false,subscribe:false}},
        serverInfo:{name:'brin',version:'0.1.0'},
        instructions:'Read brin://lib/core, check the file, inspect its AST and preview edits before applying them.'}
    }
    if (method==='ping') return {}
    if (method==='resources/list') return {resources}
    if (method==='resources/templates/list') return {resourceTemplates:[]}
    if (method==='resources/read') {
      const r = resources.find(x=>x.uri===p.uri)
      if (!r) throw Error('No such resource')
      return {contents:[{uri:r.uri,mimeType:r.mimeType,text:JSON.stringify(resource(r.name))}]}
    }
    if (method==='tools/list') return {tools:list}
    if (method==='tools/call') {
      try { return result(call(p.name,p.arguments??{})) }
      catch (e) { return result({ok:false,error:e.message},true) }
    }
    return undefined
  })
}
