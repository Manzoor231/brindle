# Native programs through Blood

The Brindle compiler is a native Blood application. Its default target produces a standalone ES module with the complete Brindle feature set. A second, experimental target translates a synchronous subset into Blood and invokes Blood's own compiler. The resulting Linux executable can run without Node. The command-line driver itself still uses Node.

## Try the same entry on both targets

```sh
bin/brin run examples/ledger.brin
bin/brin check examples/ledger.brin --target native --json
bin/brin build examples/ledger.brin --target blood -o .build/ledger.blood
bin/brin build examples/ledger.brin --target native -o .build/ledger
.build/ledger
npm run test:native
```

Both executions print `{"total":850,"count":2}`. The Blood source export requires only a prepared Brindle compiler. To build the exported file separately, put it in a new directory as `main.blood` with this `package.blood` file, then run `blood build -o ledger` in that directory.

```blood
Package { name: "nativeapp", version: "0.1.0", entry: "nativeapp.main" }
```

`--target native` automates that step using a private build directory. A normal build uses Blood's release target. Add `--dev` for the development backend. Both require Blood 0.0.28 and the host's compiler driver. A failing target check returns the original Brindle span and `B001`. A downstream toolchain failure exits with a CLI error. Generated statements carry comments with the source module, line and column. A native check does not run Blood's second compilation.

## Scope

| Supported by this target | Use the default target for |
| --- | --- |
| Named synchronous functions, imports, simple generics and nominal records | First-class functions, closures, asynchronous calls, task groups and channels |
| Integers, booleans, text, homogeneous lists and the Error record | Mutable tables and builders, opaque handles and I/O modules |
| Conditions, loops, variables, early returns, assertions, explicit failure and propagation | Catching or cleaning up with `try`, `catch` and `finally` |
| `print`, `show`, `parse_int`, `bytes`, `length`, `starts`, `ends`, `contains`, `size`, `at`, `append`, `concat` and `encode` | Remaining host primitives including decoding, schemas, file operations, HTTP, WebSockets, SQLite, clocks and Unicode case conversion |
| Reachable pure prelude routines that use supported operations, such as `sum` | The embedded test harness, source-mapped debugging and Brook services |

The compiler still checks dead functions and tests for language errors. It translates only functions and types reachable from `main`. An unsupported operation in an unused function therefore does not prevent emission. The [source emitter](../compiler/native.blood) uses checked declaration IDs for function, variable and type names. Record field names are raw Blood identifiers. Source strings escape interpolation markers, quotes, backslashes and control bytes. The [native primitive library](../runtime/native.blood) uses Blood value copies and standard-library JSON. The language checker enforces wire-type bounds before emission.

Arithmetic preserves Brindle's safe-integer range inside Blood's checked signed 64-bit operations. Helpers retain short-circuit behavior for potentially invalid divisions. Text ordering is deliberately excluded because this target lacks the default backend's UTF-16 ordering rule. Explicit failures propagate as `BrError` with an exit status of 1. Native traps use Blood's own reporting and process status, including 101 on the tested platform. JSON field order, encoding of equivalent escapes, allocation behavior and error formatting can vary between backends.

This is an initial implementation tested against a finite [parity suite](../tests/native.test.mjs). Some combinations of generic constraints, recursive structures or large programs may be rejected by Blood after the Brindle checks. List and record copies favor correctness and can be expensive. Do not assume native code is faster or uses less memory for an arbitrary service. No native web-server performance claim is made.
