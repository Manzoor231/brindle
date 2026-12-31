import { Failure } from './value.mjs'

export async function run(program, host) {
  try {
    await program(host)
  } catch (err) {
    process.stderr.write(JSON.stringify({
      kind: 'runtime', code: err instanceof Failure ? err.code : 'trap',
      message: err.message,
      ...(process.env.BRIN_DEBUG === '1' ? { stack: err.stack } : {})
    }) + '\n')
    process.exitCode = 1
  }
}
