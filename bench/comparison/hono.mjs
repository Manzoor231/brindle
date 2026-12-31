import { Hono } from 'hono'
import { serve } from '@hono/node-server'
import { host, port, headers, valid } from './common.mjs'

const app = new Hono()
app.use('*', async (c, next) => {
  for (const [k,v] of Object.entries(headers())) c.header(k,v)
  await next()
})
app.get('/users/:id', c => c.json({ id:c.req.param('id'), active:true }))
app.post('/sum', async c => {
  const values = await c.req.json()
  if (!valid(values)) return c.body('',400)
  return c.json({ sum: values.a + values.b },201)
})
serve({fetch:app.fetch,port,hostname:host})
