# Brindle 0.1 language reference

Brindle is a small, statically typed application language. Its default artifact is an executable Node 24 ES module. The [experimental native target](native.md) supports a synchronous subset. Files end in `.brin`. Each file names a module. The compiler checks all reachable modules and all function and test bodies before emitting an application.

## Reading a program

```text
type Ticket { id: Int, title: Text }

fn title(ticket: Ticket) -> Text {
  trim(ticket.title)
}

async fn main()! {
  let ticket = decode[Ticket]("{\"id\":7,\"title\":\" Check logs \"}")?
  await sleep(1)?
  print(title(ticket))
}
```

Parameters and declared results are explicit. An omitted result means `Unit`. Local bindings are inferred and immutable unless declared with `var`. The body of a value-returning function ends in a result expression, an explicit `return`, or control flow whose branches each produce a result or fail. A trailing semicolon suppresses the final expression. A leaf `if` without `else` cannot establish a total return. The checker conservatively assumes that any loop can run zero times.

`!` on a signature permits a failure to escape. `?` on a fallible call routes it to the nearest enclosing `try` or out of a fallible function. An async call must have an explicit `await` or appear directly in `all`. Synchronous, async, infallible and fallible callback types are distinct.

## Syntax

The following EBNF omits whitespace and statement separators. Curly braces in quotes are source tokens. Other braces denote repetition. Square brackets outside quotes are optional productions.

```ebnf
module      = { declaration } ;
declaration = "use" name
            | [ "pub" ] "type" name [ generics ] "{" fields "}"
            | [ "pub" ] [ "async" ] "fn" name [ generics ] signature block
            | "test" string block ;
generics    = "[" generic { "," generic } [ "," ] "]" ;
generic     = name [ ":" "Json" ] ;
signature   = "(" fields ")" [ "->" type ] [ "!" ] ;
fields      = [ field { "," field } [ "," ] ] ;
field       = name ":" type ;
type        = name [ "." name ] [ typeArgs ] ;
typeArgs    = "[" type { "," type } [ "," ] "]" ;
block       = "{" { statement } "}" ;
statement   = ("let" | "var") name [ ":" type ] "=" expr
            | name ("=" | "+=" | "-=" | "*=" | "/=" | "%=") expr
            | "return" [ expr ] | "fail" expr | "assert" expr
            | "break" | "continue"
            | conditional | "while" expr block | "for" name "in" expr block
            | "try" block ( "catch" name block [ "finally" block ] | "finally" block )
            | expr ;
conditional = "if" expr block [ "else" (block | conditional) ] ;
expr        = unary { binaryOp unary } ;
unary       = ( "!" | "-" | "await" ) unary | postfix ;
postfix     = atom { "." name | [ typeArgs ] "(" arguments ")" | "?" } ;
atom        = name | string | integer | "true" | "false" | "(" expr ")"
            | "[" items "]" | "all" "[" items "]"
            | [ "async" ] "fn" signature block ;
items       = [ expr { "," expr } [ "," ] ] ;
arguments   = [ argument { "," argument } [ "," ] ] ;
argument    = [ name ":" ] expr ;
```

The standard library can use a restricted `native` declaration without a body. User code cannot. There is no general FFI, dynamic import or eval in the language.

* Source is UTF-8. Identifiers use ASCII `[A-Za-z_][A-Za-z0-9_]*` and are case-sensitive. Keywords are reserved. Integer literals are decimal without leading zeroes, except for zero. Text literals use double quotes and JSON escapes. `//` runs to end of line.
* Separate complete declarations and statements with a new line or `;`. Delimiters can span lines. An operator, member access or call may continue the previous expression across a line break. A bare `return` ends at the line break. Use a parenthesized expression to continue a return across lines.
* Named arguments construct records. Function arguments are positional. `[T]` after a function name supplies generic arguments. There is no indexing syntax. `at(xs, index)?` is checked.
* Groups in descending binding order are postfix access/call/propagation, unary, `* / %`, `+ -`, comparisons, `== !=`, `&&` and `||`. Binary operators associate left. `&&` and `||` short circuit. Parenthesize an awaited call before accessing its fields, as in `(await load()?).id`.
* Assignable places are mutable local names. Compound assignments operate on integers, with `+=` also available on text. Fields, list elements, parameters and immutable local names cannot be reassigned. Locals in one active scope may not shadow each other or an import. Closures capture bindings.

## Types and data

| Type | Meaning and limits |
| --- | --- |
| `Int` | Exact integer in `[-9007199254740991, 9007199254740991]`. Arithmetic traps on overflow or division by zero. Division truncates toward zero. |
| `Bool` | `true` or `false`. Conditions require `Bool` explicitly. |
| `Text` | Unicode string. `length` counts code points, `bytes` counts UTF-8 bytes, `slice` operates on code points. Lexicographic ordering uses UTF-16 code units on this backend. |
| `Unit` | Empty result. A standalone expression statement must produce Unit. Bind or return other results. |
| `List[T]` | Homogeneous list. `append` and `concat` return new lists. Use `builder` and `snapshot` in large loops. `for` reads elements in order. |
| `Builder[T]` | Mutable, append-only buffer. `push` affects aliases. `snapshot` makes a shallow copy as a list, independent of later pushes. |
| `Table[T]` | Mutable, insertion-ordered map of text keys to T. `put` and `remove` affect aliases. `keys` returns a snapshot. `lookup` fails on absence. |
| `Channel[T]` | Bounded FIFO. `send` and `receive` suspend. Close releases pending waiters and permits committed values to drain. |
| `Fn[A,R]`, `Throws[A,R]` | Infallible and fallible synchronous functions. All parameters precede the final result type. `Fn[R]` has no parameters. |
| `Async[A,R]`, `Job[A,R]` | Infallible and fallible asynchronous functions. Named and literal functions are first class. |
| `Exchange`, `Socket`, `Connection` | Opaque host resources. They have no source constructors. A stale or closed resource fails at the relevant operation. |
| `Error` | The implicit prelude record `Error(code: Text, message: Text)` carries an explicit failure. |
| `Json` | A generic bound for wire-compatible values. It cannot be used as a dynamic value type. |

Record identity includes the defining module and all type arguments. Two declarations with equal field sets remain distinct. All declared fields are required exactly once in a constructor, in any order. Equality operators require equal scalar types. There is no null literal, implicit text conversion, structural subtyping, or unchecked cast.

```text
type Envelope[T] { data: T }

fn wrap[T](value: T) -> Envelope[T] {
  Envelope(data: value)
}

fn wire[T: Json](value: T) -> Text {
  encode(wrap(value))
}

fn twice(n: Int) -> Int { n * 2 }

test "generic references" {
  let ys = map([1, 2], twice)
  assert at(ys, 1)? == 4
  let empty: List[Text] = []
  assert size(empty) == 0
}
```

Type variables are bound by declaration identity. The checker uses the expected result type and then each actual argument in source order to solve a function's type variables. Every use is checked against the substituted formal type. Specify all type arguments if inference has insufficient context. A generic function must be called to instantiate it. A typed lambda can adapt a generic function to a concrete callback type.

### JSON boundary

`encode[T]`, `decode[T]` and `schema[T]` share a type descriptor. Wire data may contain only text, integers, booleans, lists and finite nominal records composed of these values. The compiler rejects recursive wire shapes, handles, functions, mutable tables and unconstrained generic wire parameters. There is a traversal budget for very large shapes. Decoding checks field presence, unknown fields, safe integer range, decimal integer syntax and well-formed text. Decoding rejects duplicate names within one object, including those spelled with equivalent JSON escapes. No Unicode normalization is implied.

## Errors and control flow

```text
fn positive(s: Text) -> Int! {
  let n = parse_int(s)?
  if n <= 0 {
    fail Error(code: "invalid", message: "Expected a positive value")
  }
  n
}

fn read_limit(s: Text) -> Int {
  try {
    positive(s)?
  } catch err {
    if err.code == "invalid" { 20 } else { 1 }
  }
}
```

A `finally` block runs on ordinary completion, return, failure, loop exit and thrown runtime exceptions. It can suspend in an async function. It cannot return or jump to an enclosing loop. Cleanup failures can replace an earlier outcome. A `try` with only `finally` preserves the enclosing failure permissions. Forced process termination may bypass cleanup.

The JavaScript backend uses a private failure class and unwraps it at a checked catch. Integer overflow, an assertion failure or an internal runtime invariant violation is a trap. A trap cannot be caught as a Brindle `Error`. Tests report traps, a top-level trap exits nonzero, and the HTTP boundary suppresses implementation details in a failed response. Validate untrusted arithmetic inputs before computing. Typed errors currently have free-form codes, so exhaustive matching by code is an application responsibility.

## Asynchrony and channels

```text
async fn deliver(ch: Channel[Int]) -> Int! {
  await send(ch, 7)?
  1
}

async fn read(ch: Channel[Int]) -> Int! {
  await receive(ch)?
}

test "joined tasks" {
  let ch = channel[Int](1)?
  let results = all [deliver(ch), read(ch)]?
  close(ch)
  assert at(results, 1)? == 7
}
```

A concurrent group accepts 1 through 64 direct async calls with one common result type. Add `?` to the group once if any member can fail. Infallible and fallible calls may share a group. Its value is a list in source order. The group waits for all members even on failure. If several fail, the earliest failing source position wins. There is no detached task syntax. A blocked channel operation can still prevent completion. Capacity is 1 through 65,536. The host rejects more than 4,096 queued readers or writers. Captured mutable state can change across `await`. Use database transactions and invalidate cache entries after committed writes. No synchronization or parallelism is implied by an ordinary function call.

## Modules, tests and entry

`use notes` imports a sibling `notes.brin`, locked local dependency or standard module. Access exported items with `notes.create`. The prelude is implicit. Names are collected before function bodies are checked, so same-project references can be mutually recursive. Bundled module names are reserved by the resolver. There are no wildcard exports, module initializer statements or build scripts.

A runnable entry must have a non-generic, zero-parameter `main` returning `Unit`. It may be async or fallible. Libraries can be checked without an entry. Tests are named blocks with implicit async and failure support. `brin test FILE` runs tests declared in that file and fails on zero tests. Use `--all` to include imported sibling tests. Run vendored or library tests explicitly. The harness stops each failing test independently and emits a JSON summary.

## Resource limits and portability

The CLI caps source files at 1 MiB, project graphs at 128 modules, and one serialized compiler request below 16 MiB. The compiler limits each file to 100,000 tokens, parser nesting to 96, tree depth to 128, and canonical type length to 4,096 bytes. The controller limits compiler subprocess time and captured output. The language has no general recursion bound at runtime. GC, operating-system limits, network timeouts and program logic determine operational resource use. Linux x86-64 on Node 24 is the tested platform.
