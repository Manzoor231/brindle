import { getLlama, LlamaChatSession } from 'node-llama-cpp'
import { appendFileSync, existsSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import tasks, { languages, prompt } from './tasks.mjs'

const file = process.argv[3] || 'responses.jsonl'
if (!process.argv[2]) throw Error('Usage: node generate.mjs MODEL.gguf [responses.jsonl]')
const existing = existsSync(file) ? readFileSync(file, 'utf8').trim().split('\n').filter(Boolean).map(s => JSON.parse(s)) : []
const llama = await getLlama({ gpu: false, build: 'never' })
const model = await llama.loadModel({ modelPath: resolve(process.argv[2]) })
for (const task of tasks) {
  for (const language of task.id % 2 ? languages : [...languages].reverse()) {
    if (existing.some(row => row.language === language && row.id === task.id)) continue
    const context = await model.createContext({ contextSize: 2048, threads: 2 })
    const session = new LlamaChatSession({ contextSequence: context.getSequence() })
    const input = prompt(task, language)
    const start = performance.now()
    const output = await session.prompt(input, { temperature: 0, seed: 993, maxTokens: 256 })
    const data = { id: task.id, language, input, output, promptTokens: model.tokenize(input).length,
      outputTokens: model.tokenize(output).length, elapsedMs: Math.round(performance.now() - start) }
    appendFileSync(file, JSON.stringify(data) + '\n')
    console.log(language, data.id, data.outputTokens)
    await context.dispose()
  }
}
await llama.dispose()
