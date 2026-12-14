/**
 * Deploys GrowhazTrustRegistry (gasless backend-relayer multi-org & document registry)
 * to Arbitrum Sepolia or Arbitrum One.
 *
 *   npx hardhat run scripts/deploy-trust-registry.ts --network arbitrumSepolia
 *   npx hardhat run scripts/deploy-trust-registry.ts --network arbitrumOne
 */
const hre = require("hardhat");

async function main() {
  const [deployer] = await hre.viem.getWalletClients();
  const publicClient = await hre.viem.getPublicClient();

  const address = deployer.account.address;
  const balance = await publicClient.getBalance({ address });

  console.log("Network :", hre.network.name);
  console.log("Deployer:", address);
  console.log("Balance :", balance.toString(), "wei");

  const initialOwner = process.env.INITIAL_OWNER_ADDRESS || address;
  const registry = await hre.viem.deployContract("GrowhazTrustRegistry", [initialOwner]);
  const isMainnet = hre.network.name === "arbitrumOne";
  const explorerUrl = isMainnet ? "https://arbiscan.io" : "https://sepolia.arbiscan.io";

  console.log("\nGrowhazTrustRegistry deployed at:", registry.address);
  console.log("\nSet these secrets/vars in Supabase Edge Functions & GitHub Actions:");
  console.log(`TRUST_REGISTRY_ADDRESS=${registry.address}`);
  console.log(`CHAIN_NETWORK=${hre.network.name}`);
  console.log(`CHAIN_EXPLORER_URL=${explorerUrl}`);
  console.log("BLOCKCHAIN_RPC_URL=<your Arbitrum RPC URL>");
}

main().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
