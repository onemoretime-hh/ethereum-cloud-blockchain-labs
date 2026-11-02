# Assignment 4

Introduction to Ethereum and Cloud Blockchain Solutions Engineering.

## Setup

Node.js and npm (or pnpm) are required. Install the pinned dependencies:

```sh
npm install
npx truffle compile --all
npm run test:scanner
npm test
```

`pnpm install --frozen-lockfile` can be used with the included lockfile. The compiler configuration loads the locally installed `solc` 0.5.1 package, with optimization enabled at 200 runs. Truffle/Ganache are retained because the assignment explicitly asks for them. On Node 24 the optional native uWS binary is unavailable; Ganache uses its JavaScript fallback.

## Local deployment

```sh
npx truffle develop
```

At the `truffle(develop)>` prompt run `migrate`. Alternatively, keep `truffle develop --log` running in one terminal and run `npx truffle migrate --network development` in another. The configured development network is `127.0.0.1:9545`.

Run automated tests separately with `npm test` or `npx truffle test --network test`. This is the verified test command for this environment; it uses the isolated Ganache test provider rather than the development-network connection.

`contracts/FlawedVoting.sol` is an intentionally vulnerable local fixture from the assignment. The migrations deploy only Migrations and XYZCoin. The voting tests demonstrate the original underflow and verify `FixedVoting` prevents it.

## First contract-creation transaction

1. Register at https://app.infura.io/register and verify your email.
2. Open the default API key and copy its Ethereum Mainnet HTTPS endpoint.
3. Copy `.env.example` to `.env`, replace `YOUR_API_KEY`, and keep `.env` private.
4. Run:

```sh
npm run scan -- --to 46500 --concurrency 8
```

The default provider is `INFURA_URL`. A public provider can be explicitly selected for independent verification:

```sh
npm run scan -- --rpc https://eth.drpc.org --to 46500 --concurrency 24 --output evidence/first-contract-public.json
```

The scanner starts at genesis, requests full transactions, checks `tx.to === null`, and processes windows in ascending order. It stops at the first match. RPC failures are retried and never treated as empty blocks. Each completed window saves a checkpoint; pass `--resume` with the same `--from` value to continue. `--from` is available for bounded checks, whose results are explicitly labeled as not proving global earliest.

The student supplied their own Infura key. The recorded Infura run searches blocks 46,147 through 46,402 and returns the same creation transaction as the independent public-RPC scan from genesis through 46,402. After rate limiting on a full Infura scan, the narrower run independently checks the early transaction range; global earliest evidence is provided by the separate full public scan. Exact ranges are recorded in the two JSON files, without credentials. No mainnet transaction is sent and no wallet or private key is needed.

To reproduce the recorded Infura range check after completing the independent genesis scan:

```sh
npm run scan -- --from 46147 --to 46500 --concurrency 2 --output evidence/first-contract-infura.json
```

The first matching block is **46,402**, transaction `0x6c929e1c3d860ee225d7f3a7addf9e3f740603d243260536dfa2f3cf02b51de4`. This is a pre-Byzantium receipt: it has a post-state root, not an EIP-658 execution status. The program preserves that distinction instead of treating an absent or synthesized zero status as a failed creation.

## Files

- `contracts/ERC20.sol`: interface declarations, including optional metadata.
- `contracts/XYZCoin.sol`: fixed-supply ERC20, 1,000 indivisible XYZ tokens.
- `contracts/SafeMath.sol`: checked arithmetic for Solidity 0.5.1.
- `contracts/FixedVoting.sol`: corrected voting contract.
- `migrations/`: ordered deployment scripts.
- `test/`: Mocha/Truffle ERC20 and voting regression tests.
- `test-node/`: scanner correctness tests.
- `scripts/`: Web3.js scanner and reusable search logic.
- `evidence/`: actual execution output and sourced budget inputs.

All test transactions run on local Ganache. Actual results: **17 contract tests pass** and **11 scanner/receipt tests pass**. The report covers every numbered subquestion. Student review/signature and LMS upload remain personal submission steps.
