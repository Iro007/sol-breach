"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  Bell,
  CheckCircle2,
  ExternalLink,
  Gamepad2,
  Send,
  ShieldCheck,
  Smartphone,
  Trophy,
  UserPlus,
} from "lucide-react";
import type { PickedContact } from "@cocowallet/miniapp-sdk";
import {
  MiniApp,
  formatCocoError,
  isCocoWebView,
  loadCocoSession,
  pickChallengeContact,
  sendCocoUsdcTransfer,
  type CocoSessionState,
} from "@/lib/coco/client";

interface LeaderboardEntry {
  id: string;
  callsign: string;
  score: number;
  max_floor_reached: number;
  status: string;
  is_ai_agent: boolean;
}

export default function CocoMiniAppPage() {
  const [session, setSession] = useState<CocoSessionState | null>(null);
  const [loading, setLoading] = useState(true);
  const [runs, setRuns] = useState<LeaderboardEntry[]>([]);

  const [verifiedProof, setVerifiedProof] = useState<string | null>(null);
  const [picked, setPicked] = useState<PickedContact | null>(null);
  const [rewardAmount, setRewardAmount] = useState("0.25");
  const [txHash, setTxHash] = useState<string | null>(null);
  const [notifEnabled, setNotifEnabled] = useState(false);

  const [busyAction, setBusyAction] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    async function init() {
      try {
        const [cocoState, runsRes] = await Promise.all([
          loadCocoSession(),
          fetch("/api/runs?sort=score&limit=5").then((r) =>
            r.ok ? (r.json() as Promise<{ runs?: LeaderboardEntry[] }>) : { runs: [] }
          ),
        ]);
        if (cancelled) return;
        setSession(cocoState);
        setRuns(runsRes.runs ?? []);
        if (cocoState.inWallet && MiniApp.notifications.isSupported()) {
          MiniApp.notifications
            .isEnabled()
            .then((enabled) => {
              if (!cancelled) setNotifEnabled(enabled);
            })
            .catch(() => {});
        }
      } catch (err) {
        if (!cancelled) setErrorMsg(formatCocoError(err));
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    init();
    return () => {
      cancelled = true;
    };
  }, []);

  const handleVerifyIdentity = async () => {
    setErrorMsg(null);
    setSuccessMsg(null);
    if (!session?.inWallet || !session.address) {
      setErrorMsg("Abre /coco dentro de Coco Wallet para firmar con tu cuenta inteligente.");
      return;
    }
    setBusyAction("sign");
    try {
      const issuedAt = Date.now();
      const message = `SOL BREACH · Coco Wallet verification\nAddress: ${session.address}\nTimestamp: ${issuedAt}`;
      const { signature } = await MiniApp.signMessage(message);
      const res = await fetch("/api/coco/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ address: session.address, issuedAt, signature }),
      });
      const data = (await res.json()) as { verified?: boolean; error?: string };
      if (!res.ok || !data.verified) {
        throw new Error(data.error || "No se pudo verificar la firma en servidor.");
      }
      setVerifiedProof(signature);
      setSuccessMsg("Cuenta inteligente de Coco verificada en Polygon.");
    } catch (err) {
      setErrorMsg(formatCocoError(err));
    } finally {
      setBusyAction(null);
    }
  };

  const handlePickContact = async () => {
    setErrorMsg(null);
    setSuccessMsg(null);
    setBusyAction("pick");
    try {
      const contact = await pickChallengeContact();
      if (contact) {
        setPicked(contact);
        setSuccessMsg(`Elegiste a ${contact.name} para el reto.`);
      }
    } catch (err) {
      setErrorMsg(formatCocoError(err));
    } finally {
      setBusyAction(null);
    }
  };

  const handleSendUsdcReward = async () => {
    setErrorMsg(null);
    setSuccessMsg(null);
    if (!picked?.walletAddress || !/^0x[a-fA-F0-9]{40}$/.test(picked.walletAddress)) {
      setErrorMsg(
        "El contacto elegido no tiene una cuenta Coco Polygon visible. Elige un usuario de Coco."
      );
      return;
    }
    setBusyAction("pay");
    try {
      const { hash } = await sendCocoUsdcTransfer({
        recipient: picked.walletAddress as `0x${string}`,
        amountUsdc: rewardAmount,
        comment: `Reto SOL BREACH Caracas para ${picked.name}`,
      });
      setTxHash(hash);
      setSuccessMsg(`Enviaste ${rewardAmount} USDC a ${picked.name}.`);
    } catch (err) {
      setErrorMsg(formatCocoError(err));
    } finally {
      setBusyAction(null);
    }
  };

  const handleEnableNotifications = async () => {
    setErrorMsg(null);
    setSuccessMsg(null);
    if (!isCocoWebView() || !MiniApp.notifications.isSupported()) {
      setErrorMsg("Las notificaciones nativas solo están disponibles dentro de Coco Wallet.");
      return;
    }
    setBusyAction("notif");
    try {
      await MiniApp.notifications.enable();
      setNotifEnabled(true);
      setSuccessMsg("Avisos de SOL BREACH activados en Coco Wallet.");
    } catch (err) {
      setErrorMsg(formatCocoError(err));
    } finally {
      setBusyAction(null);
    }
  };

  const displayName =
    session?.user?.identity?.verifiedName ||
    session?.user?.name ||
    (session?.inWallet ? "Pana de Coco" : "Modo vista previa");

  return (
    <div
      lang="es"
      className="min-h-screen bg-[#181818] px-4 pb-12 pt-5 text-white font-[Poppins,system-ui,sans-serif]"
    >
      {/* Load Poppins strictly per Coco UI Kit */}
      <link
        rel="stylesheet"
        href="https://fonts.googleapis.com/css2?family=Poppins:wght@400;500;600;700&display=swap"
      />

      <div className="mx-auto max-w-md space-y-4">
        {/* Top Navigation Back / Context */}
        <div className="flex items-center justify-between">
          <Link
            href="/"
            className="inline-flex min-h-[44px] items-center rounded-full border border-[#333333] bg-[#222222] px-4 text-xs font-medium text-[#C1C1C1] active:scale-95"
          >
            ← Volver a Arena
          </Link>
          <span
            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold ${
              session?.inWallet
                ? "bg-[#0A2E1F] text-[#24D683]"
                : "bg-[#2C2D2F] text-[#C1C1C1]"
            }`}
          >
            <Smartphone className="h-3.5 w-3.5" />
            {session?.inWallet ? "Dentro de Coco" : "Vista Web"}
          </span>
        </div>

        {/* Hero Mini App Card */}
        <section className="rounded-2xl border border-[#333333] bg-[#222222] p-4 space-y-3">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-xs font-medium text-[#8A9E96]">
                Mini App · Caracas Superapp
              </p>
              <h1 className="text-2xl font-bold tracking-tight text-white">
                SOL BREACH
              </h1>
            </div>
            {session?.user?.identity?.verified && (
              <span className="inline-flex items-center gap-1 rounded-full bg-[#0A2E1F] px-2.5 py-1 text-xs font-semibold text-[#24D683]">
                <ShieldCheck className="h-3.5 w-3.5" />
                Verificado
              </span>
            )}
          </div>

          <p className="text-sm leading-relaxed text-[#C1C1C1]">
            Mazmorra venezolana estilo roguelike: entra por Chacaíto, pasa por{" "}
            <span className="font-semibold text-white">La Bodega del Pana</span>{" "}
            y reta a tus panas en Coco Wallet usando USDC sin pagar gas.
          </p>

          {/* User Wallet Status */}
          {loading ? (
            <div className="h-14 animate-pulse rounded-xl bg-[#2C2D2F]" />
          ) : (
            <div className="rounded-xl border border-[#353434] bg-[#2C2D2F] p-3 text-xs">
              <div className="flex items-center justify-between">
                <span className="font-semibold text-white">{displayName}</span>
                {session?.user?.phoneCountryCode && (
                  <span className="text-[#8A9E96]">
                    {session.user.phoneCountryCode}
                  </span>
                )}
              </div>
              <div className="mt-1 font-mono text-[11px] text-[#C1C1C1] tabular-nums">
                {session?.address
                  ? `Polygon: ${session.address.slice(0, 6)}...${session.address.slice(-4)}`
                  : "Ábrela desde Coco Wallet para conectar tu cuenta sin contraseña."}
              </div>
            </div>
          )}

          {/* Primary Play CTA (44px+ touch target, Coco Green #00AF71) */}
          <Link
            href="/play?coco=1"
            className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-full bg-[#00AF71] px-5 text-sm font-bold text-[#181818] transition active:scale-95"
          >
            <Gamepad2 className="h-4 w-4" />
            Jugar Mazmorra Criolla
          </Link>
        </section>

        {/* Feedback banners */}
        {errorMsg && (
          <div className="rounded-xl border border-[#EE4F39]/50 bg-[#EE4F39]/15 px-4 py-3 text-xs text-[#EE4F39]">
            {errorMsg}
          </div>
        )}
        {successMsg && (
          <div className="rounded-xl border border-[#00AF71]/50 bg-[#0A2E1F] px-4 py-3 text-xs text-[#24D683]">
            {successMsg}
          </div>
        )}

        {/* Retar / Premiar a un Pana con @cocowallet/miniapp-sdk (Contacts + USDC Auto-Swap) */}
        <section className="rounded-2xl border border-[#333333] bg-[#222222] p-4 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-white">
              Retar o premiar a un pana
            </h2>
            <span className="text-[11px] font-medium text-[#8A9E96]">
              USDC · Polygon
            </span>
          </div>
          <p className="text-xs text-[#C1C1C1]">
            Escoge un contacto de Coco y envíale una apuesta o premio si supera tu puntaje.
            Coco convierte tus otras monedas automáticamente si hace falta.
          </p>

          <button
            type="button"
            onClick={handlePickContact}
            disabled={busyAction !== null}
            className="flex min-h-[46px] w-full items-center justify-center gap-2 rounded-full border border-[#333333] bg-[#2C2D2F] px-4 text-sm font-semibold text-white transition active:scale-95 disabled:opacity-50"
          >
            <UserPlus className="h-4 w-4 text-[#24D683]" />
            {picked ? `Pana: ${picked.name}` : "Elegir contacto de Coco"}
          </button>

          {picked && (
            <div className="space-y-3 rounded-xl border border-[#353434] bg-[#181818] p-3">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-white">{picked.name}</span>
                <span className="text-[#8A9E96]">
                  {picked.isCocoUser ? "Usuario Coco" : "Fuera de Coco"}
                </span>
              </div>

              <div className="grid grid-cols-3 gap-2">
                {["0.25", "1.00", "2.50"].map((amt) => (
                  <button
                    key={amt}
                    type="button"
                    onClick={() => setRewardAmount(amt)}
                    className={`min-h-[44px] rounded-xl text-xs font-semibold tabular-nums transition ${
                      rewardAmount === amt
                        ? "bg-[#00AF71] text-[#181818]"
                        : "bg-[#2C2D2F] text-[#C1C1C1]"
                    }`}
                  >
                    ${amt} USDC
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={handleSendUsdcReward}
                disabled={busyAction !== null || !session?.inWallet}
                className="flex min-h-[46px] w-full items-center justify-center gap-2 rounded-full bg-[#00AF71] px-4 text-sm font-bold text-[#181818] disabled:text-[#71717B] disabled:bg-[#2C2D2F]"
              >
                <Send className="h-4 w-4" />
                {busyAction === "pay"
                  ? "Confirmando en Coco..."
                  : `Enviar ${rewardAmount} USDC`}
              </button>

              {!picked.isCocoUser && picked.phone && (
                <a
                  href={`https://wa.me/${picked.phone.replace(/\D/g, "")}?text=${encodeURIComponent(
                    "¡Te reto en SOL BREACH Caracas! Entra aquí: https://sol-breach.vercel.app/coco"
                  )}`}
                  target="_blank"
                  rel="noreferrer"
                  className="flex min-h-[44px] items-center justify-center gap-1.5 text-xs font-medium text-[#24D683] underline"
                >
                  Invitar por WhatsApp
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              )}
            </div>
          )}

          {txHash && (
            <a
              href={`https://polygonscan.com/tx/${txHash}`}
              target="_blank"
              rel="noreferrer"
              className="flex min-h-[44px] items-center justify-between rounded-xl bg-[#0A2E1F] px-3 text-xs font-medium text-[#24D683]"
            >
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4" />
                Pago confirmado en Polygon
              </span>
              <span className="font-mono underline">
                {txHash.slice(0, 8)}...
              </span>
            </a>
          )}
        </section>

        {/* Verify signature + Push Opt-in */}
        <section className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={handleVerifyIdentity}
            disabled={busyAction !== null || !session?.inWallet}
            className="flex min-h-[46px] items-center justify-center gap-1.5 rounded-2xl border border-[#333333] bg-[#222222] px-3 text-xs font-semibold text-white disabled:text-[#71717B]"
          >
            <ShieldCheck className="h-4 w-4 text-[#24D683]" />
            {verifiedProof ? "Firmado ✓" : "Verificar firma"}
          </button>

          <button
            type="button"
            onClick={handleEnableNotifications}
            disabled={busyAction !== null || notifEnabled || !session?.inWallet}
            className="flex min-h-[46px] items-center justify-center gap-1.5 rounded-2xl border border-[#333333] bg-[#222222] px-3 text-xs font-semibold text-white disabled:text-[#71717B]"
          >
            <Bell className="h-4 w-4 text-[#89AEE5]" />
            {notifEnabled ? "Avisos activos" : "Activar avisos"}
          </button>
        </section>

        {/* Top Leaderboard Preview */}
        <section className="rounded-2xl border border-[#333333] bg-[#222222] p-4 space-y-2.5">
          <div className="flex items-center justify-between">
            <h2 className="inline-flex items-center gap-1.5 text-sm font-semibold text-white">
              <Trophy className="h-4 w-4 text-[#24D683]" />
              Top Incursiones
            </h2>
            <Link href="/#partidas-byte" className="text-xs text-[#24D683]">
              Ver todo
            </Link>
          </div>
          {runs.length === 0 ? (
            <p className="text-xs text-[#C1C1C1]">
              Todavía no hay puntajes cargados. Juega la primera incursión y guarda tu marca.
            </p>
          ) : (
            <ul className="divide-y divide-[#353434]">
              {runs.map((r) => (
                <li
                  key={r.id}
                  className="flex items-center justify-between py-2 text-xs"
                >
                  <div>
                    <span className="font-semibold text-white">{r.callsign}</span>
                    <span className="ml-2 text-[#8A9E96]">
                      P{r.max_floor_reached}/5 · {r.is_ai_agent ? "Byte IA" : "Humano"}
                    </span>
                  </div>
                  <span className="font-bold text-[#24D683] tabular-nums">
                    {r.score.toLocaleString()} pts
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
