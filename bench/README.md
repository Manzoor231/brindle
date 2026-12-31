# Reproducing the measurements

Run these commands from the repository root on Linux x86-64. The standard build needs [the toolchain](../README.md#build-from-source). Install comparison dependencies separately. The HTTP and compilation scripts also use Python 3, Linux procfs, cgroup v2 and a current Go compiler. The recorded runs used Go 1.27.5. The test harness uses loopback only.

```sh
npm ci
npm run build
npm --prefix bench/comparison ci
mkdir -p bench/runs
python3 bench/batch.py --output bench/runs/batch.json
python3 bench/servers.py --seed 21674 --output bench/runs/http.json
python3 bench/compile.py --output bench/runs/compile.json
node bench/comparison/tokens.mjs bench/runs/tokens.json
```

Run benchmarks one at a time on a quiet host. Save new observations in `bench/runs` to keep the published evidence unchanged. For a short HTTP smoke run, add `--targets Brook Express --rounds 1 --warmup 200 --duration 500`. A smoke run tests the harness. Use repeated measurements for comparisons.

The checked-in [report](../docs/benchmarks.md) and [offline explorer](../docs/benchmarks.html) use the release files in `bench/results`. Regenerate them with `npm run bench:report`. The generator checks measured sample counts, medians, prompts and per-answer verdicts before writing.

## Workloads

* [HTTP](servers.py) prepares the seven services, chooses free ports, checks both routes, starts a fresh server for each route and iteration, runs a separate [closed-loop client](comparison/load.go), and records memory before warm-up and at the end. The client waits for headers and the body, validates the success status and exact trimmed JSON bytes on each request, and retains latencies. It counts timeouts and mismatches as errors. The harness aborts if any occur. Go client and Go service use `GOMAXPROCS=1` each. No request logging, TLS or database work is in the timed paths.
* [Batch execution](batch.py) runs a short-lived program with ten million iterations. It checks the result independently using the 101-item period. The reported wall times include startup and exit but exclude compilation. The native build uses release optimization.
* [Compilation](compile.py) changes the first function and a final assertion between adjacent runs. It measures whole subprocess wall time and Linux `wait4` usage. The standalone compiler reads a prepared file on stdin. Its symbol text is identical to the CLI input. All four executable targets are launched once per corpus size outside the timed block. Re-run with `--only 'brin check' 'brin build'` to focus on the CLI. The Blood and Go caches are warm. TypeScript uses strict mode, no ambient project types, ES2022 and skipLibCheck.
* [Token counts](comparison/tokens.mjs) measures the UTF-8 text of the fixtures in the checkout, including newlines. Each JavaScript fixture also has a total with the shared helper appended. Counts for short idioms include no imports or library implementation. The snippets are a textual comparison. They were not all compiled and the languages have different numeric and ownership semantics.
* [Artifact comparison](artifacts.py) expects two sets of standalone files. Build `examples/first.brin` and `examples/notes` with `bin/brin build FILE -o .build/first-before.mjs` and `-o .build/notes-before.mjs` in one revision. Save the files, then repeat for `first-trim.mjs` and `notes-trim.mjs` in the other. Run `python3 bench/artifacts.py --output bench/runs/artifacts.json`. The original revisions were `0aa452a` and `d1d3293`. Sizes include maps whose paths depend on checkout location. The first program includes an 8 ms asynchronous sleep. The server uses one in-memory SQLite worker. The first measurement ends on program exit, the second on the listening event.
* The optional `--baseline PATH` HTTP argument adds an earlier standalone Brook build using the same service source. The earlier run in `results/http.json` compared `e07642e` with the changes committed as `0aa452a`. Build `bench/comparison/service.brin` on the earlier revision before switching. All observations are retained, including slower runs. The release matrix in `results/http-release.json` excludes this historical target. It uses revision `3863132` and seed 21674. The earlier `results/http-final.json` used `97f3e43` and seed 9291.

## Small-model coding trials

Model source is the official [Qwen2.5-Coder-1.5B-Instruct-GGUF repository](https://huggingface.co/Qwen/Qwen2.5-Coder-1.5B-Instruct-GGUF/tree/f86cb2c1fa58255f8052cc32aeede1b7482d4361). The Q4_K_M file used here has SHA-256 `cc324af070c2ecbfd324a30884d2f951a7ff756aba85cb811a6ec436933bb046`. Weights are separate. Response files contain the complete original prompts and model outputs, so scoring can be repeated without a model. The model package uses a Linux x64 CPU binary. The root build supplies esbuild for bundling the isolated evaluator.

```sh
npm --prefix bench/ai ci --ignore-scripts
cd bench/ai
node check-grammar.mjs
node score.mjs responses.jsonl ../runs/replay.json
HOLDOUT=1 node score.mjs holdout-responses.jsonl ../runs/holdout.json
HOLDOUT=1 CONSTRAIN=1 node score.mjs grammar-responses.jsonl ../runs/grammar.json
BACKEND=1 node score.mjs backend-responses.jsonl ../runs/backend.json
BACKEND=1 CONSTRAIN=typed node score.mjs typed-responses.jsonl ../runs/typed.json
BACKEND=1 CONSTRAIN=bounded node score.mjs bounded-responses.jsonl ../runs/bounded.json
```

Set `MODEL` to the local GGUF path to repeat inference from `bench/ai`. Use empty result files or new names. The generator resumes by ignoring a matching language and task ID already in that file. The scorer verifies each saved input against the corresponding prompt.

```sh
node generate.mjs "$MODEL" ../runs/development.jsonl
HOLDOUT=1 node generate.mjs "$MODEL" ../runs/holdout.jsonl
HOLDOUT=1 CONSTRAIN=1 node generate.mjs "$MODEL" ../runs/grammar.jsonl
BACKEND=1 node generate.mjs "$MODEL" ../runs/backend.jsonl
BACKEND=1 CONSTRAIN=typed node generate.mjs "$MODEL" ../runs/typed.jsonl
BACKEND=1 CONSTRAIN=bounded node generate.mjs "$MODEL" ../runs/bounded.jsonl
```

The command with `CONSTRAIN=typed` reproduces the frozen profile with unbounded whitespace. Use `CONSTRAIN=bounded` to exercise the revised CLI profile with whitespace limits. Keep results from these runs separate. The change was made after observing a truncated answer in the original task set.

Each model call starts with a fresh context, CPU inference on two threads, a 2,048-token context, temperature zero, seed 993 and a 256-token output limit. Within a task pair the order alternates by task number. Different binaries, CPUs and sampling implementations can yield different outputs. No external API, hidden test examples, corrective prompts or syntax repairs assist generation. A complete pair of Markdown fences is removed before compilation. Responses that are truncated, wrong or uncompilable stay in the denominator.

[The evaluator](ai/score.mjs) appends a type assignment and test harness. It compiles Brindle against the prelude or TypeScript in strict mode without imports. It evaluates the resulting code in isolated QuickJS WebAssembly contexts with a 16 MiB heap limit, a 512 KiB stack limit and a 500 ms interrupt budget. Tests use only the pure language subset. Brindle's regular Node backend and I/O drivers are not exercised by this evaluation. Do not use the evaluator as a general hostile-code sandbox.

The original [24 problems](ai/tasks.mjs) and [20 problems](ai/holdout.mjs) are development evidence. `scores.json` used the first checker from `668a150`. `replay-scores.json` checked the exact same output after language changes. `holdout-scores.json` and `grammar-scores.json` used the revision recorded in `e07642e`. The [24 backend tasks](ai/backend.mjs) and typed profile were frozen at `80241a3` before generating their responses. Rechecking the recorded output on a newer compiler can change the result or diagnostic text. Label this as a replay.

See [the interpretation and main tables](../docs/benchmarks.md). Small samples on one model and hand-written workloads cannot predict adoption, maintainability or production throughput.
