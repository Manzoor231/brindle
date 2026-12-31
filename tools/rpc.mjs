import { realpathSync, existsSync, lstatSync } from 'node:fs'
import { join, resolve, dirname, basename } from 'node:path'
import { inside } from './compiler.mjs'

export function projectPath(base, input, create=false, buffer=false) {
  if (typeof input!=='string' || input.includes('\0')) throw Error('Invalid project path')
  const path = resolve(base,input)
  if (!inside(base,path)) throw Error('File is outside the configured project')
  const missing = (create || buffer) && !existsSync(path)
  if (missing && lstatSync(path,{throwIfNoEntry:false})) throw Error('Refusing a dangling link')
  const actual = missing ? join(realpathSync(dirname(path)),basename(path)) : realpathSync(path)
  if (!inside(base,actual)) throw Error('Path escapes the configured project')
  if (!create && !actual.endsWith('.brin')) throw Error('Expected a .brin source file')
  return create ? path : actual
}

// Synchronous request handling preserves message order. Limit receive buffers
// and parse Content-Length as bytes, not JS string length.
export async function serveRpc(mode, handle) {
  let buf = Buffer.alloc(0)
  const lsp = mode === 'lsp'
  const max = 4*1024*1024
  function send(data) {
    const text = JSON.stringify({jsonrpc:'2.0',...data})
    process.stdout.write(lsp ? 'Content-Length: ' + Buffer.byteLength(text) + '\r\n\r\n' + text : text + '\n')
  }
  async function message(raw) {
    let request
    try { request = JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(raw)) }
    catch { send({id:null,error:{code:-32700,message:'Parse error'}}); return }
    if (!request || request.jsonrpc!=='2.0' || typeof request.method!=='string') {
      send({id:request?.id ?? null,error:{code:-32600,message:'Invalid request'}})
      return
    }
    const {id,method,params} = request
    try {
      const result = await handle(method,params??{},send)
      if (id !== undefined) {
        if (result === undefined) send({id,error:{code:-32601,message:'Method not found'}})
        else send({id,result})
      }
    } catch (e) {
      if (id !== undefined) send({id,error:{code:-32602,message:e.message}})
      else if (lsp) send({method:'window/logMessage',params:{type:1,message:e.message}})
    }
  }
  for await (const chunk of process.stdin) {
    buf = Buffer.concat([buf,chunk])
    for (;;) {
      if (!lsp) {
        const end = buf.indexOf(10)
        if (end < 0) break
        if (end > max) throw Error('Oversized message')
        const raw = buf.subarray(0,end)
        buf = buf.subarray(end+1)
        if (raw.length) await message(raw)
        continue
      }
      const end = buf.indexOf('\r\n\r\n')
      if (end < 0) break
      const headers = buf.toString('ascii',0,end)
      const match = /^Content-Length:\s*(\d+)\s*$/im.exec(headers)
      if (!match || Number(match[1]) > max) throw Error('Invalid Content-Length')
      const last = end+4+Number(match[1])
      if (buf.length < last) break
      const raw = buf.subarray(end+4,last)
      buf = buf.subarray(last)
      await message(raw)
    }
    if (buf.length > max+4096) throw Error('Oversized message')
  }
  return 0
}
