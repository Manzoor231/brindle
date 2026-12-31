# Security and deployment boundaries

**Experimental developer build.** Use synthetic data and trusted local projects. Testing covers the included fixtures and local Linux environment. There has been no independent security review, long-duration production soak, or cross-platform compatibility certification.

## Trust boundaries

* The Blood 0.0.28 compiler and its runtime are early pre-alpha. The upstream [security policy](https://github.com/anomalyco/blood/blob/43c7aae77bef70bac5f6d33d07cf5c41faaf55b6/.github/SECURITY.md) documents ownership-checker gaps. Use official checksummed releases. Keep caches private. Do not process arbitrary untrusted projects in a privileged compiler service.
* The source language has no raw-pointer access, eval or free-form native import. The project loader grants native declarations only to bundled library sources. The internal JSON API is for trusted tooling. Its caller supplies the source trust bit and can bypass CLI policy. Never expose the compiler subprocess as a raw network endpoint.
* The JS runtime, Node, SQLite, the bundled WebSocket implementation and the machine running them are trusted. A local package can call ordinary I/O operations. A content hash verifies agreement with the lock. It does not authenticate a publisher. Review the dependency, its lock changes and its effects before running it.
* MCP starts with inspection and preview functionality. `--write` enables project creation and applying changes. `--allow-run` enables local test execution. Use narrowly scoped project roots and a dedicated account or disposable container. These switches do not constitute OS sandboxing. Keep the inspector and LSP on local stdio/loopback.
* A compiled service inherits its process environment. Do not share unnecessary credentials. Only configured setting names are readable through `io.setting`. Hidden values can still influence secret comparisons. Never run untrusted code with real credentials.

## Recommended operating posture

1. Bind to loopback or a private network behind a maintained TLS terminator. Enforce request, connection, timeout, rate and upstream body limits there. Configure strict host and origin policy. Validate proxy behavior for upgrades and event streaming. Use a separate public network boundary for untrusted clients.
2. Run as a non-root identity. Give the service private directories for SQLite and files. Prevent writes to their parents by unrelated users. Do not co-locate secrets, symlinks or externally managed files there. The filename checks do not protect against a hostile process racing changes to the root directory.
3. Issue independent, random credentials per role. Rotate them outside source control. Assign policy deliberately to each route. Treat the demo's open GET and echo routes as public. Replace static tokens with a reviewed identity service for multi-user or revocable access. The application does not implement rate limiting, account management or distributed session state.
4. Bind every SQL value separately. Review raw migration SQL and run migrations under controlled maintenance. Test rollback from a fresh backup. Limit query cost and application memory. A finite pool cannot make unbounded work safe or cancellable.
5. Turn off development mode and stack logging. Monitor sanitized request logs, worker availability, backing storage, process memory, active sockets, event-loop lag and application failures. Deploy with a process supervisor and health checks. Establish load-specific latency and error budgets.
6. Re-run the tests, dependency review and representative load/soak workloads on the deployment hardware. Revalidate each Blood, Node or library upgrade. Do not infer native security properties from the absence of a language-level raw pointer API.

## Known limitations

* The decoder rejects duplicate JSON object members, non-decimal integer syntax and ill-formed strings. Numeric syntax is deliberately narrower than OpenAPI’s mathematical integer type. It does not enforce a canonical serialization order or Unicode normalization. Content negotiation supports UTF-8 JSON, plain text, SSE and text socket frames.
* The native backend shares the pre-alpha Blood runtime. It is limited to synchronous helpers and does not implement Brook transport. Trap messages on the native backend come from Blood.
* Per-request and per-frame limits guard specific inputs. There is no general deadline, CPU metering, cancellation propagation, total heap limit or fairness guarantee. CPU-intensive loops block request progress. The server bounds live connections and concurrent dispatches. That is not equivalent to per-client throttling.
* Some protocol-level errors and post-upgrade failures cannot use the same envelope as an ordinary controller error. Automatic OpenAPI generation covers typed HTTP operations and the base status for raw ones. A production gateway may need to supply additional protocol policy.
* Database transactions must use their leased connection. A failing rollback, native driver crash or resource exhaustion can leave the pool degraded. There is no automatic connection replacement, cross-process cache invalidation or distributed failover. Migrations assume trusted SQL without transaction-control statements.
* The server drains normal requests on SIGTERM and SIGINT. Long-running work may be cut off. `brin dev` replaces a process after a successful compile. Application-level startup errors are possible even when static checking succeeds.

Operational errors should be reported with the toolchain version, minimal sanitized source, expected behavior, actual status and redacted diagnostics. Do not post access tokens, private data, compiled source maps with sensitive paths, or database files.
