"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Cpu, Gamepad2, Radio, Shield, Smartphone, Wallet } from "lucide-react";
import { useSolanaWallet } from "./SolanaProvider";

export function Navbar() {
  const pathname = usePathname();
  const { publicKey, connected, connecting, balanceSol, connect, disconnect, error } =
    useSolanaWallet();

  const navLinks = [
    { href: "/", label: "Arena", icon: Shield },
    { href: "/play", label: "Jugar", icon: Gamepad2 },
    { href: "/byte", label: "Byte Arena", icon: Radio },
    { href: "/coco", label: "Coco App", icon: Smartphone },
  ];

  return (
    <header className="sticky top-0 z-40 border-b border-slate-800/80 bg-[#06070c]/90 backdrop-blur-md">
      <div className="venezuela-accent w-full opacity-80" />
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-2 px-3 py-2.5 sm:gap-4 sm:px-4">
        <Link href="/" className="flex items-center gap-2.5 group">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-emerald-400/40 bg-emerald-500/10 text-emerald-400 transition group-hover:border-emerald-400">
            <Cpu className="h-5 w-5" />
          </div>
          <div>
            <span className="game-title whitespace-nowrap text-lg">
              SOL BREACH
            </span>
            <span className="ml-2 hidden rounded border border-amber-400/40 bg-amber-500/10 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-widest text-amber-300 sm:inline-block">
              Caracas 2099
            </span>
          </div>
        </Link>

        <nav className="flex items-center gap-1 sm:gap-2">
          {navLinks.map((item) => {
            const Icon = item.icon;
            const active = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-label={item.label}
                aria-current={active ? "page" : undefined}
                className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium transition ${
                  active
                    ? "border border-emerald-500/40 bg-emerald-500/15 text-emerald-300"
                    : "text-slate-400 hover:bg-slate-800/60 hover:text-slate-100"
                }`}
              >
                <Icon className="h-4 w-4" />
                <span className="hidden sm:inline">{item.label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="flex shrink-0 items-center gap-2">
          {connected && publicKey ? (
            <button
              onClick={disconnect}
              title="Disconnect wallet"
              className="flex items-center gap-2 rounded-lg border border-emerald-500/40 bg-emerald-500/10 px-3 py-1.5 text-xs font-mono text-emerald-300 transition hover:bg-emerald-500/20"
            >
              <span className="h-2 w-2 rounded-full bg-emerald-400" />
              <span>
                {publicKey.slice(0, 4)}...{publicKey.slice(-4)}
              </span>
              {balanceSol !== null && (
                <span className="hidden text-slate-400 sm:inline">
                  ({balanceSol} SOL)
                </span>
              )}
            </button>
          ) : (
            <button
              onClick={connect}
              disabled={connecting}
              className="flex items-center gap-1.5 rounded-lg border border-purple-500/50 bg-purple-600/20 px-3 py-1.5 text-xs font-semibold text-purple-200 transition hover:bg-purple-600/35 disabled:opacity-50"
            >
              <Wallet className="h-3.5 w-3.5" />
              <span>{connecting ? "Conectando…" : "Billetera"}</span>
            </button>
          )}
        </div>
      </div>
      {error && (
        <div className="border-t border-amber-500/30 bg-amber-500/10 px-4 py-1.5 text-center text-xs text-amber-200">
          {error}
        </div>
      )}
    </header>
  );
}
