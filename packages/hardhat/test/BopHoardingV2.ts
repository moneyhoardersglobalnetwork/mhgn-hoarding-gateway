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
    await token.transfer(alice.address, 10_000n * unit);
    await token.transfer(bob.address, 10_000n * unit);
    await token.transfer(company.address, 10_000n * unit);
    await token.transfer(game.address, 10_000n * unit);
    await token.approve(await hoarding.getAddress(), 10_000n * unit);
    await token.connect(alice).approve(await hoarding.getAddress(), 1_000_000n * unit);
    await token.connect(bob).approve(await hoarding.getAddress(), 1_000_000n * unit);

    return { owner, alice, bob, company, game, token, hoarding, unit };
  }

  it("attributes community donations and company contributions separately", async function () {
    const { alice, company, token, hoarding, unit } = await deployFixture();
    await token.connect(alice).approve(await hoarding.getAddress(), 5n * unit);
    await hoarding.connect(alice).donateCommunityRewards(5n * unit);
    await token.connect(company).approve(await hoarding.getAddress(), 7n * unit);
    await hoarding.connect(company).donateCompanyRewards(7n * unit);
    expect(await hoarding.rewardReserve()).to.equal(12n * unit);
    expect(await hoarding.totalFundedBySource(0)).to.equal(5n * unit);
    expect(await hoarding.totalFundedBySource(1)).to.equal(7n * unit);
    await expect(hoarding.connect(alice).donateCompanyRewards(unit))
      .to.be.revertedWithCustomError(hoarding, "UnauthorizedFundingSource");
  });

  it("accepts gaming fees only from owner-approved game contracts", async function () {
    const { owner, alice, game, token, hoarding, unit } = await deployFixture();
    await token.connect(game).approve(await hoarding.getAddress(), 9n * unit);
    await expect(hoarding.connect(game).fundFromGaming(9n * unit))
      .to.be.revertedWithCustomError(hoarding, "UnauthorizedFundingSource");
    await hoarding.connect(owner).setGamingApp(game.address, true);
    await hoarding.connect(game).fundFromGaming(9n * unit);
    expect(await hoarding.rewardReserve()).to.equal(9n * unit);
    await hoarding.connect(owner).setGamingApp(game.address, false);
    await token.connect(alice).approve(await hoarding.getAddress(), unit);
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

  it("rejects zero deposits", async function () {
    const { alice, hoarding } = await deployFixture();
    await expect(hoarding.connect(alice).deposit(0)).to.be.revertedWithCustomError(hoarding, "ZeroAmount");
  });

  it("does not allow principal withdrawal before six minutes", async function () {
    const { alice, hoarding, unit } = await deployFixture();
    await hoarding.connect(alice).deposit(100n * unit);
    await expect(hoarding.connect(alice).withdrawPrincipal(0)).to.be.revertedWithCustomError(
      hoarding,
      "WithdrawalTooEarly",
    );
  });

  it("returns principal after six minutes and forfeits early rewards", async function () {
    const { alice, token, hoarding, unit } = await deployFixture();
    const before = await token.balanceOf(alice.address);
    await hoarding.connect(alice).deposit(100n * unit);
    await time.increase(6 * 60 + 1);
    await hoarding.connect(alice).withdrawPrincipal(0);

    expect(await token.balanceOf(alice.address)).to.equal(before);
    expect(await hoarding.claimableRewards(alice.address)).to.equal(0);
    expect(await hoarding.totalPrincipalLiability()).to.equal(0);
  });

  it("credits only funded rewards after six days", async function () {
    const { alice, token, hoarding, unit } = await deployFixture();
    const principal = 100n * unit;
    const reserve = 100n * unit;
    await token.approve(await hoarding.getAddress(), reserve);
    await hoarding.donateCommunityRewards(reserve);
    await hoarding.connect(alice).deposit(principal);
    await time.increase(6 * 24 * 60 * 60 + 1);

    const preview = await hoarding.previewReward(alice.address, 0);
    expect(preview).to.be.greaterThan(0);
    await hoarding.connect(alice).withdrawPrincipal(0);
    expect(await hoarding.claimableRewards(alice.address)).to.equal(preview);
    expect(await hoarding.rewardReserve()).to.equal(reserve - preview);

    const before = await token.balanceOf(alice.address);
    await hoarding.connect(alice).claimRewards();
    expect(await token.balanceOf(alice.address)).to.equal(before + preview);
    expect(await hoarding.totalRewardCredits()).to.equal(0);
  });

  it("caps the reward credit at the funded reserve and creates no unfunded debt", async function () {
    const { alice, token, hoarding, unit } = await deployFixture();
    const principal = 100_000n * unit;
    const smallReserve = 1n;
    const currentBalance = await token.balanceOf(alice.address);
    await token.transfer(alice.address, principal - currentBalance);
    await token.connect(alice).approve(await hoarding.getAddress(), principal);
    await token.approve(await hoarding.getAddress(), smallReserve);
    await hoarding.donateCommunityRewards(smallReserve);
    await hoarding.connect(alice).deposit(principal);
    await time.increase(365 * 24 * 60 * 60);
    await hoarding.connect(alice).withdrawPrincipal(0);

    expect(await hoarding.claimableRewards(alice.address)).to.equal(smallReserve);
    expect(await hoarding.rewardReserve()).to.equal(0);
    expect(await hoarding.totalRewardCredits()).to.equal(smallReserve);
  });

  it("keeps principal withdrawals and claims available while deposits are paused", async function () {
    const { alice, hoarding, unit } = await deployFixture();
    await hoarding.connect(alice).deposit(10n * unit);
    await hoarding.pauseDeposits();
    await expect(hoarding.connect(alice).deposit(unit)).to.be.reverted;
    await time.increase(6 * 60 + 1);
    await expect(hoarding.connect(alice).withdrawPrincipal(0)).not.to.be.reverted;
  });

  it("does not let non-owners pause deposits", async function () {
    const { alice, hoarding } = await deployFixture();
    await expect(hoarding.connect(alice).pauseDeposits()).to.be.reverted;
  });

  it("prevents a second withdrawal of the same position", async function () {
    const { alice, hoarding, unit } = await deployFixture();
    await hoarding.connect(alice).deposit(unit);
    await time.increase(6 * 60 + 1);
    await hoarding.connect(alice).withdrawPrincipal(0);
    await expect(hoarding.connect(alice).withdrawPrincipal(0)).to.be.revertedWithCustomError(
      hoarding,
      "PositionAlreadyWithdrawn",
    );
  });

  it("preserves accounting across multiple users", async function () {
    const { alice, bob, hoarding, unit } = await deployFixture();
    await hoarding.connect(alice).deposit(20n * unit);
    await hoarding.connect(bob).deposit(30n * unit);
    expect(await hoarding.accountedLiabilities()).to.equal(50n * unit);
    await time.increase(6 * 60 + 1);
    await hoarding.connect(alice).withdrawPrincipal(0);
    expect(await hoarding.accountedLiabilities()).to.equal(30n * unit);
  });
});
