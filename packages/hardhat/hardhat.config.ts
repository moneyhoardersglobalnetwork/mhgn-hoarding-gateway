import * as dotenv from "dotenv";
dotenv.config();
import { HardhatUserConfig } from "hardhat/config";
import "@nomicfoundation/hardhat-ethers";
import "@nomicfoundation/hardhat-chai-matchers";
import "@typechain/hardhat";
import "hardhat-gas-reporter";
import "solidity-coverage";
import "@nomicfoundation/hardhat-verify";
import "hardhat-deploy";
import "hardhat-deploy-ethers";

// Credentials must be supplied through the environment. Never commit API keys or private keys.
const providerApiKey = process.env.ALCHEMY_API_KEY || "";
const deployerPrivateKey = process.env.DEPLOYER_PRIVATE_KEY || "";
const deployerAccounts = deployerPrivateKey ? [deployerPrivateKey] : [];
const etherscanApiKey = process.env.ETHERSCAN_API_KEY || "";

const COMPILER_SETTINGS = {
  optimizer: {
    enabled: true,
    runs: 1000000,
  },
  metadata: {
    bytecodeHash: "none",
  },
};

const config: HardhatUserConfig = {
  solidity: {
    compilers: [
      {
        version: "0.8.20",
        settings: COMPILER_SETTINGS,
      },
      {
        version: "0.8.19",
        settings: COMPILER_SETTINGS,
      },
      {
        version: "0.8.7",
        settings: COMPILER_SETTINGS,
      },
      {
        version: "0.8.0",
        settings: COMPILER_SETTINGS,
      },
    ],
  },
  defaultNetwork: "polygonAmoy",
  namedAccounts: {
    deployer: {
      // By default, it will take the first Hardhat account as the deployer
      default: 0,
    },
  },
  networks: {
    // View the networks that are pre-configured.
    // If the network you are looking for is not here you can add new network settings
    hardhat: {
      forking: {
        url: `https://eth-mainnet.alchemyapi.io/v2/${providerApiKey}`,
        enabled: process.env.MAINNET_FORKING_ENABLED === "true",
      },
    },
    mainnet: {
      url: `https://eth-mainnet.alchemyapi.io/v2/${providerApiKey}`,
      accounts: deployerAccounts,
    },
    sepolia: {
      url: `https://eth-sepolia.g.alchemy.com/v2/${providerApiKey}`,
      accounts: deployerAccounts,
    },
    arbitrum: {
      url: `https://arb-mainnet.g.alchemy.com/v2/${providerApiKey}`,
      accounts: deployerAccounts,
    },
    arbitrumSepolia: {
      url: `https://arb-sepolia.g.alchemy.com/v2/${providerApiKey}`,
      accounts: deployerAccounts,
    },
    optimism: {
      url: `https://opt-mainnet.g.alchemy.com/v2/${providerApiKey}`,
      accounts: deployerAccounts,
    },
    optimismSepolia: {
      url: `https://opt-sepolia.g.alchemy.com/v2/${providerApiKey}`,
      accounts: deployerAccounts,
    },
    polygon: {
      url: `https://polygon-mainnet.g.alchemy.com/v2/${providerApiKey}`,
      accounts: deployerAccounts,
    },
    polygonAmoy: {
      url: `https://polygon-amoy.g.alchemy.com/v2/${providerApiKey}`,
      accounts: deployerAccounts,
    },
    polygonZkEvm: {
      url: `https://polygonzkevm-mainnet.g.alchemy.com/v2/${providerApiKey}`,
      accounts: deployerAccounts,
    },
    polygonZkEvmTestnet: {
      url: `https://polygonzkevm-testnet.g.alchemy.com/v2/${providerApiKey}`,
      accounts: deployerAccounts,
    },
    gnosis: {
      url: "https://rpc.gnosischain.com",
      accounts: deployerAccounts,
    },
    chiado: {
      url: "https://rpc.chiadochain.net",
      accounts: deployerAccounts,
    },
    base: {
      url: "https://mainnet.base.org",
      accounts: deployerAccounts,
    },
    baseSepolia: {
      url: "https://sepolia.base.org",
      accounts: deployerAccounts,
    },
    scrollSepolia: {
      url: "https://sepolia-rpc.scroll.io",
      accounts: deployerAccounts,
    },
    scroll: {
      url: "https://rpc.scroll.io",
      accounts: deployerAccounts,
    },
    pgn: {
      url: "https://rpc.publicgoods.network",
      accounts: deployerAccounts,
    },
    pgnTestnet: {
      url: "https://sepolia.publicgoods.network",
      accounts: deployerAccounts,
    },
  },
  // configuration for harhdat-verify plugin
  etherscan: {
    apiKey: `${etherscanApiKey}`,
  },
  // configuration for etherscan-verify from hardhat-deploy plugin
  verify: {
    etherscan: {
      apiKey: `${etherscanApiKey}`,
    },
  },
  sourcify: {
    enabled: false,
  },
};

export default config;
