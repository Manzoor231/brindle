import { createServer, ServerResponse, validateHeaderName, validateHeaderValue } from 'node:http'
import { once } from 'node:events'
import { randomUUID } from 'node:crypto'
import { WebSocketServer, WebSocket } from 'ws'
import { Failure, fail } from './value.mjs'

const MAX_BODY = 1024 * 1024
const MAX_FRAME = 65536
const fatalUTF8 = new TextDecoder('utf-8', { fatal: true })
const singleHeaders = new Set(['authorization','content-type','host','origin','content-encoding'])
const prohibited = new Set(['connection','content-length','transfer-encoding','upgrade','keep-alive','trailer','te','proxy-connection'])

function decodePart(raw) {
  let text
  try { text = decodeURIComponent(raw) }
  catch { fail('invalid', 'Invalid URL encoding') }
  if (/[\x00-\x1f\x7f]/.test(text)) fail('invalid', 'Control character in URL')
  return text
}

function requestHead(req, upgrade) {
  const raw = req.url ?? ''
  if (raw.length > 8192 || !raw.startsWith('/') || raw.startsWith('//') || raw.includes('#') || /[^\x21-\x7e]/.test(raw))
    fail('invalid', 'Invalid request target')
  const q = raw.indexOf('?')
  const path = q < 0 ? raw : raw.slice(0,q)
  const query = new Map()
  if (path.length < raw.length) {
    for (const part of raw.slice(q+1).replaceAll('+',' ').split('&')) {
      if (!part) continue
      const split = part.indexOf('=')
      const k = decodePart(split < 0 ? part : part.slice(0,split))
      const v = split < 0 ? '' : decodePart(part.slice(split+1))
      if (query.size >= 128 || query.has(k)) fail('invalid', 'Ambiguous query')
      query.set(k,v)
    }
  }
  const headers = new Map()
  const rawHeaders = req.rawHeaders
  if (rawHeaders.length > 256) fail('invalid','Too many headers')
  for (let i=0; i<rawHeaders.length; i+=2) {
    const name = rawHeaders[i].toLowerCase()
    const value = rawHeaders[i+1]
    if (!headers.has(name)) headers.set(name,value)
    else if (singleHeaders.has(name)) fail('invalid','Ambiguous header')
    else headers.set(name,headers.get(name) + ', ' + value)
  }
  const id = randomUUID()
  return { method: req.method, path, headers, query, upgrade, id }
}

async function body(x, limit) {
  if (limit < 0 || limit > MAX_BODY || x.consumed || x.upgrade) fail('invalid', 'Cannot read request body')
  x.consumed = true
  const req = x.req
  if (Number(req.headers['content-length'] || 0) > limit) {
    req.resume()
    fail('too_large', 'Request too large')
  }
  const chunks = []
  let length = 0
  try {
    for await (const chunk of req.iterator({ destroyOnReturn: false })) {
      length += chunk.length
      if (length > limit) {
        req.resume()
        fail('too_large', 'Request too large')
      }
      chunks.push(chunk)
    }
    return fatalUTF8.decode(Buffer.concat(chunks, length))
  } catch (e) {
    if (e instanceof Failure) throw e
    fail('invalid', 'Invalid UTF-8 body or interrupted request')
  }
}

function response(x) {
  if (!x.res) {
    const res = new ServerResponse(x.req)
    res.assignSocket(x.socket)
    res.on('finish', () => x.socket.end())
    res.on('error', () => x.socket.destroy())
    x.res = res
  }
  return x.res
}

function begin(x, status, headers) {
  if (x.sent || status < 200 || status > 599) fail('state', 'Response cannot start')
  try {
    const safe = Object.create(null)
    for (const [k,v] of headers) {
      validateHeaderName(k)
      validateHeaderValue(k, v)
      if (prohibited.has(k.toLowerCase())) fail('invalid', 'Transport header is reserved')
      safe[k.toLowerCase()] = v
    }
    const res = response(x)
    res.writeHead(status, safe)
    x.sent = true
  } catch (e) {
    if (e instanceof Failure) throw e
    fail('state', 'Invalid response headers')
  }
}
async function write(x, text) {
  const res = x.res
  if (!x.sent || x.ws || !res || res.writableEnded || res.destroyed) fail('closed', 'Closed response')
  try {
    if (!res.write(text)) {
      const control = new AbortController()
      const close = () => control.abort()
      res.once('close', close)
      try { await once(res,'drain',{signal:control.signal}) }
      finally { res.off('close', close) }
    }
  } catch { fail('closed', 'Response write failed') }
}

function socketState(ws) {
  const s = { ws, messages: [], closed: false, waiting: null }
  const finish = () => {
    s.closed = true
    if (s.waiting) s.waiting.reject(new Failure('closed', 'Socket closed'))
    s.waiting = null
  }
  ws.on('close', finish)
  ws.on('error', finish)
  ws.on('message', (data, binary) => {
    if (binary) { ws.close(1003, 'Text frames only'); return }
    if (s.messages.length >= 32) { ws.close(1008, 'Queue limit'); return }
    if (s.waiting) {
      const waiter = s.waiting
      s.waiting = null
      waiter.resolve(data.toString('utf8'))
    } else s.messages.push(data.toString('utf8'))
  })
  return s
}

async function upgrade(x) {
  if (x.sent || !x.upgrade) fail('invalid','Expected WebSocket upgrade')
  const {req, socket, pending} = x
  const origin = req.headers.origin
  if (origin && origin !== 'http://' + req.headers.host && origin !== 'https://' + req.headers.host)
    fail('forbidden','Invalid WebSocket origin')
  x.sent = true
  return new Promise((resolve,reject) => {
    const closed = () => reject(new Failure('closed','Upgrade failed'))
    socket.once('close', closed)
    try {
      x.server.handleUpgrade(req,socket,pending,ws => {
        socket.off('close',closed)
        x.ws = socketState(ws)
        resolve(x.ws)
      })
    } catch { socket.destroy(); closed() }
  })
}

async function listen(port, handler) {
  if (port < 0 || port > 65535) fail('range', 'Port must be 0..65535')
  const host = process.env.BRIN_HOST || '127.0.0.1'
  const server = createServer({
    maxHeaderSize: 16384, requestTimeout: 15000, headersTimeout: 10000,
    keepAliveTimeout: 5000, connectionsCheckingInterval: 1000, requireHostHeader: true
  })
  server.maxRequestsPerSocket = 1000
  server.maxConnections = 1024
  server.setTimeout(30000)
  const sockets = new WebSocketServer({ noServer:true, perMessageDeflate:false, maxPayload:MAX_FRAME })
  let active = 0
  async function dispatch(req, res, socket, pending) {
    const x = {req, res, socket, pending, server:sockets, upgrade:!res, sent:false}
    socket.on('error', ignoreSocketError)
    res?.on('error', ignoreSocketError)
    active++
    try {
      if (active > 256) fail('busy', 'Too many requests')
      x.info = requestHead(req,x.upgrade)
      await handler(x)
      if (!x.sent) fail('state','Handler did not respond')
    } catch (err) {
      if (!x.sent && !socket.destroyed) {
        const status = err.code === 'invalid' ? 400 : err.code === 'busy' ? 503 : 500
        const r = response(x)
        r.writeHead(status, { 'content-type':'application/json', 'cache-control':'no-store',
          'x-content-type-options':'nosniff', connection:'close' })
        r.end(JSON.stringify({error: status === 400 ? 'bad_request' : status === 503 ? 'busy' : 'internal'}))
      } else if (x.ws) x.ws.ws.close(1011)
      else if (!res?.writableEnded) socket.destroy()
      if (process.env.BRIN_DEBUG === '1') process.stderr.write(JSON.stringify({kind:'dispatch_error',stack:err.stack}) + '\n')
    } finally {
      active--
      socket.off('error', ignoreSocketError)
      if (x.ws?.ws.readyState === WebSocket.OPEN) x.ws.ws.close(1000)
      if (x.res && !x.res.writableEnded && !x.res.destroyed) x.res.end()
    }
  }
  function ignoreSocketError() {}
  server.on('request', (req,res) => { void dispatch(req,res,req.socket) })
  server.on('upgrade', (req,sock,head) => { void dispatch(req,null,sock,head) })
  try {
    server.listen({host,port})
    await once(server,'listening')
  } catch { fail('listen', 'Cannot bind HTTP server') }
  process.stderr.write(JSON.stringify({kind:'listening', host, port:server.address().port}) + '\n')
  await new Promise(resolve => {
    let stopping = false
    const shutdown = () => {
      if (stopping) return
      stopping = true
      for (const client of sockets.clients) client.close(1001)
      const timer = setTimeout(() => {
        for (const client of sockets.clients) client.terminate()
        server.closeAllConnections()
      }, 2500)
      timer.unref()
      server.close(() => {
        clearTimeout(timer)
        process.off('SIGINT',shutdown)
        process.off('SIGTERM',shutdown)
        resolve()
      })
    }
    process.once('SIGINT',shutdown)
    process.once('SIGTERM',shutdown)
  })
}

export const transport = {
  'io.listen': listen,
  'io.head': x => x.info,
  'io.read_body': body,
  'io.started': x => x.sent,
  'io.respond': (x,status,headers,data) => {
    begin(x,status,headers)
    try { x.res.end(status === 204 ? undefined : data) }
    catch { fail('closed','Response write failed') }
  },
  'io.begin': begin,
  'io.write': write,
  'io.end': x => {
    if (!x.sent || !x.res || x.res.writableEnded) fail('state','Invalid response state')
    x.res.end()
  },
  'io.decode_part': decodePart,
  'io.encode_part': encodeURIComponent,
  'io.upgrade': upgrade,
  'io.read_frame': async s => {
    if (s.messages.length) return s.messages.shift()
    if (s.closed) fail('closed', 'Socket closed')
    if (s.waiting) fail('busy','A reader is already waiting')
    return new Promise((resolve,reject) => { s.waiting = { resolve,reject } })
  },
  'io.write_frame': async (s,text) => {
    if (s.ws.readyState !== WebSocket.OPEN) fail('closed','Socket closed')
    if (Buffer.byteLength(text) > MAX_FRAME || s.ws.bufferedAmount > MAX_FRAME * 4) fail('too_large','Frame limit reached')
    return new Promise((resolve,reject) => {
      s.ws.send(text, error => error ? reject(new Failure('closed','Socket write failed')) : resolve())
    })
  },
  'io.close_socket': s => { s.ws.close(1000) }
}
