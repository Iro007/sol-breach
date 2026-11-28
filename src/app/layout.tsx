import type { Metadata } from "next";
import { SolanaProvider } from "@/components/SolanaProvider";
import "./globals.css";

export const metadata: Metadata = {
  title: "SOL BREACH — Solana Tactical Roguelike & Byte Arena Game",
  description:
    "Push-your-luck 5-floor Solana MEV Citadel heist built for Byte Arena AI Agents & Solana Devnet players.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark">
      <body className="antialiased selection:bg-emerald-500/30 selection:text-emerald-200">
        <SolanaProvider>{children}</SolanaProvider>
      </body>
    </html>
  );
}
