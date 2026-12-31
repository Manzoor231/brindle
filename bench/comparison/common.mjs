import { randomUUID } from 'node:crypto'

export const port = Number(process.env.BRIN_PORT || '3000')
export const host = '127.0.0.1'

export function headers() {
  return {
    'x-request-id': randomUUID(),
    'x-content-type-options': 'nosniff',
    'referrer-policy': 'no-referrer',
    'content-security-policy': "default-src 'none'; frame-ancestors 'none'",
    'cache-control': 'no-store'
  }
}

export function valid(x) {
  return x !== null && typeof x === 'object' && Object.keys(x).length === 2 &&
    Number.isSafeInteger(x.a) && Number.isSafeInteger(x.b)
}
