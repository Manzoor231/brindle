# Blood capability probes

From the repository root, run `node probes/verify.mjs` with Blood 0.0.28 and Clang 16 or newer on the path. This script uses a disposable directory under `.build`. It runs the positive tests with a native engine, builds dev and release binaries, then injects each negative fixture into a copy and checks for the expected rejection. The original source remains untouched.

The probes confirm functionality on the machine that runs them. They do not prove memory safety or claim exhaustive ownership checking. Full toolchain prerequisites and the published revision are in [the research report](../docs/research.md).
