# From source to a listening process

```mermaid
flowchart TD
    Clients["CLI · LSP · MCP"] --> Resolver["Project files and lock verification"]
    Resolver -->|JSON request| Lex["Blood · lexer"]
    Lex --> Parse["Blood · declarations and Pratt parser"]
    Parse --> Arena["Indexed AST and source spans"]
    Arena --> Check["Blood · symbols, types, inference, flow and effects"]
    Check --> Facts["Per-node semantic facts"]
    Arena --> Fmt["Formatter"]
    Facts --> Inspect["Lint, docs, diagnostics and checked edits"]
    Facts --> Lower["Blood · ES module emitter"]
    Facts --> Native["Blood · synchronous subset emitter"]
    Native --> AOT["Blood toolchain · native executable"]
    Lower --> Bundle["Runtime and inline source map"]
    Bundle --> App["Node 24 · compiled application and Brook"]
    App --> Transport["HTTP and WebSocket drivers"]
    App --> Pool["Brindle channel and SQLite pool"]
    Pool --> Workers["One worker per SQLite connection"]
```

## Ownership of each stage

| Location | Responsibility |
| --- | --- |
| [compiler/model.blood](../compiler/model.blood) | Source coordinates, AST nodes, semantic facts, structured diagnostics and compiler transport |
| [lex.blood](../compiler/lex.blood), [imports.blood](../compiler/imports.blood) | UTF-8 tokenization, UTF-16 columns, escapes, integer range, comment-preserving mode and lexical dependency discovery |
| [parse.blood](../compiler/parse.blood), [expressions.blood](../compiler/expressions.blood) | Recursive-descent statements and declarations, Pratt expressions, final value marking and depth budgets |
| [types.blood](../compiler/types.blood) | Nominal identity, imports, visibility, symbol tables, binders, canonical type construction and generic substitution |
| [calls.blood](../compiler/calls.blood) | Argument and field checks, JSON representability, contextual inference, suspension and propagation checks |
| [suggest.blood](../compiler/suggest.blood) | Bounded nearest-name search on visible declarations, fields, types and local bindings |
| [check.blood](../compiler/check.blood) | Flow-sensitive reachability, binding scopes, scalar operators, assignments, closure checking and entry validation |
| [format.blood](../compiler/format.blood), [lint.blood](../compiler/lint.blood) | Canonical token layout guided by syntax and fact-driven warnings |
| [emit.blood](../compiler/emit.blood) | Resolved references, runtime type descriptors, JS control flow, checked arithmetic and test registration |
| [native.blood](../compiler/native.blood) | Optional synchronous lowering to Blood with [native primitives](../runtime/native.blood) |
| [tools/compiler.mjs](../tools/compiler.mjs) | Graph discovery, native process boundary, revision digest and inline mappings |
| [tools/inspect.mjs](../tools/inspect.mjs) | Documentation extraction, validated node edits, semantic rename and formatting safety checks |
| [runtime](../runtime) | Runtime failure branding, primitive values, host I/O, task joining and driver adapters |
| [lib](../lib) | Brindle prelude, typed I/O declarations, Brook, cache and database policies |

### Tree and identity

An input graph is an ordered set of named sources. Each file has an identifier, a path for display, UTF-8 source and a trust bit assigned only by the toolchain. Entries use file index zero. Every node has two half-open spans. `span` covers the complete construct and `site` identifies the name, operator or diagnostic focus. Byte offsets start at zero. Lines and UTF-16 columns start at one. LSP subtracts one from lines and columns.

The parser stores children before parents in a flat vector. ID zero represents absence. A node ID remains meaningful for exactly one project revision. A separate fact vector of equal length associates inferred types, referenced declaration IDs and generic instantiations with node IDs. Tools use the same structure as generation. Disjoint ownership of syntax and mutable facts avoids recursive cloning and prevents the checker from mutating source locations.

The parser handles balanced groups and prefix operators recursively, then consumes left-associative infix chains in a loop. The traversal after parsing bounds the depth of chains even when no recursive parser call was needed. Error recovery collects a parse error from each failed file and, once parsing and signatures succeed, up to 64 independently checked function-body errors.

### Checking

The declaration pass collects names before resolving signatures. The body pass has a local stack, a map of currently bound type variables, and a context for result, loop, suspension and failure permissions. Entering a lambda replaces its control-flow context while preserving captured lexical names. Finishing a block restores the local stack to its mark.

Canonical types are compact strings. For example, `List[notes.Note]` is a single list application. `#23` identifies a generic binder at node 23. The type alphabet prevents a user identifier from colliding with these encodings. Unification decomposes applications and solves only variables declared by the callee. There is no global constraint solver or overloading search. The checker detects invalid constructor labels, unhandled effects, unreachable statements and missing returns. Worst-case linear searches within scopes and type-string rebuilding are scaling limits to profile on bigger codebases.

### Lowering and runtime

Identifiers are emitted from resolved declaration IDs. Record fields are emitted as quoted, computed properties. Text is quoted by the Blood JSON encoder. This avoids injecting raw source text into JavaScript. Runtime descriptors preserve enough information for generic decoding and schema generation. Failure propagation uses a private exception class. A generated catch rethrows other exceptions. Arithmetic checks JavaScript's safe integer range. The runtime cannot prevent exhaustion of the VM's heap or stack.

An iterative worklist starts at `main` or active tests, follows resolved references and keeps reachable first-class functions. It checks all functions even if no emitted call reaches them. A source graph without the trusted `io` module selects the smaller core host.

The bundler is used once when the toolchain is built. A program build concatenates the prepared host and checked generated code, translates statement markers into a version 3 inline source map, and writes the artifact atomically. The I/O host includes the WebSocket implementation and its license. It does not need the compiler, npm packages or a network connection at startup. It requires a compatible Node runtime and OS. Paths in source maps can reveal build directories. Use `brin build --no-map` for portable artifacts without source paths.

A request dispatch uses an event-loop task. SQLite workers receive operation IDs and parameter arrays over the worker message channel. A worker owns one synchronous native database connection. Brindle code handles leasing and transactions. The runtime closes or terminates workers at application shutdown. Resource handles, mutable cells and deferred actions remain runtime responsibilities. Static typing does not prevent logical races or deadlocks.

## Design decisions and alternatives

* **One structural source of truth.** Parsing, checking, documentation and rename share one arena. A formatter write is allowed only after the parse trees agree, ignoring source positions.
* **A typed compiler boundary.** A compact request can exercise the frontend independently of disk access. The native process encapsulates Blood-specific allocation and store behavior. Process startup and JSON serialization have measurable costs. See the [benchmark results](benchmarks.md).
* **A separate host adapter.** Neither Brook nor the sample imports Express, Hono, Elysia or Fastify. Those dependencies are isolated under the benchmark package. Node and `ws` implement wire protocols. Brook implements framework policy.
* **No ambient execution during check.** Module resolution reads ordinary local source and verifies hashes. Compilation never executes a user's AST or a package lifecycle hook. `run` and `test` are separate trust decisions.
* **No backend-specific assertions of superiority.** A typed JS artifact is a portable bootstrap target. Extending the [native subset](native.md) to more of the language should be driven by measured end-to-end effects on deployment, throughput, memory use, safety and diagnostics.
