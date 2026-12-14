"use client";

import { useMemo, useState } from "react";
import { formatUnits, parseUnits } from "ethers";
import { zeroAddress } from "viem";
import { useAccount } from "wagmi";
import { useDeployedContractInfo, useScaffoldReadContract, useScaffoldWriteContract } from "~~/hooks/scaffold-eth";

const PAGE_SIZE = 25;
const SIX_MINUTES = 6 * 60;
const SIX_DAYS = 6 * 24 * 60 * 60;

type PositionView = {
  principal: bigint;
  depositedAt: bigint;
  withdrawn: boolean;
  rewardPerTokenPaid: bigint;
  accruedRewards: bigint;
};

const formatBop = (value?: bigint) => {
  if (value === undefined) return "—";
  return Number(formatUnits(value, 18)).toLocaleString(undefined, { maximumFractionDigits: 4 });
};

const parseBop = (value: string) => {
  try {
    const parsed = parseUnits(value.trim(), 18);
    return parsed > 0n ? parsed : null;
  } catch {
    return null;
  }
};

const formatDate = (timestamp?: bigint) =>
  timestamp ? new Date(Number(timestamp) * 1000).toLocaleString() : "Not scheduled";

const BopHoardingPage = () => {
  const { address } = useAccount();
  const { data: hoardingContract } = useDeployedContractInfo("BopHoardingV2");
  const { data: bopTokenContract } = useDeployedContractInfo("BopToken");
  const configuredAddress = hoardingContract?.address;
  const configured = Boolean(configuredAddress && configuredAddress.toLowerCase() !== zeroAddress);
  const [depositInput, setDepositInput] = useState("");
  const [donationInput, setDonationInput] = useState("");
  const [gameAddressInput, setGameAddressInput] = useState("");
  const [offset, setOffset] = useState(0);
  const [message, setMessage] = useState("");

  const depositAmount = useMemo(() => parseBop(depositInput), [depositInput]);
  const donationAmount = useMemo(() => parseBop(donationInput), [donationInput]);

  const gameAddressValid = /^0x[a-fA-F0-9]{40}$/.test(gameAddressInput);

  const { data: gameAuthorized } = useScaffoldReadContract({
    contractName: "BopHoardingV2",
    functionName: "approvedGamingApps",
    args: [gameAddressValid ? (gameAddressInput as `0x${string}`) : zeroAddress],
    query: { enabled: Boolean(configured && gameAddressValid) },
  });

  const { data: bopBalance } = useScaffoldReadContract({
    contractName: "BopToken",
    functionName: "balanceOf",
    args: [address ?? zeroAddress],
    query: { enabled: Boolean(address) },
  });
  const { data: allowance } = useScaffoldReadContract({
    contractName: "BopToken",
    functionName: "allowance",
    args: [address ?? zeroAddress, configuredAddress ?? zeroAddress],
    query: { enabled: Boolean(address && configured) },
  });
  const { data: positionCount } = useScaffoldReadContract({
    contractName: "BopHoardingV2",
    functionName: "positionCount",
    args: [address ?? zeroAddress],
    query: { enabled: Boolean(address && configured) },
  });
  const { data: positionsData } = useScaffoldReadContract({
    contractName: "BopHoardingV2",
    functionName: "positionsOf",
    args: [address ?? zeroAddress, BigInt(offset), BigInt(PAGE_SIZE)],
    query: { enabled: Boolean(address && configured) },
  });
  const { data: previewsData } = useScaffoldReadContract({
    contractName: "BopHoardingV2",
    functionName: "previewRewards",
    args: [address ?? zeroAddress, BigInt(offset), BigInt(PAGE_SIZE)],
    query: { enabled: Boolean(address && configured) },
  });

  const { data: totalStaked } = useScaffoldReadContract({
    contractName: "BopHoardingV2",
    functionName: "totalPrincipalLiability",
    query: { enabled: configured },
  });
  const { data: rewardReserve } = useScaffoldReadContract({
    contractName: "BopHoardingV2",
    functionName: "rewardReserve",
    query: { enabled: configured },
  });
  const { data: scheduledRewards } = useScaffoldReadContract({
    contractName: "BopHoardingV2",
    functionName: "scheduledRewardLiability",
    query: { enabled: configured },
  });
  const { data: accruedRewards } = useScaffoldReadContract({
    contractName: "BopHoardingV2",
    functionName: "accruedRewardLiability",
    query: { enabled: configured },
  });
  const { data: totalPositionRewards } = useScaffoldReadContract({
    contractName: "BopHoardingV2",
    functionName: "totalPositionRewardLiability",
    query: { enabled: configured },
  });
  const { data: totalFunded } = useScaffoldReadContract({
    contractName: "BopHoardingV2",
    functionName: "totalRewardsFunded",
    query: { enabled: configured },
  });
  const { data: totalPaid } = useScaffoldReadContract({
    contractName: "BopHoardingV2",
    functionName: "totalRewardsPaid",
    query: { enabled: configured },
  });
  const { data: communityFunded } = useScaffoldReadContract({
    contractName: "BopHoardingV2",
    functionName: "totalFundedBySource",
    args: [0],
    query: { enabled: configured },
  });
  const { data: companyFunded } = useScaffoldReadContract({
    contractName: "BopHoardingV2",
    functionName: "totalFundedBySource",
    args: [1],
    query: { enabled: configured },
  });
  const { data: gamingFunded } = useScaffoldReadContract({
    contractName: "BopHoardingV2",
    functionName: "totalFundedBySource",
    args: [2],
    query: { enabled: configured },
  });
  const { data: periodFinish } = useScaffoldReadContract({
    contractName: "BopHoardingV2",
    functionName: "periodFinish",
    query: { enabled: configured },
  });
  const { data: companyTreasury } = useScaffoldReadContract({
    contractName: "BopHoardingV2",
    functionName: "companyTreasury",
    query: { enabled: configured },
  });
  const { data: owner } = useScaffoldReadContract({
    contractName: "BopHoardingV2",
    functionName: "owner",
    query: { enabled: configured },
  });
  const { data: paused } = useScaffoldReadContract({
    contractName: "BopHoardingV2",
    functionName: "paused",
    query: { enabled: configured },
  });

  const { writeContractAsync: writeToken, isMining: tokenMining } = useScaffoldWriteContract("BopToken");
  const { writeContractAsync: writeHoarding, isMining: hoardingMining } = useScaffoldWriteContract("BopHoardingV2");

  const positions = (positionsData ?? []) as readonly PositionView[];
  const previews = (previewsData ?? []) as readonly bigint[];
  const count = Number(positionCount ?? 0n);
  const isOwner = Boolean(address && owner && address.toLowerCase() === owner.toLowerCase());
  const isCompanyTreasury = Boolean(address && companyTreasury && address.toLowerCase() === companyTreasury.toLowerCase());
  const periodIsActive = Boolean(periodFinish && Date.now() / 1000 < Number(periodFinish));
  const enoughDepositBalance = Boolean(depositAmount && bopBalance !== undefined && bopBalance >= depositAmount);
  const enoughDonationBalance = Boolean(donationAmount && bopBalance !== undefined && bopBalance >= donationAmount);
  const enoughDepositAllowance = Boolean(depositAmount && allowance !== undefined && allowance >= depositAmount);
  const enoughDonationAllowance = Boolean(donationAmount && allowance !== undefined && allowance >= donationAmount);

  const approve = async (amount: bigint) => {
    if (!configuredAddress) return;
    try {
      setMessage("Waiting for BOP approval confirmation…");
      await writeToken({ functionName: "approve", args: [configuredAddress, amount] });
      setMessage("BOP approval submitted. Confirm it on-chain, then continue.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Approval failed.");
    }
  };

  const deposit = async () => {
    if (!depositAmount) return;
    try {
      setMessage("Waiting for deposit confirmation…");
      await writeHoarding({ functionName: "deposit", args: [depositAmount] });
      setDepositInput("");
      setMessage("Deposit transaction submitted.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Deposit failed.");
    }
  };

  const donate = async () => {
    if (!donationAmount) return;
    try {
      setMessage("Waiting for reward contribution confirmation…");
      if (isCompanyTreasury) {
        await writeHoarding({ functionName: "donateCompanyRewards", args: [donationAmount] });
      } else {
        await writeHoarding({ functionName: "donateCommunityRewards", args: [donationAmount] });
      }
      setDonationInput("");
      setMessage("Reward contribution submitted.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Contribution failed.");
    }
  };

  const runAdminAction = async (action: "start" | "pause" | "unpause" | "authorize" | "revoke") => {
    try {
      if (action === "start") await writeHoarding({ functionName: "startRewardPeriod" });
      if (action === "pause") await writeHoarding({ functionName: "pauseDeposits" });
      if (action === "unpause") await writeHoarding({ functionName: "unpauseDeposits" });
      if (action === "authorize" || action === "revoke") {
        if (!/^0x[a-fA-F0-9]{40}$/.test(gameAddressInput)) {
          setMessage("Enter a valid gaming contract address.");
          return;
        }
        await writeHoarding({
          functionName: "setGamingApp",
          args: [gameAddressInput as `0x${string}`, action === "authorize"],
        });
        setGameAddressInput("");
      }
      setMessage("Administrative transaction submitted.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Transaction failed.");
    }
  };

  const withdraw = async (positionId: number) => {
    try {
      await writeHoarding({ functionName: "withdrawPrincipal", args: [BigInt(positionId)] });
      setMessage("Principal withdrawal submitted.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Withdrawal failed.");
    }
  };

  const claim = async (positionId: number) => {
    try {
      await writeHoarding({ functionName: "claimRewards", args: [BigInt(positionId)] });
      setMessage("Reward claim submitted.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Reward claim failed.");
    }
  };

  return (
    <main className="min-h-screen bg-base-200 px-4 py-8 sm:px-8">
      <div className="mx-auto max-w-6xl space-y-6">
        <section className="rounded-3xl bg-neutral p-6 text-neutral-content shadow-xl sm:p-10">
          <div className="flex flex-wrap items-center gap-3"><p className="text-sm font-semibold uppercase tracking-[0.25em] text-primary">Money Hoarders Global Network</p><span className="badge badge-warning">POLYGON AMOY TESTNET · CHAIN 80002</span></div>
          <div className="mt-3 flex flex-col justify-between gap-5 md:flex-row md:items-end">
            <div>
              <h1 className="text-4xl font-black sm:text-5xl">BOP Hoarding</h1>
              <p className="mt-3 max-w-2xl text-base text-neutral-content/80">
                Stake BOP, track each position, and share in funded reward periods proportionally to your
                principal and time staked.
              </p>
            </div>
            <div className="rounded-2xl border border-white/15 bg-white/5 px-5 py-4">
              <p className="text-xs uppercase tracking-wider text-neutral-content/60">Your BOP balance</p>
              <p className="mt-1 text-2xl font-bold">{formatBop(bopBalance)} BOP</p>
            </div>
          </div>
          <div className="mt-7 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-2xl bg-white/10 p-4">
              <p className="text-xs text-neutral-content/70">Total BOP hoarded</p>
              <p className="mt-1 text-2xl font-bold">{formatBop(totalStaked)}</p>
            </div>
            <div className="rounded-2xl bg-white/10 p-4">
              <p className="text-xs text-neutral-content/70">Unscheduled reward reserve</p>
              <p className="mt-1 text-2xl font-bold">{formatBop(rewardReserve)}</p>
            </div>
            <div className="rounded-2xl bg-white/10 p-4">
              <p className="text-xs text-neutral-content/70">Active period budget remaining</p>
              <p className="mt-1 text-2xl font-bold">{formatBop(scheduledRewards)}</p>
            </div>
            <div className="rounded-2xl bg-white/10 p-4">
              <p className="text-xs text-neutral-content/70">Period ends</p>
              <p className="mt-1 text-lg font-bold">{formatDate(periodFinish)}</p>
            </div>
          </div>
          <div className="mt-5 flex flex-wrap gap-x-5 gap-y-2 text-xs text-neutral-content/70">
            <span>BOP token: {bopTokenContract?.address ?? "Not found"}</span>
            <span>V2 staking: {configuredAddress ?? "Not configured"}</span>
            {configuredAddress && (
              <a className="link link-primary" href={`https://amoy.polygonscan.com/address/${configuredAddress}`} target="_blank" rel="noreferrer">
                Verify V2 on Amoy explorer
              </a>
            )}
          </div>
        </section>

        {!configured && (
          <div className="alert alert-warning">
            <span>V2 contract is not configured on Polygon Amoy yet. Set NEXT_PUBLIC_BOP_HOARDING_V2_ADDRESS after a verified testnet deployment.</span>
          </div>
        )}

        {!address && (
          <div className="alert alert-info">
            <span>Connect your wallet on Polygon Amoy to view positions and use the staking controls.</span>
          </div>
        )}

        {configured && address && (
          <>
            <section className="grid gap-6 lg:grid-cols-2">
              <div className="card border border-base-300 bg-base-100 shadow-lg">
                <div className="card-body">
                  <h2 className="card-title text-2xl">Hoard BOP</h2>
                  <p className="text-sm text-base-content/70">Each deposit creates a separate position. Principal can be withdrawn after six minutes; reward eligibility requires six days.</p>
                  <label className="form-control mt-2">
                    <span className="label-text mb-2">Amount to hoard</span>
                    <input className="input input-bordered w-full" inputMode="decimal" placeholder="0.00" value={depositInput} onChange={event => setDepositInput(event.target.value)} />
                  </label>
                  <div className="card-actions mt-3">
                    {depositAmount && !enoughDepositAllowance ? (
                      <button className="btn btn-primary w-full" disabled={tokenMining || hoardingMining || !enoughDepositBalance} onClick={() => approve(depositAmount)}>
                        {tokenMining ? "Approving…" : "Approve BOP"}
                      </button>
                    ) : (
                      <button className="btn btn-primary w-full" disabled={!depositAmount || !enoughDepositBalance || !enoughDepositAllowance || tokenMining || hoardingMining} onClick={deposit}>
                        {hoardingMining ? "Confirm in wallet…" : "Hoard BOP"}
                      </button>
                    )}
                  </div>
                </div>
              </div>

              <div className="card border border-base-300 bg-base-100 shadow-lg">
                <div className="card-body">
                  <h2 className="card-title text-2xl">Fund the reward pool</h2>
                  <p className="text-sm text-base-content/70">
                    Contributions are tracked by source. Funding is not distributed until an authorized owner starts a seven-day reward period.
                  </p>
                  <label className="form-control mt-2">
                    <span className="label-text mb-2">BOP contribution</span>
                    <input className="input input-bordered w-full" inputMode="decimal" placeholder="0.00" value={donationInput} onChange={event => setDonationInput(event.target.value)} />
                  </label>
                  <div className="card-actions mt-3">
                    {donationAmount && !enoughDonationAllowance ? (
                      <button className="btn btn-outline btn-primary w-full" disabled={tokenMining || hoardingMining || !enoughDonationBalance} onClick={() => approve(donationAmount)}>
                        {tokenMining ? "Approving…" : "Approve BOP contribution"}
                      </button>
                    ) : (
                      <button className="btn btn-outline btn-primary w-full" disabled={!donationAmount || !enoughDonationBalance || !enoughDonationAllowance || tokenMining || hoardingMining} onClick={donate}>
                        {isCompanyTreasury ? "Contribute company rewards" : "Donate to reward pool"}
                      </button>
                    )}
                  </div>
                  <p className="text-xs text-base-content/60">Company contributions are available only from the designated treasury wallet.</p>
                </div>
              </div>
            </section>

            <section className="card border border-base-300 bg-base-100 shadow-lg">
              <div className="card-body">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="card-title text-2xl">Your hoarding positions</h2>
                    <p className="text-sm text-base-content/70">{count} position(s) recorded for this wallet.</p>
                  </div>
                  <div className="text-sm text-base-content/60">Showing {positions.length} · offset {offset}</div>
                </div>
                {positions.length === 0 ? (
                  <div className="rounded-2xl bg-base-200 p-8 text-center text-base-content/60">No positions on this page yet. Make your first BOP deposit above.</div>
                ) : (
                  <div className="space-y-3">
                    {positions.map((rawPosition, index) => {
                      const position = rawPosition as PositionView;
                      const positionId = offset + index;
                      const depositedAt = Number(position.depositedAt);
                      const mature = Date.now() / 1000 >= depositedAt + SIX_DAYS;
                      const earlyUnlock = Date.now() / 1000 >= depositedAt + SIX_MINUTES;
                      const preview = previews[index] ?? 0n;
                      const status = position.withdrawn
                        ? "Principal withdrawn"
                        : mature
                          ? "Reward eligible"
                          : earlyUnlock
                            ? "Early withdrawal available"
                            : "Initial lock";
                      return (
                        <div key={positionId} className="grid gap-4 rounded-2xl border border-base-300 p-4 md:grid-cols-[1fr_auto] md:items-center">
                          <div className="grid gap-3 sm:grid-cols-3">
                            <div>
                              <p className="text-xs uppercase text-base-content/50">Position #{positionId}</p>
                              <p className="text-xl font-bold">{formatBop(position.principal)} BOP</p>
                            </div>
                            <div>
                              <p className="text-xs uppercase text-base-content/50">Deposited</p>
                              <p className="text-sm font-medium">{formatDate(position.depositedAt)}</p>
                            </div>
                            <div>
                              <p className="text-xs uppercase text-base-content/50">Reward estimate</p>
                              <p className="text-lg font-semibold">{formatBop(preview)} BOP</p>
                            </div>
                          </div>
                          <div className="flex flex-wrap items-center gap-2">
                            <span className={`badge ${mature ? "badge-success" : "badge-warning"}`}>{status}</span>
                            {!position.withdrawn && (
                              <button className="btn btn-sm btn-outline" disabled={!earlyUnlock || hoardingMining} onClick={() => withdraw(positionId)}>Withdraw principal</button>
                            )}
                            {mature && preview > 0n && (
                              <button className="btn btn-sm btn-primary" disabled={hoardingMining} onClick={() => claim(positionId)}>Claim rewards</button>
                            )}
                          </div>
                          {!mature && !position.withdrawn && (
                            <p className="text-xs text-warning md:col-span-2">Withdrawing before the six-day maturity forfeits this position&apos;s accrued rewards.</p>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
                <div className="flex justify-between">
                  <button className="btn btn-sm btn-ghost" disabled={offset === 0} onClick={() => setOffset(Math.max(0, offset - PAGE_SIZE))}>Newer positions</button>
                  <button className="btn btn-sm btn-ghost" disabled={offset + positions.length >= count || positions.length === 0} onClick={() => setOffset(offset + PAGE_SIZE)}>Older positions</button>
                </div>
              </div>
            </section>

            <section className="grid gap-6 lg:grid-cols-2">
              <div className="card border border-base-300 bg-base-100 shadow-lg">
                <div className="card-body">
                  <h2 className="card-title text-xl">Reward pool transparency</h2>
                  <div className="grid grid-cols-2 gap-4">
                    <div><p className="text-xs text-base-content/50">Total funded</p><p className="text-xl font-bold">{formatBop(totalFunded)} BOP</p></div>
                    <div><p className="text-xs text-base-content/50">Total paid</p><p className="text-xl font-bold">{formatBop(totalPaid)} BOP</p></div>
                    <div><p className="text-xs text-base-content/50">Accrued, not checkpointed</p><p className="text-lg font-semibold">{formatBop(accruedRewards)} BOP</p></div>
                    <div><p className="text-xs text-base-content/50">Position reward liabilities</p><p className="text-lg font-semibold">{formatBop(totalPositionRewards)} BOP</p></div>
                  </div>
                  <div className="divider">Funding sources · cumulative</div>
                  <div className="space-y-2 text-sm">
                    <div className="flex justify-between"><span>Community donations</span><strong>{formatBop(communityFunded)} BOP</strong></div>
                    <div className="flex justify-between"><span>Company contributions</span><strong>{formatBop(companyFunded)} BOP</strong></div>
                    <div className="flex justify-between"><span>Gaming fees</span><strong>{formatBop(gamingFunded)} BOP</strong></div>
                  </div>
                  <p className="mt-3 text-xs text-base-content/50">Source totals identify the on-chain funding method and sender. They are not independent proof of off-chain origin.</p>
                </div>
              </div>

              {isOwner && (
                <div className="card border border-primary/30 bg-base-100 shadow-lg">
                  <div className="card-body">
                    <h2 className="card-title text-xl">Protocol controls</h2>
                    <p className="text-sm text-base-content/70">Owner-only controls. Starting a period distributes the remaining scheduled budget plus the unallocated reserve over seven days.</p>
                    <button className="btn btn-primary" disabled={hoardingMining || periodIsActive || ((rewardReserve ?? 0n) + (scheduledRewards ?? 0n) === 0n)} onClick={() => runAdminAction("start")}>Start next 7-day reward period</button>
                    <button className="btn btn-outline" disabled={hoardingMining || Boolean(paused)} onClick={() => runAdminAction("pause")}>Pause new deposits</button>
                    <button className="btn btn-outline" disabled={hoardingMining || !paused} onClick={() => runAdminAction("unpause")}>Resume deposits</button>
                    <div className="divider">Gaming app authorization</div>
                    <input className="input input-bordered w-full" placeholder="Gaming contract address" value={gameAddressInput} onChange={event => setGameAddressInput(event.target.value)} />
                  <p className="text-xs text-base-content/60">Authorization status: {gameAddressValid ? (gameAuthorized ? "Authorized" : "Not authorized") : "Enter a valid contract address"}</p>
                    <div className="flex gap-2">
                      <button className="btn btn-sm btn-success flex-1" disabled={hoardingMining} onClick={() => runAdminAction("authorize")}>Authorize</button>
                      <button className="btn btn-sm btn-error btn-outline flex-1" disabled={hoardingMining} onClick={() => runAdminAction("revoke")}>Revoke</button>
                    </div>
                  </div>
                </div>
              )}
            </section>
          </>
        )}

        {message && <div className="alert alert-info break-words"><span>{message}</span><button className="btn btn-ghost btn-xs" onClick={() => setMessage("")}>Dismiss</button></div>}

        <section className="rounded-2xl border border-base-300 bg-base-100 p-5 text-sm text-base-content/70">
          <h2 className="font-bold text-base-content">Testnet and reward information</h2>\n          <p className="mt-2 font-semibold text-warning">Testnet interface only. Do not send mainnet BOP or other real-value assets to this deployment.</p>
          <ul className="mt-2 list-disc space-y-1 pl-5">
            <li>Rewards come only from BOP actually funded into the contract and scheduled by the owner.</li>
            <li>Allocation is proportional to principal multiplied by time staked during the active period, not first-come-first-served.</li>
            <li>Positions must remain staked for six days to qualify. Early principal withdrawal forfeits that position&apos;s accrued rewards.</li>
            <li>Reward estimates can change until checkpointed. No fixed APY, payout, or token value is guaranteed.</li>
            <li>Always verify the network, contract address, and transaction details before signing.</li>
          </ul>
        </section>
      </div>
    </main>
  );
};

export default BopHoardingPage;
