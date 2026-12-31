import { Elysia, t } from 'elysia'
import { node } from '@elysiajs/node'
import { host, port, headers } from './common.mjs'

const int = t.Integer({minimum:Number.MIN_SAFE_INTEGER,maximum:Number.MAX_SAFE_INTEGER})
new Elysia({ adapter: node() })
  .onRequest(({ set }) => { set.headers = headers() })
  .get('/users/:id', ({params}) => ({ id:params.id,active:true }))
  .post('/sum', ({body, status}) => status(201,{sum:body.a+body.b}), {
    body:t.Object({a:int,b:int},{additionalProperties:false})
  })
  .listen({ port, hostname:host })
