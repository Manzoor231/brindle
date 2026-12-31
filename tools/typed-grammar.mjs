import { compiler, lib } from './compiler.mjs'
import { join } from 'node:path'
import { publicDocs } from './inspect.mjs'

// A separate GBNF profile for expression-only helpers. The compiler parses
// the signature, avoiding a second interpretation of parameter declarations.
// GBNF rules refer to the original argument spellings and result sort.
const sorts = new Map([['Int','num'],['Text','text'],['Bool','pred'],['List[Int]','list']])
const literal = value => JSON.stringify(value)
const allowed = ['abs','min','max','show','lower','upper','trim','length','starts','ends','contains','size',
  'sum','any','every','count_if','map','filter','append','concat']

export function typedGrammar(signature, {bounded=true}={}) {
  const sig = signature?.trim()
  if (!sig || sig.length > 512 || !/^fn [A-Za-z_]\w*\([A-Za-z0-9_,: \[\]]*\) *-> *[A-Za-z][A-Za-z0-9_ \[\]]*$/.test(sig))
    throw Error('Use a non-generic signature such as fn fee(value: Int) -> Int')
  const source = sig + ' {}'
  const parsed = compiler({entry:'generated',action:'parse',sources:[{name:'generated',path:'generated.brin',source}]})
  if (!parsed.ok) throw Error(parsed.diagnostics[0].message)
  const node = id => parsed.nodes[id]
  const fn = node(node(parsed.roots[0]).kids[0])
  const sortOf = id => {
    const {start,end} = node(id).span
    const sort = sorts.get(source.slice(start.offset,end.offset).replaceAll(' ',''))
    if (!sort) throw Error('The typed profile accepts Int, Text, Bool and List[Int]')
    return sort
  }
  const params = fn.kids.slice(0,-2).map(id=>[node(id).text,sortOf(node(id).kids[0])])
  const output = sortOf(fn.kids.at(-2))
  if (params.length>16 || new Set(params.map(([k])=>k)).size !== params.length)
    throw Error('Declare at most 16 distinct parameters')
  const names = new Set([fn.text,...params.map(([k])=>k)])
  if (sorts.has(fn.text) || ['Unit','Json','Table','Builder','Job','Async','Fn','Throws','List','Channel','Exchange','Socket','Connection'].includes(fn.text))
    throw Error('Use a function name distinct from a built-in type')
  const builtins = publicDocs(join(lib,'core.brin'),{entryOnly:true}).modules[0].entries
  const known = new Set(builtins.filter(e=>e.kind==='fn' && !e.async && !e.throws).map(e=>e.name))
  const can = name => allowed.includes(name) && known.has(name) && !names.has(name)
  const vars = sort => params.filter(([,k])=>k===sort).map(([k])=>literal(k))
  const nums = vars('num')
  const bools = vars('pred')
  const texts = vars('text')
  const lists = vars('list')
  let item = 'x'
  while (names.has(item)) item += 'x'
  const rules = []
  function rule(name, variants) {
    const enabled = variants.filter(Boolean)
    if (enabled.length) rules.push(name + ' ::= ' + enabled.join(' | '))
  }
  const call = (name,...args)=>can(name) &&
    literal(name+'(') + ' sp ' + args.join(' comma ') + ' sp ")"'
  const result = output === 'list' ? '(list | "[]")' : output
  rule('root',[literal(sig) + ' sp body'])
  rule('body',['"{" pad (branch | "return " ' + result + ' semi? | ' + result + ') pad "}"'])
  rule('branch',['"if " pred sp body sp "else " (branch | body)'])
  rule('list',[...lists, '"[" sp num (comma num)* sp "]"',
    ...(lists.length ? [call('map','inputlist','transform'),call('filter','inputlist','predicate'),
      call('append','inputlist','num'),call('concat','inputlist','inputlist')]:[])])
  if (lists.length) {
    rule('inputlist',lists)
    rule('transform',[literal('fn('+item+': Int) -> Int {')+' sp ("return ")? innernum sp "}"'])
    rule('predicate',[literal('fn('+item+': Int) -> Bool {')+' sp ("return ")? innerpred sp "}"'])
  }
  rule('text',['word (sp "+" sp word)*'])
  rule('word',[...texts,'string',call('trim','text'),call('lower','text'),call('upper','text'),call('show','num')])
  // Anonymous callbacks may reference the new binder and original parameters.
  for (const scope of lists.length ? ['', 'inner'] : ['']) {
    const num = scope+'num', pred = scope+'pred'
    rule(num,[scope+'term (sp op sp '+scope+'term)*'])
    rule(scope+'term',[...nums,scope && literal(item),'integer','"(" sp '+num+' sp ")"',
      call('min',num,num),call('max',num,num),call('abs',num),call('length','text'),
      ...(lists.length ? [call('size','inputlist'),call('sum','inputlist')]:[]),
      !scope && lists.length && call('count_if','inputlist','predicate')])
    rule(pred,[scope+'test (sp logic sp '+scope+'test)*'])
    rule(scope+'test',[...bools,'"true"','"false"','"!(" sp '+pred+' sp ")"',bools.length && '"!" boolarg','"(" sp '+pred+' sp ")"',
      num+' sp compare sp '+num,'text sp compare sp text',
      call('starts','text','text'),call('ends','text','text'),call('contains','text','text'),
      ...(bools.length ? ['boolarg sp eq sp boolarg']:[]),
      ...(!scope && lists.length ? [call('any','inputlist','predicate'),call('every','inputlist','predicate')]:[])])
  }
  rule('boolarg',bools)
  return rules.join('\n') + '\n' + [
    'op ::= "+" | "-" | "*" | "/" | "%"',
    'logic ::= "&&" | "||"',
    'eq ::= "==" | "!="',
    'compare ::= eq | "<" | ">" | "<=" | ">="',
    'integer ::= "-"? ("0" | [1-9] [0-9]{0,14})',
    'string ::= "\\"" ([^"\\\\\\x00-\\x1f] | "\\\\" ["\\\\/bfnrt])* "\\""',
    'comma ::= sp "," sp',
    'semi ::= ";"',
    // An unbounded whitespace loop can consume the entire decoding budget.
    // The original profile is retained only for reproducing the frozen trial.
    'sp ::= [ \\t]' + (bounded ? '{0,4}' : '*'),
    'pad ::= [ \\t\\r\\n]' + (bounded ? '{0,16}' : '*'),
    ''
  ].join('\n')
}
