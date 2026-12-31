import { isMainThread, workerData } from 'node:worker_threads'
import { core } from './core.mjs'
import { run } from './runner.mjs'
import { transport } from './transport.mjs'
import { storage, databaseWorker, disposeDatabases } from './storage.mjs'

export async function startBrindle(program) {
  if (!isMainThread && workerData?.brindleSql) return databaseWorker()
  try {
    await run(program, defs => ({ ...core(defs), ...transport, ...storage }))
  } finally {
    await disposeDatabases()
  }
}
