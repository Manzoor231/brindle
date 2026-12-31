# Brook backend guide

Brook is the Brindle library in [brook.brin](../lib/brook.brin), [db.brin](../lib/db.brin) and [cache.brin](../lib/cache.brin). The [typed I/O declarations](../lib/io.brin) expose raw operations. Request matching, hook order, auth, controller adapters, errors, API descriptions, pool policy, migrations and caching are implemented in Brindle. Node supplies scheduling, transport, file operations, a WebSocket driver and worker-owned SQLite connections.

## A complete endpoint

```text
use brook

type Input { name: Text }
type Welcome { greeting: Text }

async fn greet(_req: brook.Request, input: Input) -> Welcome! {
  if trim(input.name) == "" {
    fail Error(code: "invalid", message: "A name is required")
  }
  Welcome(greeting: "Hello, " + input.name)
}

async fn main()! {
  let app = brook.app()
  brook.post(app, "/welcome", greet)?
  brook.docs(app, "Welcome", "1.0")?
  await brook.listen(app, 3000)?
}
```

A request such as `curl -i -H 'content-type: application/json' --data '{"name":"Ada"}' http://127.0.0.1:3000/welcome` returns 201 and a JSON object. A missing, extra or wrongly typed field fails with a 400 response. The POST adapter infers the input and result from the controller. A declaration using `Table[Text]` as the body fails compilation because it does not satisfy `Json`.

### Registration

| API | Controller signature | Success |
| --- | --- | --- |
| `brook.get` | `Job[brook.Request, O]` | 200 JSON |
| `brook.post` | `Job[brook.Request, I, O]` | 201 JSON |
| `brook.put_json` or `brook.patch` | `Job[brook.Request, I, O]` | 200 JSON |
| `brook.delete` | `Job[brook.Request, O]` | 200 JSON |
| `brook.route` | `Job[brook.Request, brook.Reply]` | Explicit media type, status and body |
| `brook.websocket` | `Job[brook.Request, Socket, Unit]` | WebSocket text session |
| `brook.before` | `Job[brook.Request, Unit]` | Continue on success or fail early |
| `brook.after` | `Job[brook.Request, brook.Reply, brook.Reply]` | Transform a buffered success |

`I` and `O` must satisfy `Json`. Register middleware under unique names. Handlers are explicitly fallible async functions even for synchronous application logic. This keeps stored callback types exact. Use named functions or closures over application state. See the [Notes controllers](../examples/notes/notes.brin).

### Request lifecycle

1. The transport parses HTTP, assigns a random request ID, bounds the request target and header block, and rejects duplicate security-sensitive headers and query keys. It accepts HTTP/1.x over cleartext on loopback by default.
2. Brook matches a literal route first. A dynamic pattern such as `/notes/:id` captures a decoded segment. Duplicate or overlapping dynamic patterns for one method are rejected during registration. Dot segments, encoded separators, malformed percent escapes and empty segments fail. There is no implicit trailing slash redirect. HEAD uses the GET controller.
3. For protected routes, Brook verifies a bearer credential and records the granted role in the request state. Brook checks declared numeric inputs before running pre-hooks in registration order. A failure short-circuits the chain.
4. Typed body adapters require `application/json` with no parameters or one UTF-8 charset. Compressed input, duplicate fields and invalid UTF-8 are rejected. The transport reads a bounded 65,536-byte UTF-8 body. `decode[I]` checks the compiled schema before calling the controller. Raw query strings and path parameters remain available as text.
5. The controller returns a typed value or a raw reply. Buffered responses visit the post-hooks in registration order. Headers are hardened before sending. A started stream or upgraded socket skips the buffered post-hooks.
6. Application failures map to JSON errors. Logs contain request ID, method, route pattern, status and duration. They omit the query, body, credentials and concrete path. Protocol rejections before dispatch and unexpected runtime traps have separate transport handling.

Use `brook.param(req, "id")?` for a required capture, `brook.query(req, "limit", "20")` for a query default and `brook.header(req, "accept")` for a case-normalized header lookup. A request has an initially empty `state: Table[Text]` per invocation. Hook mutations are visible to subsequent handlers.

### Numeric path and query parameters

Register the route first. A call to `brook.int_path(app, "GET", "/notes/:id", "id", 1, 9007199254740991)?` makes the capture a required, positive integer. The [Notes service](../examples/notes/notes.brin) declares its page size once with `brook.int_query(app, "GET", "/notes", "limit", 1, 100, 20)?`. A missing value selects 20. Empty, out-of-range and non-decimal values fail with HTTP 400. The same rules set the OpenAPI type, minimum, maximum and query default. Unknown query keys have no effect unless the application reads them.

Use `let count = brook.number(req, "limit")?` inside a hook or controller to get a checked `Int`. Calling `number` for an undeclared parameter is a configuration error. Each method has its own declarations. Use the same path capture names across methods to keep the OpenAPI path unique. Startup rejects inconsistent templates, duplicate numeric rules, missing captures, name collisions and out-of-bounds defaults.

### Errors

| Error code | HTTP status |
| --- | --- |
| `invalid`, `range` | 400 |
| `unauthorized` | 401 and a Bearer challenge |
| `forbidden` | 403 |
| `missing` | 404 |
| `method` | 405, including an `Allow` header |
| `conflict` | 409 |
| `too_large` | 413 |
| `media` | 415 |
| `busy` | 503 |
| Other failures | 500 |

Keep application 4xx messages safe to display. The default 5xx envelope suppresses the original message. A handler cannot change HTTP status after starting a stream. The access log then describes application handling and is not a wire-level audit.

## Authentication and authorization

Configure credentials by environment variable name. For example, `brook.credential(app, "editor", "BRIN_TOKEN_EDITOR")?` creates a role. After registering a route, `brook.protect(app, "POST", "/notes", "editor")?` requires that role. A protection entry referencing a missing route or role fails at startup. The example uses separate editor and file tokens. Unset or short secrets never authorize. Generate high-entropy values, use separate values per role, and keep them in a secret manager.

The binding accepts keys matching `BRIN_TOKEN_[A-Z0-9_]+`. It compares fixed-length digests with Node's `timingSafeEqual`. Supplied credentials must use the exact `Bearer ` prefix. Authentication does not silently trust forwarded identity headers. A recognized token for the wrong role receives 403. A missing or unrecognized token receives 401.

This is a small static service-token mechanism. It lacks user accounts, token expiry, revocation lists, audit storage and identity federation. Treat every unprotected route as public. Terminate TLS at a trusted reverse proxy and enforce authorization for every sensitive read and write. The demo's note reads are deliberately public. Never put real private data in it.

## Streaming, sockets and files

* `brook.start_stream` begins a response. Each `await brook.chunk(req, data)?` respects Node write backpressure. `brook.finish(req)?` ends the response. For event streams use `start_events` and `event`, which JSON-encode each data value. The demo sends three events and ends.
* `brook.websocket` uses the same path and role matching as ordinary routes under method `WS`. `io.read_frame` and `io.write_frame` support UTF-8 text. Cross-host browser origins are rejected. Compression is disabled. The driver caps frames at 64 KiB and queues up to 32 unread messages. The demo ends after 32 echoes. This is a bounded demonstration without a durable broker or reconnect protocol.
* `io.read_file` and `io.write_file` work with regular UTF-8 files up to 1 MiB. Names use a single ASCII basename, start with an alphanumeric character, and have a maximum of 127 characters. Reads refuse symlinks and multiply linked files. Writes use an exclusive temporary file followed by rename. The HTTP upload example is also subject to the smaller JSON body limit. Use a private, service-owned directory for `BRIN_FILES`.

## Database lifecycle

```text
use db

type Entry { name: Text }

async fn main()! {
  let pool = await db.open(":memory:", 1)?
  let schema = db.Migration(version: 1, sql: "CREATE TABLE people(name TEXT)")
  await db.migrate(pool, [schema])?
  let n = await db.execute(pool, "INSERT INTO people VALUES(?)", ["Ada"])?
  assert n == 1
  let row = await db.one[Entry](pool, "SELECT name FROM people WHERE name=?", ["Ada"])?
  print(row.name)
  await db.shutdown(pool)?
}
```

A pool holds 1–8 connections. Each is a dedicated Node worker with a synchronous SQLite connection. In-memory databases require one connection. The low-level host caps the process at 16 connections. A bounded Brindle channel supplies available connections. A normal failure returns the borrowed connection, and `shutdown` marks the pool closed before draining it. Queries return at most 10,000 rows and approximately 4 MiB of serialized results. Values are currently bound as text. Use SQL casts or column affinity for integers, and select column names that exactly match the target record. There is no SQL schema analysis or nullable column type.

`db.transaction` obtains a single connection, begins an immediate transaction and calls a `Job[Connection, T]`. Use the supplied connection inside the callback, with `io.sql_run` or `io.sql_rows`. Re-entering a one-slot pool from that callback may deadlock. A `finally` block attempts rollback on a failure or trap, and the lease is returned in a separate `finally` block. Avoid manual transaction-control statements in migration scripts. Do not retain a borrowed connection after the callback returns.

Pass the complete ordered list of migrations on every launch. The runner stores version and SHA-256 of the SQL in `_brook_migrations`. Startup refuses gaps, changes to old SQL and databases newer than the application. New migrations run transactionally. The service uses a private `BRIN_DATA` directory. SQLite operates with foreign keys, WAL for file databases, a bounded busy timeout and extension loading disabled. A service operator remains responsible for backups, checkpointing and monitoring.

## Caching

`cache.create[T](limit, ttl_ms)?` returns a process-local bounded cache. `get` moves a hit to the recent end. `store` evicts the least recently used entry at capacity. The cache currently materializes a key list for eviction. `fetch` checks a generation before writing the result of a deferred load, so a concurrent invalidation cannot refill the key with a stale value. Invalidation is conservative across the whole cache. This prevents a stale refill at the cost of dropping unrelated in-flight fills. Values are visible to all requests using that cache. Include identity and authorization in a cache key if its contents vary by user. The example caches only public single-note reads.

## OpenAPI

Call `brook.docs(app, title, version)?` after route registration. It snapshots `brook.openapi` and installs `GET /openapi.json`. Type descriptors drive the request and response schemas, required fields and additional-property policy. Protected operations include a bearer requirement and `x-role`. Dynamic names use OpenAPI braces. Raw routes provide less type information than typed routes. Socket sessions are omitted. Additional custom query rules, business constraints, post-hook transformations and all possible status codes are not inferred. [The checked-in demo specification](../examples/notes/openapi.json) can be inspected without a running process.

## Operational settings

| Setting | Default | Scope |
| --- | --- | --- |
| `BRIN_HOST` | `127.0.0.1` | Listener address |
| `BRIN_PORT` | `3000` | Example port. Zero selects an ephemeral port. |
| `BRIN_LOG` | `on` | `off` disables request access lines. The listener still announces its address. |
| `BRIN_DEBUG` | disabled | `1` includes stacks on standard error. Use locally. |
| `BRIN_DATA` | `.brindle/data` | SQLite root relative to the process working directory |
| `BRIN_DB` | `notes.sqlite` | Notes database basename |
| `BRIN_POOL` | `2` | Example pool width |
| `BRIN_FILES` | `.brindle/files` | Private file root |
| `BRIN_TOKEN_EDITOR`, `BRIN_TOKEN_FILES` | unset | Separate random bearer tokens of at least 24 bytes |

See [security and deployment](security.md) before exposing any service.
