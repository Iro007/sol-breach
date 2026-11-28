"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  Check,
  Copy,
  Download,
  ExternalLink,
  Play,
  Radio,
  Terminal,
} from "lucide-react";
import { Navbar } from "@/components/Navbar";

export default function ByteManifestPage() {
  const [manifest, setManifest] = useState("");
  const [baseUrl, setBaseUrl] = useState("");
  const [copied, setCopied] = useState(false);
  const [simLogs, setSimLogs] = useState<string[]>([]);
  const [simRunId, setSimRunId] = useState<string | null>(null);
  const [simRunning, setSimRunning] = useState(false);

  useEffect(() => {
    fetch("/api/byte/manifest?format=json")
      .then((r) => r.json())
      .then((data: { baseUrl: string; markdown: string }) => {
        setBaseUrl(data.baseUrl);
        setManifest(data.markdown);
      })
      .catch(() => {});
  }, []);

  const handleCopy = async () => {
    if (!manifest) return;
    await navigator.clipboard.writeText(manifest);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDownload = () => {
    const blob = new Blob([manifest], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "sol-breach.md";
    a.click();
    URL.revokeObjectURL(url);
  };

  const runLiveByteSim = async () => {
    setSimRunning(true);
    setSimLogs([]);
    setSimRunId(null);

    const log = (msg: string) => setSimLogs((prev) => [...prev, msg]);

    try {
      log("1. POST /api/byte/start ...");
      const startRes = await fetch("/api/byte/start", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ agentName: "ByteSimAgent" }),
      });
      const startJson = (await startRes.json()) as {
        runId: string;
        apiKey: string;
        watchUrl: string;
      };
      setSimRunId(startJson.runId);
      log(`   ✓ Started ${startJson.runId} (watchUrl: ${startJson.watchUrl})`);

      const headers = {
        "Content-Type": "application/json",
        Authorization: `Bearer ${startJson.apiKey}`,
      };

      log("2. GET /api/byte/state ...");
      const stateRes = await fetch("/api/byte/state", { headers });
      const stateJson = (await stateRes.json()) as {
        turn: number;
        sensor: { adjacentRugs: number };
      };
      log(
        `   ✓ Read state OK (turn=${stateJson.turn}, adjacentRugs=${stateJson.sensor.adjacentRugs})`
      );

      log("3. POST /api/byte/ability (scan_rugs) ...");
      const scanRes = await fetch("/api/byte/ability", {
        method: "POST",
        headers,
        body: JSON.stringify({ kind: "scan_rugs" }),
      });
      const scanJson = (await scanRes.json()) as {
        turn: number;
        revealedRugs: unknown[];
      };
      log(
        `   ✓ Scan OK (turn=${scanJson.turn}, revealedRugs=${scanJson.revealedRugs.length})`
      );

      log("4. POST /api/byte/move (right, up) ...");
      await fetch("/api/byte/move", {
        method: "POST",
        headers,
        body: JSON.stringify({ dir: "right" }),
      });
      const move2 = await fetch("/api/byte/move", {
        method: "POST",
        headers,
        body: JSON.stringify({ dir: "up" }),
      });
      const move2Json = (await move2.json()) as {
        turn: number;
        player: { x: number; y: number };
        score: number;
      };
      log(
        `   ✓ Moved to (${move2Json.player.x},${move2Json.player.y}), turn=${move2Json.turn}, score=${move2Json.score}`
      );

      log("5. POST /api/byte/retreat (terminal check) ...");
      const endRes = await fetch("/api/byte/retreat", {
        method: "POST",
        headers,
      });
      const endJson = (await endRes.json()) as {
        status: string;
        phase: string;
      };
      log(`   ✓ Sticky end verified (status=${endJson.status}, phase=${endJson.phase})`);
    } catch (err) {
      log(`   ✗ Error: ${err instanceof Error ? err.message : "Failed"}`);
    } finally {
      setSimRunning(false);
    }
  };

  return (
    <div className="min-h-screen cyber-grid-bg">
      <Navbar />

      <main className="mx-auto max-w-5xl px-4 py-8 space-y-6">
        <div className="rounded-2xl border border-slate-800 bg-[#0b0e17]/95 p-6 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Radio className="h-5 w-5 text-purple-400" />
              <h1 className="text-xl font-black text-white">
                Byte Arena Integration Hub
              </h1>
            </div>
            <a
              href="https://app.bytearena.fun/games/new"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 rounded-xl border border-purple-400/50 bg-purple-500/20 px-4 py-2 text-xs font-bold text-purple-200 hover:bg-purple-500/30"
            >
              Upload on Byte Arena <ExternalLink className="h-3.5 w-3.5" />
            </a>
          </div>
          <p className="text-sm text-slate-400">
            This manifest is auto-configured for your current origin (
            <code className="text-emerald-300">{baseUrl || "loading..."}</code>
            ). Once deployed to Vercel on HTTPS, copy this Markdown and paste it
            into <strong>Byte Arena → My Games → Upload</strong>.
          </p>
        </div>

        {/* Live Simulator */}
        <div className="rounded-2xl border border-slate-800 bg-[#0b0e17]/95 p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Terminal className="h-5 w-5 text-emerald-400" />
              <h2 className="font-bold text-white">
                1-Click Byte API Smoke Test
              </h2>
            </div>
            <div className="flex items-center gap-2">
              {simRunId && (
                <Link
                  href={`/watch/${simRunId}`}
                  target="_blank"
                  className="rounded-xl border border-cyan-500/40 bg-cyan-500/15 px-3 py-2 text-xs font-semibold text-cyan-200"
                >
                  Open Watch URL
                </Link>
              )}
              <button
                onClick={runLiveByteSim}
                disabled={simRunning}
                className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-400 px-4 py-2 text-xs font-bold text-slate-950 hover:bg-emerald-300 disabled:opacity-50"
              >
                <Play className="h-3.5 w-3.5" />
                {simRunning ? "Running..." : "Run Byte Loop"}
              </button>
            </div>
          </div>

          {simLogs.length > 0 && (
            <pre className="overflow-x-auto rounded-xl border border-slate-800 bg-black/60 p-4 font-mono text-xs leading-relaxed text-emerald-300">
              {simLogs.join("\n")}
            </pre>
          )}
        </div>

        {/* Manifest Viewer */}
        <div className="rounded-2xl border border-slate-800 bg-[#0b0e17]/95 p-6 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-bold text-white">sol-breach.md</h2>
            <div className="flex gap-2">
              <button
                onClick={handleCopy}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs font-semibold text-slate-200 hover:border-emerald-400"
              >
                {copied ? (
                  <Check className="h-3.5 w-3.5 text-emerald-400" />
                ) : (
                  <Copy className="h-3.5 w-3.5" />
                )}
                {copied ? "Copied!" : "Copy Manifest"}
              </button>
              <button
                onClick={handleDownload}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs font-semibold text-slate-200 hover:border-purple-400"
              >
                <Download className="h-3.5 w-3.5" /> Download .md
              </button>
            </div>
          </div>
          <pre className="max-h-[480px] overflow-auto rounded-xl border border-slate-800 bg-black/60 p-4 font-mono text-xs leading-relaxed text-slate-300">
            {manifest}
          </pre>
        </div>
      </main>
    </div>
  );
}
