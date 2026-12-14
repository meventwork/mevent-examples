# Mevent Examples

Executable integration examples for Mevent development. Each dependency in the [CI workflow](.github/workflows/integration.yml) is pinned to a specific commit.

## Examples

| Example | What it demonstrates |
| --- | --- |
| Local API / SDK / CLI / MCP | Starts an HTTP service, reconciles a fixture, exercises CLI and stdio JSON-RPC |
| RPC discrepancy audit | Compares logs from two EVM RPC endpoints over the same bounded block range using the Indexer, SDK and API |

## Reproduce

Requires Node.js 22+. Clone this repository, then clone the four client/service repositories and Indexer into `deps/api`, `deps/sdk`, `deps/cli`, `deps/mcp`, and `deps/indexer`. Check out the exact refs in the workflow. Run:

```sh
node --test test/*.test.mjs
```

Tests use mocked RPC responses and a loopback HTTP server, so no API credentials are required. See [Actions](https://github.com/meventwork/mevent-examples/actions) for actual test results.

## RPC audit

With the local API running, import `auditRange` from `src/rpc-audit.mjs` and supply two distinct, trusted-by-the-operator RPC URLs, an expected chain ID, and an inclusive range of at most 1,000 blocks. The optional address filter applies to both endpoints. All values must be supplied by the operator; no chain endpoint is hardcoded.

The audit flags omissions, duplicates, conflicting payloads and unexpected events. Both RPCs could be wrong in the same way; equality is **not** authentication, completeness or finality. The Rust engine and receipt verifier are not wired into this example. Keep credentials outside Git and use this locally.
