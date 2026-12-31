import { core } from './core.mjs'
import { Failure } from './value.mjs'

export async function startBrindle(program) {
  try {
    await program(defs => ({ ...core(defs) }))
  } catch (err) {
    process.stderr.write(JSON.stringify({
      kind: 'runtime', code: err instanceof Failure ? err.code : 'trap',
      message: err.message,
      ...(process.env.BRIN_DEBUG === '1' ? { stack: err.stack } : {})
    }) + '\n')
    process.exitCode = 1
  }
}
