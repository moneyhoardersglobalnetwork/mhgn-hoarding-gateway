import { HardhatRuntimeEnvironment } from "hardhat/types";
import { DeployFunction } from "hardhat-deploy/types";

const deployBopHoardingV2: DeployFunction = async function (hre: HardhatRuntimeEnvironment) {
  const tokenAddress = process.env.BOP_TOKEN_ADDRESS;
  const companyTreasury = process.env.COMPANY_TREASURY_ADDRESS;

  if (!tokenAddress || !hre.ethers.isAddress(tokenAddress)) {
    throw new Error("Set BOP_TOKEN_ADDRESS to the verified BOP ERC-20 address.");
  }
  if (!companyTreasury || !hre.ethers.isAddress(companyTreasury)) {
    throw new Error("Set COMPANY_TREASURY_ADDRESS to the designated company treasury.");
  }

  const { deployer } = await hre.getNamedAccounts();
  await hre.deployments.deploy("BopHoardingV2", {
    from: deployer,
    args: [tokenAddress, companyTreasury],
    log: true,
    autoMine: true,
  });
};

export default deployBopHoardingV2;
deployBopHoardingV2.tags = ["BopHoardingV2"];
