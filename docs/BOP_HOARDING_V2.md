# BOP Hoarding V2 — design and launch controls

## Status

Proposed non-upgradeable replacement. It is unaudited and must not be deployed to Polygon mainnet or used for real-value deposits until all release gates are complete.

## Contract policy

- The BOP token address and designated company treasury are immutable at construction.
- Every deposit creates an independent position and timestamp.
- Principal is withdrawable after six minutes.
- A position must remain staked for six days to retain reward eligibility. Withdrawing earlier returns principal but forfeits that position's accrued rewards to the unallocated reserve.
- Reward funding is accepted from three paths: voluntary community donations, the immutable company treasury, and owner-approved gaming contracts. The source category and sender are emitted in funding events, and cumulative source totals are exposed.
- Funding is held in an unallocated reserve until the owner starts a seven-day reward period.
- During a reward period, BOP emissions accrue through a reward-per-token accumulator. At each point in time, the period's emission is shared pro-rata among the BOP principal then staked. A position's total allocation therefore reflects both its principal amount and how long it participated while the period was active.
- Deposits made while a period is active participate from their deposit time onward. A position withdrawn before six days forfeits its accrued reward; that amount returns to the unallocated reserve.
- The owner can start the next period only after the current seven-day period finishes. Any remaining scheduled budget plus the unallocated reserve is rolled into the next seven-day period; previously accrued user reward liabilities remain separate and are not rescheduled. Active periods cannot be reset early, preventing an owner from changing the reward rate mid-period.
- There is no fixed APR, APY, guaranteed payout, or promise that a reward period will be funded. Actual rewards depend on BOP contributed, the schedule, and competing stake.
- Reward claims are made per position after its six-day maturity.
- The owner can pause new deposits only. Withdrawals and claims remain available while paused.
- No admin function can withdraw principal or reward liabilities.
- Fee-on-transfer/rebasing token behavior is rejected by exact-received checks.
- There is no proxy or upgrade mechanism.

## Accounting invariant

The contract separately accounts for:
1. Principal owed to stakers.
2. Unallocated reward reserve.
3. Scheduled reward budget not yet emitted.
4. Emitted rewards not yet checkpointed to individual positions.
5. Position reward credits earned but not yet claimed.

At relevant state transitions, token balance must be at least the sum of these liabilities. Unsolicited token transfers are not counted as reward funding. Rounding dust remains accounted for and may be rolled into a later reward period.

Funding source labels are on-chain attribution categories. They identify the funding method and transaction sender but do not independently prove off-chain origin. Treasury controls and game-fee reconciliation remain necessary.

## Frontend integration

- The V2 dashboard lives at `/bop-hoarding`.
- Configure `NEXT_PUBLIC_BOP_HOARDING_V2_ADDRESS` only after the verified Amoy deployment.
- The dashboard supports wallet connection, allowance/approval, deposits, paginated position history, principal withdrawals, per-position reward previews and claims, source funding totals, community/treasury funding, and owner controls for periods, pause state, and gaming contract authorization.
- The external contract ABI is registered in `packages/nextjs/contracts/externalContracts.ts`; it is configured independently of the legacy generated deployments.
- Do not point the UI at a mainnet contract until the independent audit, legal review, and release sign-off are complete.

## Required release gates

1. Compile with the exact dependency lockfile and verify the V2 ABI against the compiled artifact.
2. Run unit tests, coverage, static analysis (Slither), and fuzz/invariant tests. Confirm proportional accrual, period rollover, empty-stake periods, early forfeiture, rounding, pause behavior, and solvency.
3. Run Next.js lint, TypeScript checks, and production build; verify the wallet UX on desktop and mobile.
4. Deploy only to Polygon Amoy with explicit BOP token and treasury addresses. Verify source and bytecode; set the frontend address only after confirming the deployment.
5. Run a public test period with multiple wallets and varied deposit/withdrawal times; reconcile emitted, accrued, forfeited, and paid rewards.
6. Have an independent firm manually audit the exact release commit and deployment configuration.
7. Fix all critical/high findings and obtain auditor re-review.
8. Obtain written legal analysis for the actual operating entity, token distribution, reward funding, user jurisdictions, marketing, custody, and app features.
9. Deploy mainnet only after separate release approval; publish source verification, audit report, risk disclosures, and incident response contacts.

## Security review scope

Provide the auditor with the contract, compiler settings, BOP token source and deployed address, frontend transaction flow, reward funding source and treasury controls, deployment scripts, multisig configuration, monitoring plan, economic specification, and invariants.

## Legal review scope

Obtain US digital-asset counsel to analyze:
- Securities / investment-contract risk for BOP distribution and the reward program.
- FinCEN / Bank Secrecy Act and money-services-business implications if the operator accepts, transmits, exchanges, or controls user assets.
- Florida Chapter 560 money-transmission implications, including definitions, exemptions, and federal/state licensing.
- OFAC sanctions screening and geofencing obligations.
- Consumer protection, advertising, unfair/deceptive-practices, privacy, data security, and tax reporting.
- If games, prizes, paid entries, random outcomes, or sponsor promotions are added: federal/state sweepstakes, contest, gambling, and gaming laws.
- Terms of service, privacy policy, risk disclosures, custody disclosures, dispute resolution, and incident/refund policy.

This is an engineering checklist, not a legal opinion.
