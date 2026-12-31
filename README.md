# Brindle

**A typed backend language for building APIs with coding agents.** Write a controller in Brindle and its types tell Brook which requests to accept and which OpenAPI schema to publish. A compiler written in [Blood](https://github.com/anomalyco/blood) lets your editor or agent inspect the same program, preview a change and check it against the current revision.

**[Download the 0.1.0 developer preview](https://github.com/Manzoor231/brindle/releases/tag/v0.1.0)** · Experimental · Linux x86-64 tested · Node 24 application runtime · Optional native Blood target for synchronous programs

[Why try Brindle](docs/release.md) · [Research](docs/research.md) · [Language](docs/language.md) · [Architecture](docs/architecture.md) · [Brook](docs/framework.md) · [Agents](docs/agents.md) · [API index](docs/api/index.json) · [Measurements](docs/benchmarks.md) · [Interactive benchmark report](docs/benchmarks.html) · [Security](docs/security.md)

```brin
use brook

type Person { name: Text }
type Message { greeting: Text }

async fn welcome(
  _req: brook.Request,
  person: Person
) -> Message! {
  let text = "Welcome, " + person.name
  Message(greeting: text)
}

async fn main()! {
  let app = brook.app()
  brook.post(app, "/welcome", welcome)?
  brook.docs(app, "Greetings", "1.0.0")?
  await brook.listen(app, 3000)?
}
```

One controller signature supplies both the request validator and the response schema. The `!` declares the possibility of failure. The `?` at each call site makes propagation explicit. A request with extra fields or a number in place of a name fails before the controller runs. [The runnable greeting example](examples/hello.brin) also has path parameters, configurable ports and an embedded test.

## Run the prepared distribution

Use Node 24.12 or newer in the 24.x line. The prepared package includes the native Brindle compiler and bundled JavaScript runtimes. Running the default target needs neither npm installation nor a separate Blood compiler. Run the following commands inside the unpacked `brindle` directory. If you have the source-only checkout, [build it first](#build-from-source).

```sh
export PATH="$PWD/bin:$PATH"
brin --version
brin run examples/first.brin
brin verify examples/notes --json
brin run examples/hello.brin
```

The first program prints `{"left":4,"right":6}`. The server announces its address on standard error. Try it from another terminal, then stop it with Ctrl+C.

```sh
curl -i http://127.0.0.1:3000/hello/Ada
curl -i -H 'content-type: application/json' --data '{"name":"Ada"}' http://127.0.0.1:3000/welcome
curl -i -H 'content-type: application/json' --data '{"name":7}' http://127.0.0.1:3000/welcome
curl -sS http://127.0.0.1:3000/openapi.json
```

## Run the persistent Notes REST API

The [server](examples/notes/main.brin) wires middleware, access roles, SQLite workers, streamed events, file and socket routes. The [controllers](examples/notes/notes.brin) implement migrations, validation, CRUD and cache invalidation. Review the generated [OpenAPI 3.1 document](examples/notes/openapi.json).

```sh
bin/brin build examples/notes -o .build/notes.mjs --no-map
export BRIN_TOKEN_EDITOR="$(node -p 'require("node:crypto").randomBytes(32).toString("hex")')"
export BRIN_TOKEN_FILES="$(node -p 'require("node:crypto").randomBytes(32).toString("hex")')"
BRIN_PORT=3000 node .build/notes.mjs &
server_pid=$!
```

Once the listening event appears, use the **same shell** to keep credentials local to the session. If starting the downloaded standalone demo directly, substitute its path for `.build/notes.mjs`. With no tokens configured the write and file routes reject access. GETs for notes are public. Use synthetic data.

```sh
api=http://127.0.0.1:3000
curl -fsS "$api/health"
created=$(curl -fsS -H "Authorization: Bearer $BRIN_TOKEN_EDITOR" \
  -H 'content-type: application/json' \
  --data '{"title":"First note","body":"Compiled by Blood"}' "$api/notes")
echo "$created"
id=$(echo "$created" | node -p 'JSON.parse(require("node:fs").readFileSync(0,"utf8")).id')
curl -fsS "$api/notes/$id"
curl -fsS -X PUT -H "Authorization: Bearer $BRIN_TOKEN_EDITOR" \
  -H 'content-type: application/json' \
  --data '{"title":"Updated","body":"Validated"}' "$api/notes/$id"
curl -N "$api/events"
curl -fsS -X DELETE -H "Authorization: Bearer $BRIN_TOKEN_EDITOR" "$api/notes/$id"
kill -TERM "$server_pid"
wait "$server_pid"
unset BRIN_TOKEN_EDITOR BRIN_TOKEN_FILES
```

| Endpoint | Contract |
| --- | --- |
| `GET /`, `GET /health` | Links and readiness |
| `GET /notes?limit=20`, `GET /notes/:id` | Public reads, limit from 1 to 100 |
| `POST /notes`, `PUT /notes/:id`, `DELETE /notes/:id` | Editor bearer credential, JSON on create and update |
| `PUT /files/:name`, `GET /files/:name` | Files credential, `{"data":"text"}` on upload |
| `GET /events`, `WS /echo` | Three server-sent events or up to 32 text echoes |
| `GET /openapi.json` | Schema generated from typed HTTP controllers |

SQLite defaults to `.brindle/data/notes.sqlite` under the process working directory. A file-backed database survives restarts. The server binds to `127.0.0.1` unless `BRIN_HOST` is set. Put a reviewed TLS terminator and traffic controls in front of any network exposure. Read [the security boundaries](docs/security.md) first.

## Build from source

Prerequisites for the tested path are Linux x86-64, Node 24.12+, npm, Blood 0.0.28, Clang 16+ and a system linker. Upstream specifies Haswell/Zen or newer for x86-64. The included prebuilt executables were linked on Linux and require glibc 2.34 or newer. Rebuild on your own host if needed.

Use the [official Blood release](https://github.com/anomalyco/blood/releases/tag/v0.0.28) or inspect the upstream installer before invoking it. The installer checks the release archive against the published checksums.

```sh
curl -fsSL https://blood-lang.org/install.sh -o blood-install.sh
# Inspect the downloaded installer before running it.
sh blood-install.sh --version 0.0.28
export PATH="$HOME/.blood/bin:$PATH"
blood --version
clang --version
node --version

npm ci
npm run build
npm test
npm run docs:check
```

For the full verification pass, including native parity, run `npm run verify`. Run `node probes/verify.mjs` for the isolated Blood capability tests. Rebuild the generated JSON references with `npm run docs` after changes to the API. The model and comparison packages are separate from the application toolchain. See [benchmark reproduction](bench/README.md).

### Package and verify a release

In a clean Linux x86-64 Git checkout, run `npm run verify` followed by `npm run release` with Python 3.12+. The second command archives the tracked source at HEAD, adds a build manifest, packages the prepared compiler and bundled runtimes, builds a standalone Notes module, computes checksums and tests the distribution without npm dependencies. Outputs go in `.build/dist`. To check the files again, change into the output directory and run `sha256sum -c brindle-SHA256SUMS.txt`. Checksums detect corruption. They do not authenticate the origin.

To stage a static release site, install Pandoc 3.1+ and run `npm run site` after packaging. The result includes a landing page, readable guides, an interactive report and the checked downloads. The ZIP is in `.build/dist` with `index.html` at its root. Nothing is uploaded. Review [the publication checklist](docs/publishing.md) before sharing.

The [Blood notices](third_party/blood) and [ws license](third_party/ws/LICENSE) accompany the package. The model weights, external compilers, package caches, personal credentials and databases are excluded. Regenerate the offline report from the archived data with `npm run bench:report`.

## Build a service or a native helper

```sh
bin/brin new sample --api
bin/brin verify sample --json
bin/brin dev sample
# Stop the watcher before starting another service on the same port.
bin/brin build sample --no-map -o .build/sample.mjs
node .build/sample.mjs
```

The default build is one ES module. A Node runtime provides GC and task scheduling. Low-level HTTP, WebSocket, file and SQLite driver bindings live in [runtime](runtime). All routing, middleware, authorization, request adaptation, controller registration, pool policy, migrations and OpenAPI generation live in [Brindle source](lib). No other web framework is linked into Brook.

The [experimental native backend](docs/native.md) compiles a synchronous subset through Blood. To try it, run `bin/brin build examples/ledger.brin --target native -o .build/ledger` followed by `.build/ledger`. Use `--target blood` to inspect the generated Blood. Brook currently requires the Node target.

## Agent workflow

```sh
bin/brin doc brook --symbol post
bin/brin check examples/notes --json
bin/brin ast examples/first.brin
bin/brin lint examples/notes --all --json
bin/brin fmt examples/hello.brin --check
bin/brin test examples/notes --all
bin/brin grammar --typed --signature 'fn eligible(age: Int) -> Bool'
```

[The agent guide](docs/agents.md) covers JSON diagnostics, previewable AST edits and semantic rename, reviewed repairs, local integrity-locked dependencies, editor setup, MCP and constrained generation. Start `bin/brin lsp --root DIR` or `bin/brin mcp --root DIR` over stdio. MCP defaults to read and preview operations. Give write and run capabilities only to trusted projects.

## What is proven so far

The repository contains runnable code, [conformance tests](tests), [Blood probes](probes/README.md), [raw performance observations](bench/results) and [complete small-model responses](bench/ai). The [benchmark report](docs/benchmarks.md) distinguishes compilation from correctness and reports unsuccessful attempts. One small model performed better in TypeScript on these prompts. The measurements give no basis for a general claim that Brindle beats established languages or frameworks.

This is an experimental compiler and framework. Blood is itself early pre-alpha. Source restrictions, checked operations and managed application memory reduce some classes of mistakes. They provide no formal memory-safety guarantee. Deployment hardening, a broader type system, a package registry, additional database drivers, general cancellation, incremental compilation, independent security review and larger multi-model evaluations remain future work.

## License

Original Brindle and Brook code and documentation are available under the [MIT License](LICENSE). Third-party components retain their [own licenses](third_party). The MIT grant excludes third-party model outputs in the evaluation data.
