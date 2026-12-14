import { expect } from "chai";
import { ethers } from "hardhat";
import { time } from "@nomicfoundation/hardhat-network-helpers";

describe("BopHoardingV2", function () {
  async function deployFixture() {
    const [owner, alice, bob, company, game] = await ethers.getSigners();
    const Token = await ethers.getContractFactory("BopToken");
    const token = await Token.deploy();
    await token.waitForDeployment();

    const Hoarding = await ethers.getContractFactory("BopHoardingV2");
    const hoarding = await Hoarding.deploy(await token.getAddress(), company.address);
    await hoarding.waitForDeployment();

    const unit = 10n ** 18n;
    for (const signer of [alice, bob, company, game]) {
      await token.transfer(signer.address, 100_000n * unit);
      await token.connect(signer).approve(await hoarding.getAddress(), ethers.MaxUint256);
    }
    await token.approve(await hoarding.getAddress(), ethers.MaxUint256);

    return { owner, alice, bob, company, game, token, hoarding, unit };
  }

  async function fundAndStart(owner: any, token: any, hoarding: any, amount: bigint) {
    await token.connect(owner).approve(await hoarding.getAddress(), amount);
    await hoarding.connect(owner).donateCommunityRewards(amount);
    await hoarding.startRewardPeriod();
  }

  it("attributes community donations and company contributions separately", async function () {
    const { alice, company, token, hoarding, unit } = await deployFixture();
    await hoarding.connect(alice).donateCommunityRewards(5n * unit);
    await hoarding.connect(company).donateCompanyRewards(7n * unit);
    expect(await hoarding.rewardReserve()).to.equal(12n * unit);
    expect(await hoarding.totalFundedBySource(0)).to.equal(5n * unit);
    expect(await hoarding.totalFundedBySource(1)).to.equal(7n * unit);
    await expect(hoarding.connect(alice).donateCompanyRewards(unit))
      .to.be.revertedWithCustomError(hoarding, "UnauthorizedFundingSource");
  });

  it("accepts gaming fees only from owner-approved game contracts", async function () {
    const { owner, game, hoarding, unit } = await deployFixture();
    await expect(hoarding.connect(game).fundFromGaming(9n * unit))
      .to.be.revertedWithCustomError(hoarding, "UnauthorizedFundingSource");
    await hoarding.connect(owner).setGamingApp(game.address, true);
    await hoarding.connect(game).fundFromGaming(9n * unit);
    expect(await hoarding.rewardReserve()).to.equal(9n * unit);
    await hoarding.connect(owner).setGamingApp(game.address, false);
    await expect(hoarding.connect(game).fundFromGaming(unit))
      .to.be.revertedWithCustomError(hoarding, "UnauthorizedFundingSource");
  });

  it("creates independent positions and timestamps each deposit", async function () {
    const { alice, hoarding, unit } = await deployFixture();
    await hoarding.connect(alice).deposit(100n * unit);
    await time.increase(60);
    await hoarding.connect(alice).deposit(50n * unit);
    expect(await hoarding.positionCount(alice.address)).to.equal(2);
    const first = await hoarding.positionOf(alice.address, 0);
    const second = await hoarding.positionOf(alice.address, 1);
    expect(second.depositedAt).to.be.greaterThan(first.depositedAt);
    expect(await hoarding.totalPrincipalLiability()).to.equal(150n * unit);
  });

  it("rejects zero deposits and invalid position pages", async function () {
    const { alice, hoarding } = await deployFixture();
    await expect(hoarding.connect(alice).deposit(0)).to.be.revertedWithCustomError(hoarding, "ZeroAmount");
    await expect(hoarding.positionsOf(alice.address, 0, 26)).to.be.revertedWithCustomError(hoarding, "InvalidPage");
  });

  it("does not allow principal withdrawal before six minutes", async function () {
    const { alice, hoarding, unit } = await deployFixture();
    await hoarding.connect(alice).deposit(unit);
    await expect(hoarding.connect(alice).withdrawPrincipal(0)).to.be.revertedWithCustomError(
      hoarding, "WithdrawalTooEarly",
    );
  });

  it("returns principal after six minutes and forfeits immature rewards", async function () {
    const { alice, token, hoarding, unit } = await deployFixture();
    await fundAndStart((await ethers.getSigners())[0], token, hoarding, 20n * unit);
    const before = await token.balanceOf(alice.address);
    await hoarding.connect(alice).deposit(100n * unit);
    await time.increase(6 * 60 + 1);
    await hoarding.connect(alice).withdrawPrincipal(0);
    expect(await token.balanceOf(alice.address)).to.equal(before);
    expect(await hoarding.totalPrincipalLiability()).to.equal(0);
    expect(await hoarding.totalPositionRewardLiability()).to.equal(0);
    expect(await hoarding.scheduledRewardLiability()).to.be.greaterThan(0);
  });

  it("distributes a funded period proportionally to stake size", async function () {
    const { alice, bob, token, hoarding, unit } = await deployFixture();
    await hoarding.connect(alice).deposit(100n * unit);
    await hoarding.connect(bob).deposit(300n * unit);
    await fundAndStart((await ethers.getSigners())[0], token, hoarding, 70n * unit);

    await time.increase(7 * 24 * 60 * 60 + 2);
    const alicePreview = await hoarding.previewReward(alice.address, 0);
    const bobPreview = await hoarding.previewReward(bob.address, 0);
    expect(alicePreview > 17_500000000000000000n ? alicePreview - 17_500000000000000000n : 17_500000000000000000n - alicePreview).to.be.lte(10_000_000_000n);
    expect(bobPreview > 52_500000000000000000n ? bobPreview - 52_500000000000000000n : 52_500000000000000000n - bobPreview).to.be.lte(10_000_000_000n);
    expect(bobPreview).to.be.greaterThan(alicePreview * 2n);
    await hoarding.connect(alice).claimRewards(0);
    await hoarding.connect(bob).claimRewards(0);
    expect(await hoarding.totalRewardsPaid()).to.equal(alicePreview + bobPreview);
  });

  it("weights rewards by principal-time when a position joins partway through a period", async function () {
    const { alice, bob, token, hoarding, unit } = await deployFixture();
    await hoarding.connect(alice).deposit(100n * unit);
    await fundAndStart((await ethers.getSigners())[0], token, hoarding, 70n * unit);
    await time.increase(24 * 60 * 60);
    await hoarding.connect(bob).deposit(100n * unit);
    await time.increase(6 * 24 * 60 * 60 + 3);

    const aliceReward = await hoarding.previewReward(alice.address, 0);
    const bobReward = await hoarding.previewReward(bob.address, 0);
    expect(aliceReward).to.be.greaterThan(bobReward);
    const ratio = (aliceReward * 100n) / bobReward;
    expect(ratio >= 132n && ratio <= 135n).to.equal(true);
    await hoarding.connect(alice).claimRewards(0);
    await hoarding.connect(bob).claimRewards(0);
  });

  it("rolls emissions back to the reserve when no BOP is staked", async function () {
    const { token, hoarding, unit } = await deployFixture();
    await fundAndStart((await ethers.getSigners())[0], token, hoarding, 12n * unit);
    await time.increase(7 * 24 * 60 * 60 + 2);
    await hoarding.startRewardPeriod();
    expect(await hoarding.rewardReserve()).to.be.greaterThan(0);
    expect(await hoarding.scheduledRewardLiability()).to.be.greaterThan(0);
  });

  it("does not promise rewards beyond the funded reserve", async function () {
    const { alice, token, hoarding, unit } = await deployFixture();
    await hoarding.connect(alice).deposit(10_000n * unit);
    await fundAndStart((await ethers.getSigners())[0], token, hoarding, 604800n);
    await time.increase(7 * 24 * 60 * 60 + 2);
    const preview = await hoarding.previewReward(alice.address, 0);
    expect(preview).to.be.greaterThan(0);
    expect(preview).to.be.lessThanOrEqual(604800n);
    expect(await hoarding.accountedLiabilities()).to.be.lessThanOrEqual(await token.balanceOf(await hoarding.getAddress()));
  });

  it("keeps principal withdrawals available while deposits are paused", async function () {
    const { owner, alice, hoarding, unit } = await deployFixture();
    await hoarding.connect(alice).deposit(10n * unit);
    await hoarding.connect(owner).pauseDeposits();
    await expect(hoarding.connect(alice).deposit(unit)).to.be.reverted;
    await time.increase(6 * 60 + 1);
    await expect(hoarding.connect(alice).withdrawPrincipal(0)).not.to.be.reverted;
  });

  it("prevents reward period restarts before the current period finishes", async function () {
    const { owner, token, hoarding, unit } = await deployFixture();
    await fundAndStart(owner, token, hoarding, 7n * unit);
    await expect(hoarding.connect(owner).startRewardPeriod()).to.be.revertedWithCustomError(hoarding, "RewardPeriodActive");
  });

  it("does not let non-owners pause or start reward periods", async function () {
    const { alice, hoarding } = await deployFixture();
    await expect(hoarding.connect(alice).pauseDeposits()).to.be.reverted;
    await expect(hoarding.connect(alice).startRewardPeriod()).to.be.reverted;
  });

  it("prevents double withdrawal and only allows mature reward claims", async function () {
    const { alice, hoarding, unit } = await deployFixture();
    await hoarding.connect(alice).deposit(unit);
    await expect(hoarding.connect(alice).claimRewards(0)).to.be.revertedWithCustomError(hoarding, "PositionNotMature");
    await time.increase(6 * 60 + 1);
    await hoarding.connect(alice).withdrawPrincipal(0);
    await expect(hoarding.connect(alice).withdrawPrincipal(0)).to.be.revertedWithCustomError(
      hoarding, "PositionAlreadyWithdrawn",
    );
  });

  it("keeps principal, scheduled rewards, accrued rewards, and position credits solvent", async function () {
    const { owner, alice, bob, token, hoarding, unit } = await deployFixture();
    await hoarding.connect(alice).deposit(20n * unit);
    await hoarding.connect(bob).deposit(30n * unit);
    await fundAndStart(owner, token, hoarding, 10n * unit);
    await time.increase(7 * 24 * 60 * 60 + 2);
    await hoarding.connect(alice).withdrawPrincipal(0);
    await hoarding.connect(bob).withdrawPrincipal(0);
    await hoarding.connect(alice).claimRewards(0);
    await hoarding.connect(bob).claimRewards(0);
    expect(await hoarding.accountedLiabilities()).to.be.lessThanOrEqual(await token.balanceOf(await hoarding.getAddress()));
  });
});
