import "server-only";
import {
  createPublicClient,
  encodeAbiParameters,
  encodeFunctionData,
  fallback,
  http,
  isErc6492Signature,
  parseAbi,
  recoverMessageAddress,
  type Hex,
} from "viem";
import { polygon } from "viem/chains";
import { buildCocoLoginMessage } from "./constants";

export { buildCocoLoginMessage };

const ECDSA_MODULE = "0x0000001c5b32F37F5beA87BDD5374eB2aC54eA8e" as const;
const FACTORY = "0x000000a56Aaca3e9a4C479ea6b6CD0DbcB6634F5" as const;

const moduleAbi = parseAbi([
  "function getOwner(address smartAccount) view returns (address)",
  "function initForSmartAccount(address eoaOwner) returns (address)",
]);

const factoryAbi = parseAbi([
  "function getAddressForCounterFactualAccount(address moduleSetupContract, bytes moduleSetupData, uint256 index) view returns (address)",
]);

const client = createPublicClient({
  chain: polygon,
  transport: fallback(
    [
      http("https://polygon-bor-rpc.publicnode.com", {
        timeout: 6_000,
        retryCount: 0,
      }),
      http("https://polygon.drpc.org", { timeout: 6_000, retryCount: 0 }),
    ],
    { retryCount: 1 }
  ),
});

async function safeVerify(
  address: Hex,
  message: string,
  signature: Hex
): Promise<boolean> {
  try {
    return await client.verifyMessage({ address, message, signature });
  } catch {
    return false;
  }
}

export async function verifyCocoWalletSignature(
  address: Hex,
  message: string,
  signature: Hex
): Promise<boolean> {
  const same = (a?: string | null) =>
    Boolean(a && a.toLowerCase() === address.toLowerCase());

  if (isErc6492Signature(signature)) {
    return safeVerify(address, message, signature);
  }

  let owner: Hex | undefined;
  try {
    owner = await recoverMessageAddress({ message, signature });
    if (same(owner)) return true;
  } catch {
    // Non-65-byte ECDSA signature; continue with ERC-1271 / counterfactual checks.
  }

  const code = await client.getCode({ address }).catch(() => undefined);
  if (code && code !== "0x") {
    if (await safeVerify(address, message, signature)) return true;
    const wrapped = encodeAbiParameters(
      [{ type: "bytes" }, { type: "address" }],
      [signature, ECDSA_MODULE]
    );
    if (await safeVerify(address, message, wrapped)) return true;

    if (owner) {
      const onChainOwner = await client
        .readContract({
          address: ECDSA_MODULE,
          abi: moduleAbi,
          functionName: "getOwner",
          args: [address],
        })
        .catch(() => undefined);
      if (onChainOwner && onChainOwner.toLowerCase() === owner.toLowerCase()) {
        return true;
      }
    }
  } else if (owner) {
    const setup = encodeFunctionData({
      abi: moduleAbi,
      functionName: "initForSmartAccount",
      args: [owner],
    });
    const predicted = await client
      .readContract({
        address: FACTORY,
        abi: factoryAbi,
        functionName: "getAddressForCounterFactualAccount",
        args: [ECDSA_MODULE, setup, 0n],
      })
      .catch(() => undefined);
    if (same(predicted)) return true;
  }

  return false;
}
