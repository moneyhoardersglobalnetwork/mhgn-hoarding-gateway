# BOP Hoarding V2 — design and launch controls

## Status

Proposed non-upgradeable replacement. It is unaudited and must not be deployed to Polygon mainnet or used for real-value deposits until all release gates are complete.

## Contract policy

- The BOP token address is immutable at construction.
- Every deposit creates an independent position and timestamp.
- Principal is withdrawable after six minutes.
- Withdrawal before six days forfeits rewards.
- Withdrawal after six days is eligible for simple, non-compounding rewards at 600 basis points (6%) per year, capped at 365 days.
- Reward credits are capped to the unallocated funded reserve at the moment of withdrawal. Allocation is first-come-first-served. No unfunded reward debt is created and no APY is guaranteed.
- Funding is separated by source: voluntary community donations, company-treasury contributions, and remittances from owner-approved gaming contracts. The contract records the source category in each funding event.
- The company treasury address is immutable and supplied at deployment. Company funding can only be contributed by that address. Game contracts must be explicitly authorized by the owner before remitting fees.
- No game-fee percentage is hard-coded. Each game must implement a separately approved fee policy; only the amount actually transferred into this reserve is counted as funded rewards.
- Reward credits are claimed separately.
- The owner can pause new deposits only. Withdrawals and claims remain available while paused.
- No admin function can withdraw principal or reward liabilities.
- Fee-on-transfer/rebasing token behavior is rejected by exact-received checks.
- There is no proxy or upgrade mechanism.

## Accounting invariant

Three liabilities are tracked separately: principal owed, funded/unallocated reward reserve, and funded reward credits allocated to users but not yet claimed. Funding events identify the reported source category and sending address. A source category is an on-chain attribution label, not independent proof of the off-chain origin of funds.

At every relevant state transition, token balance must be at least the sum of these three liabilities. Unsolicited token transfers are not counted as reward funding.

## Design limitations

- 6% simple APR is a maximum calculation, not a promise. Users receive only what can be allocated from the funded reward reserve. Because allocation is first-come-first-served, later withdrawals may receive a smaller credit or zero.
- The company treasury must not treat staked principal as reward funding. Only a separate transfer of company-owned BOP is counted as a company contribution.
- Funding source labels do not certify the provenance of donated tokens. Off-chain treasury controls, accounting, and game fee reconciliation are still required.
- Rewards stop accruing after 365 days.
- This version assumes a standard, non-rebasing ERC-20.
- Frontends should index events and paginate positions rather than request unbounded arrays.
- The owner should be a hardware-backed multisig, not a personal hot wallet.
- No positions or balances are migrated from the old contract. Any future migration needs separate review and explicit user consent.

## Required release gates

1. Compile with the exact dependency lockfile and verify deployed bytecode.
2. Run unit tests, coverage, static analysis (Slither), and fuzz/invariant tests.
3. Complete constructor and deployment-script integration for the immutable company treasury address; add adversarial tests for malicious ERC-20 callbacks, token behavior, rounding, timestamps, reserve depletion, and all role transitions.
4. Have an independent firm manually audit this exact commit and deployment configuration.
5. Fix all critical/high findings and obtain auditor re-review.
6. Deploy to Polygon Amoy; run a public test period and monitor events.
7. Obtain written legal analysis for the actual operating entity, token distribution, reward funding, user jurisdictions, marketing, custody, and app features.
8. Deploy mainnet only after separate release approval; publish source verification, audit report, risk disclosures, and incident response contacts.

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
