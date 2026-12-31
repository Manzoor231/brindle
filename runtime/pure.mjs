import { run } from './runner.mjs'
import { core } from './core.mjs'

export function startBrindle(program) {
  return run(program, core)
}
