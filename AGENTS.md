# Working on Brindle

The compiler is in `compiler/*.blood`. Use Blood 0.0.28 and Clang 16+. Node 24.12 or newer runs the tooling and generated applications. Build with `npm ci` and `npm run build`. Run `npm test` after changing code. The byte offsets returned by the compiler refer to the exact input revision.

When writing `.brin`

- Run `bin/brin doc core --public` and `bin/brin doc brook --public` to look up exact functions. Read `docs/language.md` for the grammar.
- Declare parameters and result types. Omit the result for Unit. A final value or `return` completes a non-Unit function. Separate statements with a newline.
- Use `let` for immutable bindings and `var` for reassignment. Use free functions such as `length(s)`, `size(xs)`, `append(xs, x)` and `at(xs, i)?`. Lists are immutable.
- Use named record construction, as in `Person(name: "Ana")`. Parameters of ordinary calls are positional. `use foo` imports public declarations under `foo.`.
- Mark failures with `!` after the signature. A call such as `await db.one[Row](pool, sql, params)?` requires an async body and failure handling. A `try` body still requires `?`.
- Use `Job[Request, Reply]` for a stored async fallible callback with one parameter. Use `T: Json` for generic wire values.
- Keep request values in bound SQL parameters. Set a route's required role explicitly. Never log request bodies, authorization values or private paths.
- Run `bin/brin check FILE --json`, `bin/brin lint FILE --json`, `bin/brin fmt FILE --check` and `bin/brin test FILE`. `brin fix` previews candidate repairs. Inspect the diff and run tests after applying an edit.

When changing syntax, rerun parser tests, format every fixture twice, exercise editor and MCP messages and record the compiler version used for each evaluation. Benchmarks preserve raw observations and their exact fixtures. Keep results from different prompts, models, targets and revision sets separate.
