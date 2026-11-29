"use client";

import MiniApp, {
  CHAIN_IDS,
  type PickedContact,
  type UserInfo,
} from "@cocowallet/miniapp-sdk";
import { encodeFunctionData, erc20Abi, parseUnits } from "viem";
import {
  POLYGON_USDC,
  formatCocoError,
  isCocoWebView,
} from "./constants";

export { POLYGON_USDC, formatCocoError, isCocoWebView, MiniApp, CHAIN_IDS };

export interface CocoSessionState {
  inWallet: boolean;
  address: string | null;
  chainId: number;
  user: UserInfo | null;
  capabilities: string[];
}

export async function loadCocoSession(): Promise<CocoSessionState> {
  if (!isCocoWebView()) {
    return {
      inWallet: false,
      address: null,
      chainId: CHAIN_IDS.POLYGON,
      user: null,
      capabilities: [],
    };
  }

  const caps = MiniApp.capabilities();
  MiniApp.setTitle("SOL BREACH · Caracas").catch(() => {});

  const [{ address, chainId }, user] = await Promise.all([
    MiniApp.getAddress({ chainId: CHAIN_IDS.POLYGON }),
    MiniApp.getUserInfo().catch(() => null),
  ]);

  return {
    inWallet: true,
    address,
    chainId,
    user,
    capabilities: caps,
  };
}

export async function pickChallengeContact(): Promise<PickedContact | null> {
  if (!isCocoWebView()) {
    throw new Error("NO_BRIDGE: Fuera del WebView de Coco Wallet");
  }
  if (MiniApp.capabilities().includes("contacts.pick")) {
    return MiniApp.pickContact({
      title: "Elige a un pana para retar o premiar",
      onlyCocoUsers: false,
    });
  }
  const list = await MiniApp.getContacts();
  if (!list || list.length === 0) return null;
  const first = list[0];
  return {
    name: first.name,
    phone: first.phone ? `+${first.phone.replace(/^\+/, "")}` : null,
    walletAddress: null,
    email: null,
    isCocoUser: false,
    source: "saved",
  };
}

export async function sendCocoUsdcTransfer(params: {
  recipient: `0x${string}`;
  amountUsdc: string;
  comment: string;
}): Promise<{ hash: string }> {
  const data = encodeFunctionData({
    abi: erc20Abi,
    functionName: "transfer",
    args: [params.recipient, parseUnits(params.amountUsdc, 6)],
  });

  const { hash } = await MiniApp.sendTransaction({
    to: POLYGON_USDC,
    data,
    value: "0x0",
    chainId: CHAIN_IDS.POLYGON,
    requiredFunds: {
      token: "USDC",
      amount: params.amountUsdc,
    },
  });

  MiniApp.recordTransaction({
    txHash: hash,
    amount: Number(params.amountUsdc),
    tokenSymbol: "USDC",
    direction: "out",
    chainId: CHAIN_IDS.POLYGON,
    comment: params.comment,
  }).catch(() => {});

  return { hash };
}
