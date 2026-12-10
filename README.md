# sol-sweeper-bots

sol-sweeper-bots is a defensive field guide to Solana sweeper bots that explains why a leaked private key is permanently unsafe and ships two read-only, dependency-free Node tools: `keyscan`, which finds committed Solana private keys in a source tree, and `burned-check`, which reads public ledger state to tell whether an address shows the swept-wallet pattern.

```bash
git clone https://github.com/nirholas/sol-sweeper-bots && cd sol-sweeper-bots
node tools/keyscan/scan.mjs .
```

The tools are not published to npm; run them from a clone. This repository is explanatory and defensive. It contains no wallet-draining code and no instructions for operating a wallet you do not control. The one rule throughout: the only question that decides whether an address is yours to use is whether you hold its authority. A key you found in a package does not pass that test, no matter what it is labeled.

## Read

- **[story.md](story.md)** - the long-form piece: leaked test keys, how sweepers
  watch and win the fee race, the MEV parallel, the economics of stealing
  pennies, and the wallet that can never hold money.
- **[defense.md](defense.md)** - what actually protects a key, what to do if one
  is exposed, and how to confirm an address is already burned from the public
  record.
- **[docs/atomic-transactions.md](docs/atomic-transactions.md)** - the bundling
  and priority-fee primitive explained in its legitimate form (arbitrage,
  liquidations, slippage guards), and the line where the same tool turns
  predatory.
- **[docs/disclosure-report.md](docs/disclosure-report.md)** - a ready-to-send
  responsible-disclosure template for reporting an exposed key in a published
  package.

## Tools (read-only, no keys, no network writes)

- **[tools/keyscan](tools/keyscan)** - scans a source tree for committed Solana
  private keys and redacts every hit. Exit code 1 on a high-confidence find, so
  it gates a commit or CI job. This is the tool that catches a leak before it
  ships.
- **[tools/burned-check](tools/burned-check)** - reads public ledger state to
  tell you whether an address shows the swept-wallet fingerprint. Proves an
  address is a dead drop without ever touching its key.
- **[hooks/pre-commit](hooks/pre-commit)** - a git hook that runs keyscan
  against staged files and blocks a commit that would introduce a key.

## Quick start

```bash
# scan the current tree for committed keys
node tools/keyscan/scan.mjs .

# scan only what is staged in git (reads the index, not the working tree)
node tools/keyscan/scan.mjs --staged

# scan a dependency before you trust it
npm pack some-sdk && tar -xf some-sdk-*.tgz && node tools/keyscan/scan.mjs package

# check whether an address is already swept (read-only, mainnet)
node tools/burned-check/check.mjs <address>

# install the pre-commit guard in your own repo
ln -sf ../../hooks/pre-commit .git/hooks/pre-commit && chmod +x .git/hooks/pre-commit
```

The tools have no dependencies and use only Node built-ins (including global `fetch`). `package.json` pins `engines.node` to `^22.20.0 || >=24.5.0` so TLS can negotiate post-quantum key exchange; `npm test` runs the test suite.

## The one-sentence version

On a public blockchain, a private key is not a secret you can leak and then
rotate. The moment it becomes public, automated bots claim every lamport that
ever touches its address, in the same block, forever. The key still works. It
just can never hold value again. The right response is to scan for these keys
before they ship, disclose the ones you find, and never treat a wallet you do
not control as yours.

## FAQ

### What is a Solana sweeper bot?

A program that watches addresses whose private keys are public and moves any lamports that arrive out to the bot's own address, racing to do it in the same block. [story.md](story.md) walks through how they watch, how they win the fee race and why the economics work.

### I committed a Solana private key. What should I do?

Treat the key as compromised for good. Move anything it protected to a freshly generated key on a trusted machine, never fund the exposed address again, and rotate any program, multisig or authority it controlled. Deleting the commit does not make the key safe. See [defense.md](defense.md).

### How do I scan a repository for Solana private keys?

Run `node tools/keyscan/scan.mjs <path>`. It flags JSON byte arrays of length 64 (a full keypair, the `solana-keygen` and Phantom export format) and base58 strings that decode to 64 bytes as high confidence, and 32-length arrays and 32-byte base58 values at lower confidence, since a public key is also 32 bytes. It prints every hit redacted to its first and last four characters, makes no network calls, and exits 1 only on a high-confidence hit.

### How do I stop a key from being committed?

Install the pre-commit hook: `ln -sf ../../hooks/pre-commit .git/hooks/pre-commit`. It runs `keyscan --staged`, which reads each staged file's blob from git's index, so a key that was staged and then edited away on disk is still blocked. `SKIP_KEYSCAN=1 git commit` bypasses it once.

### How can I tell whether an address is already swept?

Run `node tools/burned-check/check.mjs <address>`. It calls `getBalance`, `getSignaturesForAddress` and `getTransaction` on a Solana JSON-RPC endpoint (`https://api.mainnet-beta.solana.com` unless you pass `--rpc`), inspects up to the 15 most recent transactions, and reports a verdict (`LIKELY SWEPT`, `EMPTY, ACTIVE HISTORY`, `HOLDS A BALANCE` or `NO ACTIVITY`). It is a heuristic over recent history, not proof, and it never needs a key.

### Do these tools send my keys or code anywhere?

No. keyscan is fully offline. burned-check sends only the public address you give it, and public transaction signatures, to the RPC endpoint.

### Can I use a key I find in a package?

No. Report it instead: [docs/disclosure-report.md](docs/disclosure-report.md) is a template that references the location without pasting the secret.

### Is there a Claude Code plugin?

Yes. `plugins/sol-keyscan` packages both tools as a Claude Code skill, and `.claude-plugin/marketplace.json` lists it.

<!-- three.ws:growth -->
## Support the project

If sol-sweeper-bots saves you time, **[star it on GitHub](https://github.com/nirholas/sol-sweeper-bots)**. Stars are how other developers and AI agents find the repositories worth trusting, and they cost you one click.

Know someone who would use it? [Post on X](https://twitter.com/intent/tweet?text=sol-sweeper-bots%3A%20Defensive%20explainer%20and%20read-only%20tools%20on%20why%20leaked%20Solana%20private%20keys%20are%20permanently%20unsafe&url=https%3A%2F%2Fgithub.com%2Fnirholas%2Fsol-sweeper-bots) · [Share on Bluesky](https://bsky.app/intent/compose?text=sol-sweeper-bots%3A%20Defensive%20explainer%20and%20read-only%20tools%20on%20why%20leaked%20Solana%20private%20keys%20are%20permanently%20unsafe%20https%3A%2F%2Fgithub.com%2Fnirholas%2Fsol-sweeper-bots) · [Share on LinkedIn](https://www.linkedin.com/sharing/share-offsite/?url=https%3A%2F%2Fgithub.com%2Fnirholas%2Fsol-sweeper-bots) · [Submit to Hacker News](https://news.ycombinator.com/submitlink?u=https%3A%2F%2Fgithub.com%2Fnirholas%2Fsol-sweeper-bots&t=sol-sweeper-bots%3A%20Defensive%20explainer%20and%20read-only%20tools%20on%20why%20leaked%20Solana%20private%20keys%20are%20permanently%20unsafe) · [Share on Reddit](https://www.reddit.com/submit?url=https%3A%2F%2Fgithub.com%2Fnirholas%2Fsol-sweeper-bots&title=sol-sweeper-bots%3A%20Defensive%20explainer%20and%20read-only%20tools%20on%20why%20leaked%20Solana%20private%20keys%20are%20permanently%20unsafe)

## Built for AI agents too

Coding agents and LLM tooling can read this repo directly: [AGENTS.md](./AGENTS.md), [llms.txt](./llms.txt), [llms-full.txt](./llms-full.txt). Point an agent at `https://github.com/nirholas/sol-sweeper-bots` and it has the context it needs.

## More from the same author

- [All repositories by nirholas](https://github.com/nirholas/nirholas#readme): the full catalog, grouped by topic
- [three.ws](https://three.ws): the platform for 3D AI agents with Solana wallets, a skill marketplace and x402 payments
- Questions or ideas: [open an issue](https://github.com/nirholas/sol-sweeper-bots/issues) or [start a discussion](https://github.com/nirholas/sol-sweeper-bots/discussions)

## Contributors

[![Contributors](https://contrib.rocks/image?repo=nirholas/sol-sweeper-bots)](https://github.com/nirholas/sol-sweeper-bots/graphs/contributors)

<!-- /three.ws:growth -->
