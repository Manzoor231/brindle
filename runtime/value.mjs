// Reified types, closed JSON decoding and explicit failures. Language
// failures can be caught. A compiler invariant violation remains a trap.
export class Failure extends Error {
  constructor(code, message) {
    super(message)
    this.code = code
  }
}
export function fail(code, message) { throw new Failure(code, message) }

export function fieldsOf(defs, t) {
  const [name, ...args] = Array.isArray(t) ? t : [t]
  if (!Object.hasOwn(defs, name)) throw new TypeError('invalid type descriptor')
  return defs[name](...args)
}

function validate(defs, t, value, path, level) {
  if (level > 64) fail('invalid', 'JSON nesting exceeds 64')
  if (t === 'Text') {
    if (typeof value === 'string' && value.isWellFormed()) return
  } else if (t === 'Int') {
    if (Number.isSafeInteger(value)) return
  } else if (t === 'Bool') {
    if (typeof value === 'boolean') return
  } else if (t[0] === 'List') {
    if (Array.isArray(value)) {
      for (let i = 0; i < value.length; i++) validate(defs, t[1], value[i], path + '[' + i + ']', level + 1)
      return
    }
  } else if (value !== null && typeof value === 'object' && !Array.isArray(value)) {
    const fields = fieldsOf(defs, t)
    for (const [name, type] of fields) {
      if (!Object.hasOwn(value, name)) fail('invalid', path + '.' + name + ' is required')
      validate(defs, type, value[name], path + '.' + name, level + 1)
    }
    if (Object.keys(value).length !== fields.length) fail('invalid', path + ' has unknown fields')
    return
  }
  fail('invalid', path + ' must be ' + (Array.isArray(t) ? t[0] : t))
}

function schema(defs, t, depth = 0) {
  if (depth > 64) fail('invalid', 'JSON nesting exceeds 64')
  if (t === 'Text') return { type: 'string' }
  if (t === 'Int') return { type: 'integer', minimum: Number.MIN_SAFE_INTEGER, maximum: Number.MAX_SAFE_INTEGER }
  if (t === 'Bool') return { type: 'boolean' }
  if (t[0] === 'List') return { type: 'array', items: schema(defs, t[1], depth + 1) }
  const fields = fieldsOf(defs, t)
  const properties = Object.fromEntries(fields.map(([k, v]) => [k, schema(defs, v, depth + 1)]))
  return { type: 'object', additionalProperties: false, properties, required: Object.keys(properties) }
}

export function codecs(defs) {
  return {
    'core.encode': (_ty, v) => JSON.stringify(v),
    'core.decode': (ty, s) => {
      let value
      try {
        value = JSON.parse(s, (k, v, context) => {
          // A rounded fractional JSON literal must not silently become an Int.
          if (typeof v === 'number' && !/^-?(0|[1-9][0-9]*)$/.test(context.source))
            fail('invalid', 'Expected a decimal integer literal')
          return v
        })
      } catch (e) {
        if (e instanceof Failure) throw e
        fail('invalid', 'Invalid JSON')
      }
      validate(defs, ty, value, '$', 0)
      return value
    },
    'core.schema': t => JSON.stringify(schema(defs, t))
  }
}
