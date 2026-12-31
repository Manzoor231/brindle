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

// JSON.parse has already established syntactic validity. Check the original
// tokens too. A parsed object loses duplicate keys, and a number can round
// to an integer. Decode escaped names before comparing them by scalar value.
function checkLiterals(s) {
  const stack = []
  for (let i = 0; i < s.length; i++) {
    const c = s[i]
    if (c === '"') {
      const start = i++
      let escaped = false
      for (; i < s.length && s[i] !== '"'; i++) {
        if (s[i] === '\\') { escaped = true; i++ }
      }
      let j = i + 1
      while (j < s.length && s.charCodeAt(j) <= 32) j++
      if (s[j] === ':') {
        const key = escaped ? JSON.parse(s.slice(start,i+1)) : s.slice(start+1,i)
        const names = stack[stack.length - 1]
        if (names.has(key)) fail('invalid','Duplicate JSON field')
        names.add(key)
      }
    } else if (c === '{' || c === '[') {
      stack.push(c === '{' ? new Set() : null)
      if (stack.length > 64) fail('invalid','JSON nesting exceeds 64')
    } else if (c === '}' || c === ']') {
      stack.pop()
    } else if (c >= '0' && c <= '9') {
      while (s[i+1] >= '0' && s[i+1] <= '9') i++
      if (s[i+1] === '.' || s[i+1] === 'e' || s[i+1] === 'E')
        fail('invalid','Expected a decimal integer literal')
    }
  }
}

export function codecs(defs) {
  return {
    'core.encode': (_ty, v) => JSON.stringify(v),
    'core.decode': (ty, s) => {
      let value
      try {
        value = JSON.parse(s)
        checkLiterals(s)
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
