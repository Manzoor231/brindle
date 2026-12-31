import { createServer } from 'node:http'
import { host, port, headers, valid } from './common.mjs'

createServer(async (req,res) => {
  const reply = (code, data) => {
    res.writeHead(code,{ ...headers(), 'content-type':'application/json' })
    res.end(JSON.stringify(data))
  }
  const route = /^\/users\/([^/?]+)$/.exec(req.url)
  if (req.method==='GET' && route) {
    return reply(200,{ id:decodeURIComponent(route[1]), active:true })
  }
  if (req.method==='POST' && req.url==='/sum') {
    try {
      const chunks = []
      for await (const chunk of req) chunks.push(chunk)
      const data = JSON.parse(Buffer.concat(chunks).toString())
      if (!valid(data)) return reply(400,{})
      return reply(201,{sum:data.a+data.b})
    } catch { return reply(400,{}) }
  }
  reply(404,{})
}).listen(port,host)
