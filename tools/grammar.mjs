import { compiler, lib } from './compiler.mjs'
import { publicDocs } from './inspect.mjs'
import { join } from 'node:path'

// A deliberately smaller expression grammar for local, side-effect-free
// helpers. Signature and available free-function names are external inputs.
// A grammar constrains spelling and structure, never the meaning of a result.
export function grammar(signature) {
  const sig = signature?.trim()
  if (!sig || sig.length>512 || !/^fn [A-Za-z_]\w*\([A-Za-z0-9_,: \[\]]*\) *-> *[A-Za-z][A-Za-z0-9_, \[\]]*$/.test(sig))
    throw Error('Supply a plain function signature, e.g. --signature "fn inc(x: Int) -> Int"')
  const src = {name:'generated',path:'generated.brin',source:sig+' {}'}
  const prelude = publicDocs(join(lib,'core.brin'),{entryOnly:true})
  const check = compiler({action:'parse',entry:src.name,sources:[src]})
  if (!check.ok) throw Error(check.diagnostics[0].message)
  const allow = new Set(['show','length','bytes','trim','lower','upper','starts','ends','contains','split','join',
    'size','append','concat','min','max','abs'])
  const names = prelude.modules[0].entries.filter(e=>e.kind==='fn' && !e.async && !e.throws && allow.has(e.name)).map(e=>JSON.stringify(e.name))
  const header = 'root ::= ' + JSON.stringify(sig) + ' sp block\nbuiltin ::= ' + names.join(' | ') + '\n'
  return header + String.raw`block ::= "{" pad statement (sep statement)* semi? pad "}"
semi ::= ";"
sep ::= (semi pad | nl pad)
statement ::= bind | update | branch | loop | "return " expr | expr
bind ::= ("let " | "var ") name (":" sp ty)? sp "=" sp expr
ty ::= "Int" | "Bool" | "Text" | "List[" ty "]"
update ::= name sp ("=" | "+=" | "-=" | "*=" | "/=" | "%=") sp expr
branch ::= "if " expr sp block (sp "else " (branch | block))?
loop ::= "for " name " in " expr sp block | "while " expr sp block
expr ::= term (sp operator sp term)*
term ::= ("!" | "-")? atom
atom ::= literal | call | name | "(" expr ")" | "[" values? "]"
values ::= expr ("," sp expr)*
call ::= builtin "(" values? ")"
operator ::= "+" | "-" | "*" | "/" | "%" | "==" | "!=" | "<" | ">" | "<=" | ">=" | "&&" | "||"
literal ::= "true" | "false" | int | string
int ::= "0" | [1-9] [0-9]*
string ::= "\"" ([^"\\\x00-\x1f] | "\\" ["\\/bfnrt])* "\""
name ::= [a-zA-Z_] [a-zA-Z_0-9]*
sp ::= [ \t]*
nl ::= "\n"
pad ::= [ \t\r\n]*
`
}
