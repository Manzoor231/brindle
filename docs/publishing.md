# Publishing Brindle 0.1.0

This build stages files locally. The owner chooses the destination, publication date, copyright terms and release identity.

## Before the first public release

- Decide what rights to grant for the original Brindle and Brook code. No project license has been assigned. A public download alone does not grant an open-source license. Keep [the Blood notices](../third_party/blood) and [the ws license](../third_party/ws/LICENSE) with redistributed components. Review the upstream model terms and the included raw evaluation outputs.
- Check the project and framework names and the intended repository, domain and package names. They are working names. No ownership, registry availability or affiliation with Blood is implied.
- Review [security boundaries](security.md). Use only synthetic records in examples. Include no application credentials, production URLs, user data or personal paths. Keep the experimental label visible.
- Review the [release copy](release.md) and [measurements](benchmarks.md) together. The checker numbers describe a generated corpus on one host. The last grammar run was a follow-up on known tasks. Never present compilation as evidence that business logic is correct.
- Choose a signing identity if distributing binaries. Checksums detect corruption. Sign or attest the release and distribute its verified identity over a trusted channel before asking others to rely on it.

## Rehearse locally

Use a clean Linux x86-64 Git checkout, the [source build prerequisites](../README.md#build-from-source), Python 3.12+ and Pandoc 3.1+. Build and test the tracked revision, then package it.

```sh
npm ci
npm run verify
node probes/verify.mjs
npm run release
npm run site
cd .build/dist
sha256sum -c brindle-SHA256SUMS.txt
sha256sum -c brindle-0.1.0-site.zip.sha256
python3 -m http.server 8050 --bind 127.0.0.1 --directory brindle-site
```

When Python Playwright and Chromium are available, run `python3 tools/test-site.py .build/dist/brindle-site` from the repository root. This optional browser pass tests the live locally served pages at six screen sizes and compares all three downloaded artifacts byte by byte.

Inspect the release site, the two archives, the standalone service, checksums and the linked documentation. The site builder renders the Markdown in the source tarball, verifies links and fragments, and includes only the selected files in the static ZIP. Build from the reviewed commit again after any code, licensing or release copy change. The static ZIP has an index at its root. It does not host a running API or collect submissions.

## Distribution

Release artifacts include the source archive, a Linux x86-64 archive with the prepared compiler and JS runtime bundles, the standalone Notes ES module and the SHA-256 manifest. The model weights, npm packages, compilers used to build Brindle and local SQLite data are excluded. The site ZIP bundles these downloads separately from its own checksum.

For static hosting, use the ZIP contents on an HTTPS origin with directory listing disabled. Serve archive and ES module downloads as attachments. Keep the API on a separate, reviewed service origin if deploying one. Smoke-test downloaded bytes, links, terminal commands and HTTP responses from a clean environment. A private Cloud preview is unsuitable as a public release URL.
