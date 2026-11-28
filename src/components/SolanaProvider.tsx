"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import {
  Connection,
  LAMPORTS_PER_SOL,
  PublicKey,
  Transaction,
} from "@solana/web3.js";
import { SOLANA_RPC_URL } from "@/lib/solana/program";

interface SolanaProviderApi {
  isPhantom?: boolean;
  isSolflare?: boolean;
  publicKey?: { toString(): string; toBytes(): Uint8Array };
  connect: (opts?: { onlyIfTrusted?: boolean }) => Promise<{
    publicKey: { toString(): string };
  }>;
  disconnect: () => Promise<void>;
  signAndSendTransaction?: (
    tx: Transaction
  ) => Promise<{ signature: string }>;
  signTransaction?: (tx: Transaction) => Promise<Transaction>;
}

interface SolanaContextValue {
  publicKey: string | null;
  connected: boolean;
  connecting: boolean;
  balanceSol: number | null;
  walletName: string | null;
  error: string | null;
  connect: () => Promise<void>;
  disconnect: () => Promise<void>;
  refreshBalance: () => Promise<void>;
  sendTransaction: (tx: Transaction) => Promise<string>;
}

const SolanaContext = createContext<SolanaContextValue>({
  publicKey: null,
  connected: false,
  connecting: false,
  balanceSol: null,
  walletName: null,
  error: null,
  connect: async () => {},
  disconnect: async () => {},
  refreshBalance: async () => {},
  sendTransaction: async () => {
    throw new Error("Wallet provider not mounted");
  },
});

function detectProvider(): { provider: SolanaProviderApi; name: string } | null {
  if (typeof window === "undefined") return null;
  const win = window as unknown as {
    phantom?: { solana?: SolanaProviderApi };
    solflare?: SolanaProviderApi;
    solana?: SolanaProviderApi;
  };
  if (win.phantom?.solana) {
    return { provider: win.phantom.solana, name: "Phantom" };
  }
  if (win.solflare) {
    return { provider: win.solflare, name: "Solflare" };
  }
  if (win.solana) {
    return { provider: win.solana, name: "Solana Wallet" };
  }
  return null;
}

export function SolanaProvider({ children }: { children: React.ReactNode }) {
  const [publicKey, setPublicKey] = useState<string | null>(null);
  const [walletName, setWalletName] = useState<string | null>(null);
  const [connecting, setConnecting] = useState(false);
  const [balanceSol, setBalanceSol] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);

  const connection = useMemo(
    () => new Connection(SOLANA_RPC_URL, "confirmed"),
    []
  );

  const refreshBalance = useCallback(async () => {
    if (!publicKey) {
      setBalanceSol(null);
      return;
    }
    try {
      const lamports = await connection.getBalance(new PublicKey(publicKey));
      setBalanceSol(Number((lamports / LAMPORTS_PER_SOL).toFixed(3)));
    } catch {
      // Non-blocking
    }
  }, [connection, publicKey]);

  useEffect(() => {
    refreshBalance();
  }, [refreshBalance]);

  useEffect(() => {
    const detected = detectProvider();
    if (!detected) return;
    detected.provider
      .connect({ onlyIfTrusted: true })
      .then((res) => {
        setPublicKey(res.publicKey.toString());
        setWalletName(detected.name);
      })
      .catch(() => {});
  }, []);

  const connect = useCallback(async () => {
    setError(null);
    const detected = detectProvider();
    if (!detected) {
      setError(
        "No Solana wallet detected. Install Phantom or Solflare (or play in Free Practice mode)."
      );
      return;
    }
    setConnecting(true);
    try {
      const res = await detected.provider.connect();
      setPublicKey(res.publicKey.toString());
      setWalletName(detected.name);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Wallet connection failed");
    } finally {
      setConnecting(false);
    }
  }, []);

  const disconnect = useCallback(async () => {
    const detected = detectProvider();
    if (detected) {
      await detected.provider.disconnect().catch(() => {});
    }
    setPublicKey(null);
    setBalanceSol(null);
    setWalletName(null);
  }, []);

  const sendTransaction = useCallback(
    async (tx: Transaction): Promise<string> => {
      const detected = detectProvider();
      if (!detected || !publicKey) {
        throw new Error("Connect a Solana Devnet wallet first.");
      }
      const feePayer = new PublicKey(publicKey);
      const { blockhash, lastValidBlockHeight } =
        await connection.getLatestBlockhash("confirmed");
      tx.feePayer = feePayer;
      tx.recentBlockhash = blockhash;

      let signature: string;
      if (detected.provider.signAndSendTransaction) {
        const res = await detected.provider.signAndSendTransaction(tx);
        signature = res.signature;
      } else if (detected.provider.signTransaction) {
        const signed = await detected.provider.signTransaction(tx);
        signature = await connection.sendRawTransaction(signed.serialize());
      } else {
        throw new Error("Connected wallet does not support signing.");
      }

      const confirmation = await connection.confirmTransaction(
        { signature, blockhash, lastValidBlockHeight },
        "confirmed"
      );
      if (confirmation.value.err) throw new Error("La transacción falló en Devnet.");
      refreshBalance();
      return signature;
    },
    [connection, publicKey, refreshBalance]
  );

  return (
    <SolanaContext.Provider
      value={{
        publicKey,
        connected: Boolean(publicKey),
        connecting,
        balanceSol,
        walletName,
        error,
        connect,
        disconnect,
        refreshBalance,
        sendTransaction,
      }}
    >
      {children}
    </SolanaContext.Provider>
  );
}

export function useSolanaWallet() {
  return useContext(SolanaContext);
}
