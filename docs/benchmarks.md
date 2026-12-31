# Brindle measurements

[Explore the results offline](benchmarks.html) · [Reproduce the runs](../bench/README.md) · [Raw observations](../bench/results) · [Complete model responses](../bench/ai)

For a developer deciding whether to try Brindle, two findings stand out. The command-line checker finished the generated 1,000-function sample in 111 ms, compared with 1,125 ms for strict TypeScript. And a signature-specific grammar helped one small model write more Brindle functions that compiled. It still got nearly half the tasks wrong. The raw answers below show why that distinction matters.

The latest HTTP measurements use Brook from `3863132`. Compiler and batch results use `97f3e43`. The runs used a shared Linux 6.18 x86-64 environment with glibc 2.41, a two-CPU quota, 8 GiB memory limit, Node 24.22.3, Go 1.27.5, Blood 0.0.28 and TypeScript 5.9.3. Host load varied. The comparisons use interleaved orders, warm-ups and per-cell medians. No outliers were removed. The raw files preserve the ranges and trial order. No claims of statistical significance, general speed or token superiority follow from these data.

## 1. First-attempt coding

The fixed [backend set](../bench/ai/backend.mjs) consists of 24 single-function tasks covering pagination, quotas, access policy, status codes, normalization and list operations. Expected results come from separately specified test functions. Each prompt contains one signature, an idiom guide and a natural-language task. Hidden examples are omitted. TypeScript and Brindle receive comparable language-specific guidance. Brindle receives byte-for-byte identical prompts across all three decoding modes. The [typed grammar](../tools/typed-grammar.mjs) is an additional decoder input and is not counted as prompt tokens.

| Mode | Compiled | All cases passed | Mean prompt tokens | Mean answer tokens |
| --- | ---: | ---: | ---: | ---: |
| Brindle | 13/24 | 10/24 | 259.33 | 37.08 |
| Brindle + typed grammar | 23/24 | 13/24 | 259.33 | 31.25 |
| TypeScript | 24/24 | 24/24 | 251.00 | 29.17 |
| Revised grammar · follow-up | 24/24 | 13/24 | 259.33 | 31.17 |

Model and scorer settings are fixed in the [runbook](../bench/README.md#small-model-coding-trials). Qwen2.5-Coder-1.5B-Instruct Q4_K_M ran on CPU with greedy decoding and a 256-token generation cap. The model was given a fresh context each time. Each answer was used once, with paired Markdown fences stripped. The evaluator added a target signature check and invoked the function under a restricted QuickJS WebAssembly context. A pass requires compiling and matching every example. A model response can satisfy a grammar and still fail tests. Mean prompt and output counts use the model's tokenizer on the recorded text. A retokenized output count can differ from decoding steps, particularly for repeated whitespace.

**What changed in the paired Brindle runs.** With the grammar, the model produced compilable answers on 10 additional tasks and all 13 tasks where its unconstrained answer compiled. Both passed on 9 tasks, only the constrained answer passed on 4, only the unconstrained answer passed on 1, and neither passed on 10.

**Follow-up after seeing the results.** The original grammar allowed an unbounded run of whitespace. On task 23 the model spent its remaining budget on spaces and left the function unfinished. The [revised grammar](../tools/typed-grammar.mjs) at `aa1a5c5` caps whitespace. We reran all 24 prompts. Only that answer changed. It now compiled but returned the entire list, including nonpositive IDs. Correctness stayed at 13/24. This is a repeat on known tasks, separate from the original three-way comparison. [All follow-up answers](../bench/ai/bounded-responses.jsonl) and [scores](../bench/ai/bounded-scores.json) are included.

Several compilable mistakes were consequential. One offset formula omitted parentheses. A retry policy returned 1,000 for zero delay, and a method check lost case insensitivity. A type-correct authentication expression accepted two credentials when exactly one was allowed. In the offline report, select any task to compare the four raw answers and their individual verdicts.

[Unconstrained scores](../bench/ai/backend-scores.json) · [Typed scores](../bench/ai/typed-scores.json) · [Unconstrained outputs](../bench/ai/backend-responses.jsonl) · [Typed outputs](../bench/ai/typed-responses.jsonl)

### Development runs

These earlier trials informed the language and prompt design. They must be read separately. Different rows use different tasks, syntax or prompts. They cannot be pooled to estimate a single success rate.

| Trial | Brindle compiled | Brindle passed | TypeScript compiled | TypeScript passed |
| --- | ---: | ---: | ---: | ---: |
| [First 24 tasks](../bench/ai/scores.json) | 5/24 | 5/24 | 24/24 | 23/24 |
| [Same outputs under revised checker](../bench/ai/replay-scores.json) | 14/24 | 14/24 | 24/24 | 23/24 |
| [New 20 tasks](../bench/ai/holdout-scores.json) | 6/20 | 6/20 | 20/20 | 19/20 |
| [Same 20 prompts with general GBNF](../bench/ai/grammar-scores.json) | 13/20 | 11/20 | — | — |

The original results motivated final-value returns, compound assignment, numeric helpers and fixes for familiar syntax errors. The 20-task grammar trial was designed after examining that set's failures. The 24 backend tasks and typed profile were committed together before collecting their outputs. They measure one model and one family of small problems. There is no adversarial test set, human study, independent evaluation or multi-file coding sample here. A useful next test would pre-register new repositories, test fixes under equal wall-time budgets, use multiple models and include security-sensitive negative cases.

## 2. HTTP throughput, latency and memory

The [server harness](../bench/servers.py) ran seven targets in five randomized blocks. Each server started fresh for each route. A separate [Go client](../bench/comparison/load.go) used 16 concurrent closed-loop workers with connection reuse. A one-second warm-up preceded three seconds of measurement. Requests checked successful status and exact trimmed response bytes. A startup check also verified request ID and no-store headers. There were **2,292,956 successful measured responses and zero recorded errors** across 70 measured runs. Warm-ups and readiness probes are excluded.

| Server | GET req/s | GET p95 ms | GET peak MiB | POST req/s | POST p95 ms | POST peak MiB |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Brook | 8,709 | 4.57 | 62.1 | 5,380 | 7.99 | 68.4 |
| Express | 9,812 | 4.16 | 64.6 | 4,673 | 8.68 | 71.9 |
| Fastify | 20,422 | 1.99 | 75.6 | 8,639 | 6.12 | 81.3 |
| Hono | 8,507 | 5.16 | 71.4 | 8,130 | 4.21 | 73.6 |
| Elysia | 15,703 | 2.67 | 76.2 | 2,821 | 13.45 | 139.0 |
| Node | 15,606 | 2.80 | 58.2 | 10,709 | 3.34 | 62.8 |
| Go | 17,958 | 2.33 | 12.5 | 12,806 | 3.24 | 12.6 |

The GET route returns `{"id":"42","active":true}` for `/users/42`. POST `/sum` validates `{"a":3,"b":4}`, returns status 201 and `{"sum":7}`. Each target sets request IDs and security headers. The [service fixtures](../bench/comparison) use Brook, Express 5.3.0, Fastify 5.12.10, Hono 5.0.7 with its Node adapter, Elysia 1.4.34 with its Node adapter, plain Node HTTP and Go net/http. No Bun measurements are implied. Validation policies for rejected inputs and ID formats differ. No ORM, TLS, database, streaming, authentication or client network is in these timings.

Each p95 is the **median of five per-run p95 values**. Peak memory is the median of each server process's Linux `VmHWM`, divided by 1,024 to obtain MiB. It includes runtime initialization and excludes the client. A closed-loop client will reduce offered load under congestion, so these latencies do not describe an open-loop arrival pattern. Throughput varied substantially. Brook's GET range was 3,834–11,708 req/s and its POST range was 3,744–9,028 req/s. [Full release data](../bench/results/http-release.json) includes p50, p99, startup, idle and final memory for every run.

### Earlier HTTP runs

An [earlier run on revision 97f3e43](../bench/results/http-final.json) used seed 9291 and the same workload before numeric parameter declarations were added to Brook. It recorded 2,167,549 successful requests. Brook reached 9,761 GET and 4,986 POST requests per second, compared with 9,974 and 5,402 for Express. Keep the two runs separate. They were recorded in different sessions on a shared host with different ordering and load. The POST ranking changed between sessions. That does not establish a causal effect of the framework changes.

A profile of the initial server highlighted an exception on a normal missing-header path. The framework changed optional map lookup, raw header handling and response completion. The earlier [paired baseline matrix](../bench/results/http.json) recorded 8,163 → 7,883 GET req/s and 3,538 → 3,579 POST req/s for those revisions. The ranges overlap substantially. The data support no claim of a throughput improvement from those changes. The later release includes additional JSON token checks, URL validation and language changes.

## 3. Compilation and tool startup

The [corpus generator](../bench/compile.py) creates 10, 250 or 1,000 scalar functions plus a main function that calls each. Each measured block changes a function body and expected total. Every target has one warm-up and five measured runs per size. Each emitted program was also executed outside the timed section. Median elapsed time is in milliseconds. Peak MiB is the median Linux `wait4` maximum resident set at 1,000 functions.

| Command or API | 10 functions | 250 functions | 1,000 functions | Peak MiB |
| --- | ---: | ---: | ---: | ---: |
| brinc check | 2.94 | 8.05 | 12.05 | 13.0 |
| brin check | 132.62 | 145.90 | 110.97 | 33.2 |
| brin build | 107.19 | 111.96 | 128.94 | 35.6 |
| tsc check | 654.48 | 980.02 | 1124.96 | 133.9 |
| tsc emit | 744.56 | 828.80 | 1569.03 | 152.4 |
| Blood check | 52.15 | 84.19 | 200.07 | 67.8 |
| Blood dev | 826.79 | 1098.84 | 1112.00 | 109.0 |
| Go build | 269.59 | 210.83 | 265.85 | 44.4 |

For 1,000 generated functions, the median end-to-end Brindle check took **90.1% less time** and had **75.2% lower peak RSS** than the TypeScript check. This compares the two command-line tools on the same small task. It does not predict editor latency on a large application.

`brinc check` starts the native Blood frontend on a preassembled JSON input and includes input decoding. `brin check` also starts Node, resolves files and creates the request. `brin build` adds JS emission, host assembly, source maps and writing. The direct frontend is useful to an editor with an existing graph. TypeScript checks a larger language and standard library. Blood and Go native builds include different optimizations and linking. Compiler caches, process startup, target formats and diagnostic functionality differ. The RSS measurement is a high-water value, can include an inherited process floor and is not the sum of overlapping worker memory.

[Release measurements](../bench/results/compile-final.json) · [Earlier measurements](../bench/results/compile.json)

## 4. Native batch runtime and artifact size

A separate [batch script](../bench/batch.py) ran the identical ten-million-item calculation on two Brindle targets, Go and direct JavaScript. Each iteration computes a remainder and applies one of two rates. The expected total, `2248510415`, was independently checked by summing complete periods. The measurement includes startup, computation, output and exit. Compilation was excluded. There was one warm-up and 13 randomized blocks per target.

| Target | Median wall ms | Min–max ms | Median CPU ms |
| --- | ---: | ---: | ---: |
| Brindle native | 42.01 | 31.45–54.09 | 41.30 |
| Brindle Node | 191.35 | 142.01–298.23 | 207.15 |
| Go | 22.75 | 17.71–35.25 | 24.04 |
| JavaScript | 100.97 | 79.48–164.40 | 111.65 |

The Brindle arithmetic guards are part of the measured program. The JavaScript and Go implementations have different overflow behavior outside this workload. These numbers are [batch results](../bench/results/batch.json) for short-lived processes on this CPU. They cannot predict performance of a long-running service.

An earlier [artifact experiment](../bench/results/artifacts.json) compared `0aa452a` and `d1d3293`. The compiler began following reachable function references and selecting a smaller host for applications without the I/O module.

| Artifact | Before bytes | After bytes | Before median ms | After median ms |
| --- | ---: | ---: | ---: | ---: |
| First example | 169,490 | 9,424 | 182.73 | 101.35 |
| Notes server | 201,904 | 200,979 | 469.09 | 379.28 |

The script measures full completion for the example, including an 8 ms sleep, and time to the listening event for Notes with one in-memory worker. Thirteen runs followed a warm-up. Source-map paths affect bytes. These are historical sizes for those revisions. The release contains more functionality.

## 5. Token efficiency

[The token script](../bench/comparison/tokens.mjs) uses js-tiktoken 1.0.21. The short idioms are an integer function, a record, a list sum and generic identity. The literal strings and counts for each idiom are preserved in [the raw results](../bench/results/tokens.json). The small snippets measure syntax only. They do not have identical ownership or error contracts and were not all compiled.

| Language | UTF-8 bytes | o200k_base | cl100k_base |
| --- | ---: | ---: | ---: |
| Brindle | 169 | 69 | 69 |
| TypeScript | 226 | 72 | 72 |
| Go | 195 | 67 | 67 |
| Blood | 185 | 79 | 79 |
| Rust | 174 | 76 | 76 |
| Zig | 217 | 89 | 89 |

| Service fixture | Entry o200k | With shared code o200k | Entry cl100k | With shared code cl100k |
| --- | ---: | ---: | ---: | ---: |
| Brook | 149 | 149 | 157 | 157 |
| Go | 423 | 423 | 410 | 410 |
| Express | 148 | 304 | 147 | 303 |
| Hono | 160 | 316 | 157 | 313 |
| Fastify | 195 | 351 | 194 | 350 |
| Elysia | 153 | 309 | 153 | 309 |
| Node | 221 | 377 | 219 | 375 |

The Brindle service includes 149 o200k tokens. Express has 148 in its entry and 304 with its local helper. Neither total includes the framework implementation or dependency source. Libraries shift code out of the application. The four short Brindle snippets used 69 tokens against 72 for TypeScript and 67 for Go. This is a narrow observation. Real agent cost also includes discovery, prompts, error repair, tool output and tests.
