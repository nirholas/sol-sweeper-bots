# AGENTS.md

Operating notes for AI coding agents (Claude Code, Codex, Cursor, Copilot and others) working in this repository. Everything here is derived from the files actually in the tree, so trust it over guesses, and update it when the facts change.

## What this repository is

See `README.md` for the project description.

- Source: https://github.com/nirholas/sol-sweeper-bots
- Primary language: JavaScript
- License: MIT License (see the LICENSE file)

## Repository layout

- `story.md`, `defense.md`, `docs/`: the explanatory material (the sweeper-bot story, defensive notes, atomic-transaction primer, disclosure template).
- `tools/keyscan/scan.mjs`: committed-key scanner (offline, redacts every hit, exit 1 on a high-confidence find, `--staged` scans git's index).
- `tools/burned-check/check.mjs`: read-only swept-address check over Solana JSON-RPC (`--rpc`, `--limit`, `--json`).
- `hooks/pre-commit`: git hook that runs `keyscan --staged`.
- `plugins/sol-keyscan/` and `.claude-plugin/marketplace.json`: the Claude Code plugin.
- `tests/`: `node --test` suites (`npm test`).

## Setup

No dependencies. Node `^22.20.0 || >=24.5.0` (see `engines`).

## Commands

| Task | Command |
| --- | --- |
| tests | `npm test` |
| scan a tree | `node tools/keyscan/scan.mjs .` |
| check an address | `node tools/burned-check/check.mjs <address>` |

## Rules specific to this repo

- Keep every tool read-only: no signing, no transaction sending, no key handling. Never print a full secret; redact like `keyscan` does.
- Tests must never contain a real key. Generate fixtures at test time (see `tests/keyscan-staged.test.mjs`).
- Do not add wallet-draining or sweeping code, or instructions for operating a wallet you do not control.

## Conventions

- `.env` files are gitignored; never commit credentials, and read configuration from environment variables.
- Read the surrounding code before adding to it, and match its naming, file organisation and error-handling style.
- Keep `README.md` accurate: if a change alters behaviour, commands or configuration, update the docs in the same commit.
- Do not leave TODO comments, stub functions, placeholder data or commented-out code behind. Finish what you start or leave it out.
- Small, focused commits with a subject line that describes the change, not the act of committing.

## Where to raise things

- Bugs and feature requests: https://github.com/nirholas/sol-sweeper-bots/issues
- Questions and ideas: https://github.com/nirholas/sol-sweeper-bots/discussions
- Security issues: report privately at https://github.com/nirholas/sol-sweeper-bots/security/advisories/new, never in a public issue.
