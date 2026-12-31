import { typedGrammar } from '../../tools/typed-grammar.mjs'
import { getLlama, LlamaChatSession } from 'node-llama-cpp'
import { appendFileSync, existsSync, readFileSync } from 'node:fs'
import { grammar } from '../../tools/grammar.mjs'
import { resolve } from 'node:path'
const { default:tasks, languages, prompt } = await import(process.env.BACKEND ? './backend.mjs' : process.env.HOLDOUT ? './holdout.mjs' : './tasks.mjs')

const file = process.argv[3] || 'responses.jsonl'
if (!process.argv[2]) throw Error('Usage: node generate.mjs MODEL.gguf [responses.jsonl]')
if (process.env.BACKEND && !process.argv[3]) throw Error('Give the backend run an explicit output file')
const existing = existsSync(file) ? readFileSync(file, 'utf8').trim().split('\n').filter(Boolean).map(s => JSON.parse(s)) : []
const llama = await getLlama({ gpu: false, build: 'never' })
const model = await llama.loadModel({ modelPath: resolve(process.argv[2]) })
for (const task of tasks) {
  for (const language of task.id % 2 ? languages : [...languages].reverse()) {
    if (process.env.CONSTRAIN && language !== 'Brindle') continue
    if (existing.some(row => row.language === language && row.id === task.id)) continue
    const context = await model.createContext({ contextSize: 2048, threads: 2 })
    const session = new LlamaChatSession({ contextSequence: context.getSequence() })
    const input = prompt(task, language)
    const options = {}
    if (process.env.CONSTRAIN) {
      const sig = input.match(/Required signature: (.*)/)[1]
      const profile = process.env.CONSTRAIN
      if (!['1','typed','bounded'].includes(profile)) throw Error('Unknown grammar profile')
      const rules = profile==='1' ? grammar(sig) : typedGrammar(sig,{bounded:profile==='bounded'})
      options.grammar = await llama.createGrammar({grammar:rules})
    }
    const start = performance.now()
    const output = await session.prompt(input, { ...options, temperature: 0, seed: 993, maxTokens: 256 })
    const data = { id: task.id, language, input, output, promptTokens: model.tokenize(input).length,
      outputTokens: model.tokenize(output).length, elapsedMs: Math.round(performance.now() - start) }
    appendFileSync(file, JSON.stringify(data) + '\n')
    console.log(language, data.id, data.outputTokens)
    await context.dispose()
  }
}
await llama.dispose()
