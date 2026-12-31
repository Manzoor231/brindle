import { isMainThread, workerData } from 'node:worker_threads'
import { core } from './core.mjs'
import { Failure } from './value.mjs'
import { transport } from './transport.mjs'
import { storage, databaseWorker, disposeDatabases } from './storage.mjs'

export async function startBrindle(program) {
  if (!isMainThread && workerData?.brindleSql) return databaseWorker()
  try {
    await program(defs => ({ ...core(defs), ...transport, ...storage }))
  } catch (err) {
    process.stderr.write(JSON.stringify({
      kind: 'runtime', code: err instanceof Failure ? err.code : 'trap',
      message: err.message,
      ...(process.env.BRIN_DEBUG === '1' ? { stack: err.stack } : {})
    }) + '\n')
    process.exitCode = 1
  } finally {
    await disposeDatabases()
  }
}
