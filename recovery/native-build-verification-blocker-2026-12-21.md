# Native build and test verification — execution blocker — 2026-12-21

## Current source checkpoint

- Repository: `sahaysetu/sahaysetu-platform`
- Branch: `repair/conditional-batch-integrity`
- Checkpoint: `f9fd8c37deaa33d58394e58e34e94f4922299612`
- PR #1: open, draft, unmerged.
- No GitHub Actions workflow run exists for this commit.

## Runtime available

The isolated execution container has:
- Node.js `v22.16.0`
- npm `10.9.2`

Earlier Cloudflare build logs for this project reported Node.js `24.22.1` and Bun `1.4.4`. The reconstructed package does not yet pin a Node version or Bun version.

## Why the native suite was not run

The active execution container does not contain a checkout of `sahaysetu/sahaysetu-platform`:
- `/mnt/data` contains the Library mount only; the available file is the historical D1 backup, not the repository.
- No repository `.git` directory or source tree is mounted.
- An outbound `git ls-remote https://github.com/sahaysetu/sahaysetu-platform.git` attempt failed because the execution environment could not resolve `github.com`.

The GitHub connector can read and update repository files, but it does not provide a local shell checkout. Therefore the repository's `npm run verify` command could not be run honestly in the native Node test runner.

**Not run:** `npm run check`, `npm test`, `npm run verify`. No test-pass claim is made.

## Reconstructed package scripts

The current `package.json` declares no external dependencies and defines:
- `check:worker`: Node syntax check for both Worker modules.
- `check:frontend`: Node syntax check for every `public/*.js` file using a POSIX shell loop.
- `check`: both syntax-check groups.
- `test`: `node --test tests/*.test.mjs`.
- `verify`: `npm run check && npm test`.

No package lockfile exists. Since there are no dependencies, package installation is not currently required for the defined checks, but the exact original package manager/toolchain is still not recovered.

## Evidence available (not a substitute for native execution)

- The source and test files were re-fetched from the current GitHub branch after the latest commit.
- Source-level checks confirmed the fee retirement guard, shared V2 fee publication path, distinct cash-order aggregation, and the presence of the new fee/application/session/cash test cases.
- The modified cash reconciliation, daily and collector SQL statements were executed read-only against Preview D1. All three statements were accepted; zero rows were written. The database currently has no paid diagnostic receipt rows, so this does not exercise populated financial cases.
- Earlier 51/51 callback evidence came from an in-memory assertion harness, not the native Node test runner.
- Current regression file contains 54 test definitions, not 54 executed passes.

## Required next step

Provide a ZIP or Git bundle of the exact current branch `repair/conditional-batch-integrity`, or mount a working repository checkout in the execution environment. Then run, in order:

```sh
node --version
npm --version
npm run check
npm test
npm run verify
```

Record the exact Node/npm versions, complete stdout/stderr, exit codes, and test counts. If a failure occurs, preserve it as a regression and repair before any Preview deployment.

Do not create a GitHub Actions workflow to get around this blocker; the no-Actions-minutes constraint remains in force. No Worker deployment, D1 migration/write, Production change or PR merge was performed.
