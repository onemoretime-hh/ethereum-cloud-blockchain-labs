# Lab 5 | Number Pool

This port uses the course repository's `assignment-02-casino-dapp/contracts/Casino.sol` unchanged. The HTTP server compiles it for Shanghai, creates 100 disposable accounts and deploys it to a private in-memory Ganache chain. The first account is shared by the browser session and the other 99 are test players. No real funds, wallet, public RPC or private keys are needed. A restart discards the ledger. This single-user lab trusts the host and its block data; the draw is unsuitable for real stakes.

## Local run

Use Node 22 or 24 with pnpm 11. In Assignment5 run `pnpm install --frozen-lockfile --ignore-scripts`, `pnpm test`, then `pnpm start`. Open http://127.0.0.1:8080. Choose a number, place one bet, fill the remaining slots, draw, and claim if eligible. `node demo.js` runs an independent full round and prints JSON. The default profile is aws; in PowerShell set `$env:PROFILE='azure'` for the second profile. `local-tests.txt` records local runs only.

## Two cloud sessions

Use an authenticated Bash session with Node 20+ and npm on each platform. Upload the source ZIP (without node_modules), unpack it, and change to Assignment5. Alternatively clone this repository and enter Assignment5. No new infrastructure is provisioned. A shell session is a temporary deployment, not a permanent public site.

1. AWS CloudShell: `bash cloud.sh aws` verifies the active STS identity and runs on chain 51001. The automatic round prints a JSON receipt even without web preview. In another terminal on the same host use the HTTP commands below.
2. Azure Cloud Shell: `bash cloud.sh azure` checks the active subscription and uses chain 51002. Choose Web preview > Open and browse on port 8080. Use only inside a private preview environment.

Each script first runs a full HTTP demo and saves `aws-round.json` or `azure-round.json`, then starts a fresh interactive deployment with a different contract address. Download the JSON and capture the cloud shell output before closing. Stop with Ctrl+C. If the session lacks a recent Node runtime, use Node 22 via nvm before running the script.

```bash
base=http://127.0.0.1:8080
curl -fsS "$base/state"
curl -fsS -X POST -H 'X-Lab: 5' "$base/bet?number=7"
curl -fsS -X POST -H 'X-Lab: 5' "$base/fill"
curl -fsS -X POST -H 'X-Lab: 5' "$base/settle"
# Only if the credit is positive:
curl -fsS -X POST -H 'X-Lab: 5' "$base/claim"
```

The balanced demo stakes 0.01 test ETH per account, assigning ten bets per number. Every draw therefore pays ten equal shares of 0.1. In the interactive version an arbitrary first choice can change those counts. Remainders carry forward. Claims are separate transfers. The hosting accounts and chain IDs do not establish a cross-cloud consensus network.
