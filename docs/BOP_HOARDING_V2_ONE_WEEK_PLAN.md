# BOP Hoarding V2 — one-week testnet readiness plan

This plan targets a usable Polygon Amoy testnet interface within seven days. It does not promise a mainnet launch in seven days. A production release remains blocked on independent audit, legal review, and explicit release approval.

## Day 1 — Freeze economics and pass CI
- Confirm the seven-day reward period, per-second pro-rata reward-per-token allocation, six-day maturity, and six-minute principal exit.
- Resolve Solidity compile, unit-test, frontend lint/typecheck, and production build failures.
- Review reward math, integer rounding, period rollover, no-staker periods, and early-withdrawal forfeiture.
- Keep the PR in draft until CI is green.

## Day 2 — Test coverage and interface polish
- Add invariant/fuzz tests for solvency, reward accounting, period boundaries, and multiple deposit/withdraw sequences.
- Test at least three wallets with different deposit amounts and deposit times.
- Validate approval, deposit, paginated positions, early withdrawal, mature withdrawal, and per-position claims.
- Confirm the dashboard clearly labels estimates and does not display a fixed APY.

## Day 3 — Amoy deployment preparation
- Confirm the BOP token contract address from the Polygon Amoy explorer and confirm token decimals and transfer behavior.
- Choose the company treasury address; use a hardware-backed multisig if available.
- Supply RPC and deployer credentials through environment variables, never source code.
- Deploy V2 to Amoy only after CI and internal review pass; record deployment transaction, address, compiler settings, and source verification.

## Day 4 — Connect the frontend
- Set `NEXT_PUBLIC_BOP_HOARDING_V2_ADDRESS` to the verified Amoy deployment in local and Vercel environments.
- Set a project-owned WalletConnect project ID and RPC API key in the deployment environment.
- Verify the app is configured for Polygon Amoy (chain ID 80002).
- Exercise the full UI on desktop and mobile with test wallets.

## Day 5 — Reward funding and gaming integration
- Fund a small test reward pool from each permitted source: community, company treasury, and an approved game contract.
- Start a seven-day period and reconcile source totals, scheduled liability, accrued liability, position credits, and claims.
- Confirm unapproved game contracts cannot fund under the gaming source label.
- Do not select a permanent game fee split until the economics and operating budget are approved.

## Day 6 — Independent review preparation
- Prepare an audit packet with the exact commit, compiler/optimizer settings, ABI, deployed bytecode, BOP token address, treasury controls, and test results.
- Request independent manual review of access control, reentrancy, accounting invariants, reward accumulator math, rounding, token assumptions, and pause behavior.
- Have digital-asset counsel review the actual reward program, marketing language, game mechanics, and user jurisdictions.

## Day 7 — Testnet go/no-go
- Publish a testnet-only interface with clear testnet labeling and risk disclosures.
- Confirm no mainnet address is configured and no real-value deposits are accepted.
- Record unresolved issues and assign owners.
- Mainnet remains a no-go until the independent audit is complete, critical/high findings are fixed and re-reviewed, legal review is complete, and a separate release decision is approved.

## Inputs needed from the project owner
- Verified Polygon Amoy BOP token address.
- Company treasury address to make immutable in the new deployment.
- Project-owned WalletConnect project ID and RPC provider key.
- A funded Amoy deployer wallet and test wallets.
- Approval of the final UI copy and the testnet-only rollout.
