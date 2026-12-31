# Agent and editor guide

Use `bin/brin` from the source checkout or the unpacked distribution. The examples below assume the bin directory is on `PATH`. Everything uses local processes. Neither compiling nor checking requires an API key or an internet connection.

## Smallest useful loop

```sh
brin new sample --api
brin doc brook --public
brin check sample --json
brin lint sample --json
brin test sample --json
brin verify sample --json
brin fmt sample/main.brin --check
brin run sample
```

The generator creates an ordinary project with `brin.json` and `main.brin`. Without `--api` it creates a CLI application and a test. A directory resolves to the manifest's sibling entry, default `main.brin`. Pass a specific module to test or format that module. A successful command exits 0. Check failures, failing tests, nonempty lint reports and a formatting mismatch in check mode exit 1. CLI setup and argument errors exit 2. A runtime may propagate its program's exit status.

Use `brin verify FILE --json` for one graph-wide check in a **trusted** project. One compiler request checks the graph, formats local sources in memory, lints them and emits a combined test artifact. The runner executes in a temporary directory with an ephemeral loopback port, a 30-second time limit and 2 MiB of captured output. The result identifies each tested module, every warning, files needing formatting and the exact revision. Any warning, formatting mismatch, test failure or empty test suite makes verification fail. Type errors prevent test execution. `brin test FILE --all` and `brin lint FILE --all` target local, reachable modules in the entry directory. Unrelated files, built-ins and vendored packages are excluded. A normal `brin test` inherits your local shell environment.

### Discover before generating

Use `brin doc core --public` for prelude names. For one declaration use `brin doc brook --symbol post` or MCP `brin_doc` with `{"module":"brook","symbol":"post"}`. `brin doc brook --public` returns controller signatures, parameter kinds and type parameters. `brin doc examples/notes/notes.brin` also includes that module's private declarations. The [generated JSON index](api/index.json) contains standard API documents. Keep the relevant signatures in the prompt rather than copying the full framework.

A compact guide for agents is included in [the project instruction file](../AGENTS.md). Important conventions are explicit `return` or a final expression, `var` for mutation, `await f()?` for an async fallible operation, functions such as `length(s)` and `size(xs)`, and type-safe capture through a closure. A function without a return annotation returns `Unit`.

### Diagnostics and safe repair

A normal diagnostic contains `code`, `message`, `severity`, `hint`, `span` and nullable `fix`. File IDs index the response's `files` array. `offset` is a zero-based UTF-8 byte position. Lines and UTF-16 columns are one-based. The end is exclusive. A replacement has a span and its complete replacement text. See [the JSON Schema](compiler.schema.json).

| Family | Examples | Agent response |
| --- | --- | --- |
| `L`, `P` | Invalid character, unterminated string, missing delimiter, excessive nesting | Repair syntax first and reparse. |
| `M`, `N` | Missing import, private declaration, unresolved or duplicate name | Inspect module docs and lexical scope before adding a name. |
| `T` | Type mismatch, invalid field, inference failure, invalid JSON bound | Check the referenced signature, type argument or wire shape. |
| `B` | Unsupported target feature | Choose the default backend or limit the native entry to supported operations. |
| `E` | Missing or redundant suspension/propagation | Distinguish the caller's context from the callee's effects. |
| `F` | Non-total return, unreachable statement or invalid loop control | Check every branch and loop exit. |
| `W` | Unused binding, unnecessary mutation, unused import/function or SQL concatenation | Review warnings before deployment. |

`brin fix FILE` previews a bounded sequence of suggested edits. `brin fix FILE --apply` writes only if the resulting project type-checks and its source revision still matches. This may insert `await` or `?`, replace `let mut` with `var`, change a reassigned `let` to `var`, convert an unmodified `var` to `let` or insert a missing delimiter. A unique close spelling may be proposed as a diagnostic edit. It requires explicit review and is excluded from automatic fixes. Re-run the tests after any repair. Type correctness cannot establish business correctness.

### Semantic edits

`brin ast FILE` returns arrays `nodes`, `roots` and `facts`. Node zero is the absent-child sentinel. Each node ID is its array index. `kids` contains child IDs. `site` is the focused name or operator span. `facts[id].target` points to a resolved declaration for a reference. `facts[id].ty` is its canonical type. `facts[id].args` contains concrete type arguments at a call.

```sh
brin ast main.brin > tree.json
node -e 'const t=require("./tree.json"); console.log(t.revision); t.nodes.forEach((v,i)=>{if(!v.span.file && v.tag==="let")console.log(i,v.text,t.facts[i].ty)})'
brin rename main.brin --revision "$REVISION" --node "$NODE" --name item
brin edit main.brin --revision "$REVISION" --node "$LITERAL" --replace '"new text"'
```

Use the exact revision and node ID from the same response. Both commands preview by default. Add `--apply` to atomically replace an entry after validation. A semantic rename updates references to one binding, excluding look-alike text in strings or comments. It rejects changed symbol resolution and cross-file edits. Entry-point edits cannot see unrelated downstream repositories. Node replacement accepts arbitrary source for one non-module node and requires the new program to type-check. The operation rechecks the graph and compares the original entry before replacing it. This is optimistic concurrency, so use normal version control for coordinated multi-file changes.

### Package manager

```sh
brin pkg add math ../shared/math.brin
brin pkg list
brin pkg verify
brin pkg install
brin pkg remove math
```

Run these in the project root or pass `--root DIR`. An add copies a reviewed local file to `vendor/math.brin` and records the source path and SHA-256 in `brin.lock`. `use math` resolves that copy and checks its digest. An install restores a missing copy only from a matching source. Commit both manifest and lock. Vendor the files as well for a portable offline checkout. The package manager currently covers single-file local dependencies. There is no remote registry, version solver, lifecycle script or transitive fetch. Direct project imports are resolved by module name within a single directory.

### Debugging and development

`brin debug FILE` enables source-mapped stack output. `brin debug FILE --inspect` additionally starts the Node inspector on an ephemeral loopback port. `brin dev FILE` watches source and manifest timestamps. It rebuilds and restarts the child after successful checking. A compile error keeps the previous server alive. Runtime state is recreated on restart. Use a file-backed database for persistent state. Use `brin build FILE -o server.mjs` followed by `node --enable-source-maps server.mjs` to run a standalone build.

## Language server

Launch `brin lsp --root /absolute/project` with stdio. The server implements LSP JSON-RPC with byte-counted Content-Length frames. Register `.brin` files with language ID `brindle`. Full-document synchronization supports modified files and unsaved sibling buffers inside existing project directories. Supported features include publishDiagnostics, quick fixes, definition, hover, local references and rename, document symbols, formatting, module completions and field completion for simple local record names. Completion and reference search are limited to the currently analyzed graph. There is no persistent workspace-wide index, incremental text delta protocol or semantic highlighting.

For Neovim 0.11 or later, adapt the executable path to your checkout.

```lua
vim.filetype.add({ extension = { brin = "brindle" } })
vim.lsp.config("brindle", {
  cmd = { "/absolute/path/to/bin/brin", "lsp", "--root", vim.fn.getcwd() },
  filetypes = { "brindle" },
  root_markers = { "brin.json", ".git" }
})
vim.lsp.enable("brindle")
```

## MCP server

Start with read and preview operations. Replace both example paths with local absolute paths.

```json
{
  "mcpServers": {
    "brindle": {
      "command": "/absolute/path/to/bin/brin",
      "args": ["mcp", "--root", "/absolute/project"]
    }
  }
}
```

The tool speaks newline-delimited JSON-RPC over stdio. `initialize` negotiates a protocol version. `resources/list` returns `brin://lib/core`, `brin://lib/io`, `brin://lib/brook`, `brin://lib/db` and `brin://lib/cache`. Fetch one with `resources/read`. `tools/list` describes the enabled tools and input schemas. Tool responses include structured content and JSON text.

| Capability | Tools |
| --- | --- |
| Read and preview | `brin_doc`, `brin_grammar`, `brin_check`, `brin_lint`, `brin_ast`, `brin_fmt`, `brin_fix`, `brin_edit`, `brin_rename` |
| `--write` | `brin_new` and edits with `apply: true` |
| `--allow-run` | `brin_test` and `brin_verify` for trusted source |

Use one server root per project. Paths are confined to that root, including real-path checks for symlinks. Test execution runs the checked artifact in a temporary directory under the configured root. It receives only a loopback host and an ephemeral port setting. Its process is killed after 30 seconds. The compiler does not sandbox application code. For untrusted projects, leave runs and writes disabled and isolate the environment.

## Constrained generation

`brin grammar --signature "fn inc(x: Int) -> Int"` emits a GBNF grammar consumable by llama.cpp. It restricts a model to a single signature, a subset of scalar/list expressions, statements and selected prelude free functions. It is intended for small helper synthesis. It omits module syntax, effects, records and network primitives. Add `--typed` for a narrower expression grammar, or pass `typed: true` to `brin_grammar`. The Blood parser checks the signature. It can take up to 16 parameters of type `Int`, `Text`, `Bool` and `List[Int]`. Result-specific rules permit nested branches, references to parameters and relevant prelude operations, including simple list predicates. This profile omits reassignment, loops, arbitrary variables and long integer literals. Each spacing rule accepts up to four horizontal spaces or tabs. Padding around the block body is capped at sixteen whitespace characters. These limits apply to constrained decoding only. They prevent long runs of whitespace from consuming the entire generation budget between tokens. Grammar compliance does not prove that values, scopes or algorithms are correct. Always check and run tests. [The benchmark](benchmarks.md) includes the observed effect and failures on the local model.
