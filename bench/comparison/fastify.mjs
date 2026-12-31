import Fastify from 'fastify'
import { host, port, headers } from './common.mjs'

const app = Fastify({ logger: false, bodyLimit: 65536,
  ajv: { customOptions: { coerceTypes: false, removeAdditional: false } } })
app.addHook('onRequest', async (req, reply) => {
  reply.headers(headers())
})
app.get('/users/:id', async req => ({ id: req.params.id, active: true }))
const int = { type: 'integer', minimum: Number.MIN_SAFE_INTEGER, maximum: Number.MAX_SAFE_INTEGER }
app.post('/sum', {
  schema: { body: { type:'object', required:['a','b'], additionalProperties:false, properties:{a:int,b:int} } }
}, async (req, reply) => reply.code(201).send({ sum: req.body.a + req.body.b }))
await app.listen({ port, host })
