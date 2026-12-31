# Brindle 0.1.0

**An experimental backend language for people who build APIs with coding agents.**

A small API change can leave you with four jobs. Update the type, edit the request validator, fix the OpenAPI document and tell the agent which version to trust. Brindle and its web framework, Brook, let you do the first three in one place. The compiler gives your agent a way to check the fourth.

Say you add a required `title: Text` field to the type a POST controller accepts. Brook will reject a missing title, the generated schema will list it as required, and the compiler will flag constructors that still use the old shape. A rule like “reject titles made entirely of spaces” still belongs in your code and tests. The [Notes service](../examples/notes/notes.brin) shows that distinction.

## Three reasons to try it

1. **Short feedback on small changes.** On a generated 1,000-function sample, a full `brin check` took a median 111 ms and 33.2 MiB peak RSS. Strict TypeScript took 1,125 ms and 133.9 MiB. That is 90.1% less elapsed time and 75.2% less peak memory in this comparison. TypeScript supports a much larger language and library. These figures describe five runs per tool on one shared Linux host.
2. **Changes you can review.** Ask for a symbol, inspect its declaration, preview a targeted edit, then run `brin verify`. AST edits use byte ranges and a revision. The tool rejects stale edits and rechecks the affected program before writing. MCP separates inspection, writing and running tests.
3. **A small service you can take apart.** The compiler is written in Blood. Brook, SQLite pool policy, transactional migrations and cache invalidation are ordinary Brindle code. A default build produces one ES module that runs on Node 24.12+ without installing npm dependencies on the server.

## What surprised us

We gave a small local model 24 backend tasks. On its own it wrote 13 Brindle answers that compiled. Giving it a grammar based on each signature raised that to 23, a gain of 41.7 percentage points. Correct solutions went from 10 to 13. On these same tasks TypeScript passed all 24.

On task 23, the model spent the remaining generation budget on whitespace. We limited whitespace in the grammar and repeated the experiment. Every answer now compiled. The new function still returned all job IDs when the task asked for positive IDs only. **It passed the compiler and failed the test.** That is why the test runner is part of the agent workflow.

The source is compact, though the differences depend on what you count. Four small examples used 69 o200k tokens in Brindle, 72 in TypeScript and 67 in Go. The Brook and Express service entry files were nearly tied at 149 and 148 tokens. Adding Express’s shared helper brought that fixture to 304. Framework internals were excluded on both sides.

[Explore the answers and measurements](benchmarks.html) · [Read the methods and limitations](benchmarks.md) · [Reproduce the trials](../bench/README.md)

## How Brook compares with Express

On the latest loopback run, Brook’s median JSON POST throughput was 5,380 requests per second against 4,673 for Express, a 15.1% lead. GET went the other way at 8,709 versus 9,812, an 11.2% gap. Peak server memory was 3.8% lower for GET and 4.9% lower for POST. All percentages use the unrounded medians.

Fastify had higher throughput than Brook on both routes. In an earlier session Express also led Brook on both. The five-run ranges overlapped. We would choose Brook for the connection between types, validation and tools. These measurements do not establish an overall speed advantage.

## Who should try it

Try Brindle if you are prototyping a small JSON service, experimenting with a coding agent, or curious how a compiler can expose enough information to make edits reviewable. The [quick start](../README.md) includes a greeting endpoint and a complete SQLite-backed REST service.

Keep your current stack for a critical deployment. Brook needs Node for networking. The optional native Blood target only handles synchronous programs. The package manager handles local files, and the demo uses static bearer credentials. There has been no independent security audit. If your main concern is request throughput, compare the [HTTP results](benchmarks.md#2-http-throughput-latency-and-memory) and run your own workload before choosing.

## Short announcement

> We built Brindle because we wanted our coding agent to be able to check its work. Give Brook a typed handler and it knows what JSON to accept and what OpenAPI schema to publish. The compiler gives you precise diagnostics, reviewable edits and a test command.
>
> On 24 small tasks, a grammar helped a local model produce 23 compilable Brindle answers instead of 13. Only 13 passed the tests. We’re sharing all the answers, including the ones that compiled but got the logic wrong. Try the Notes API, change a field and see which mistakes the tools catch.
>
> Brindle 0.1 is experimental. The compiler is written in Blood. The web framework is written in Brindle.
