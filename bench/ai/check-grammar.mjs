import {getLlama} from 'node-llama-cpp'
import assert from 'node:assert/strict'
import {typedGrammar} from '../../tools/typed-grammar.mjs'
const llama=await getLlama({gpu:false,build:'never'})
for (const [sig,ok,bad] of [
  ['fn foo(a: Text) -> Int','length(a)','a + a'],
  ['fn match(xs: List[Int], x: Int) -> Bool','any(xs, fn(xx: Int) -> Bool { xx > x })','size(xs)'],
  ['fn wrap(x: Bool) -> List[Int]','if x { [1] } else { [] }','1'],
  ['fn active(a: Bool, b: Bool) -> Bool','a != b','a + b'],
  ['fn text(x: Int) -> Text','"id " + show(x)','show(y)']
]) {
 const g=await llama.createGrammar({grammar:typedGrammar(sig)})
 assert.equal(g._testText(sig+' { '+ok+' }'),true,sig)
 assert.equal(g._testText(sig+' { '+bad+' }'),false,sig)
 assert.equal(g._testText(sig+' {\n    '+ok+'\n}'),true,sig)
 assert.equal(g._testText(sig+' { '+ok+' '.repeat(64)+'}'),false,sig)
 const original=await llama.createGrammar({grammar:typedGrammar(sig,{bounded:false})})
 assert.equal(original._testText(sig+' { '+ok+' '.repeat(64)+'}'),true,sig)
 console.log('accepted and rejected expected forms',sig)
}
await llama.dispose()
