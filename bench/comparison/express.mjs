import express from 'express'
import { host, port, headers, valid } from './common.mjs'

const app = express()
app.disable('x-powered-by')
app.disable('etag')
app.use((req, res, next) => {
  res.set(headers())
  next()
})
app.get('/users/:id', (req, res) => {
  res.json({ id: req.params.id, active: true })
})
app.post('/sum', express.json({ limit: 65536 }), (req, res) => {
  if (!valid(req.body)) return res.sendStatus(400)
  res.status(201).json({ sum: req.body.a + req.body.b })
})
app.listen(port, host)
