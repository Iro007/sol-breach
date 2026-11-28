import assert from "node:assert/strict";

const BASE = process.env.TEST_BASE_URL || "http://127.0.0.1:3000";

async function jsonFetch(path: string, init?: RequestInit) {
  const res = await fetch(`${BASE}${path}`, init);
  const text = await res.text();
  let data: Record<string, unknown> = {};
  try {
    data = JSON.parse(text) as Record<string, unknown>;
  } catch {
    throw new Error(`Non-JSON response from ${path} (${res.status}): ${text}`);
  }
  return { status: res.status, headers: res.headers, data };
}

async function main() {
  console.log(`Testing Byte Arena contract against ${BASE}...`);

  // 1. Health check
  const health = await jsonFetch("/api/health");
  assert.equal(health.status, 200);
  assert.equal(health.data.ok, true);

  // 2. Start run
  const start = await jsonFetch("/api/byte/start", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ agentName: "E2EByteBot" }),
  });
  assert.equal(start.status, 201);
  const apiKey = start.data.apiKey as string;
  const runId = start.data.runId as string;
  assert.ok(apiKey && runId, "Expected apiKey and runId");

  const authHeaders = {
    "Content-Type": "application/json",
    Authorization: `Bearer ${apiKey}`,
  };

  // 3. Read state (must not leak apiKey, must be read-only)
  const s1 = await jsonFetch("/api/byte/state", { headers: authHeaders });
  assert.equal(s1.status, 200);
  assert.equal(s1.data.turn, 0);
  assert.equal("apiKey" in s1.data, false);
  assert.equal((s1.data.gridAscii as string[]).length, 5);

  // 4. Ability: scan_rugs
  const scan = await jsonFetch("/api/byte/ability", {
    method: "POST",
    headers: authHeaders,
    body: JSON.stringify({ kind: "scan_rugs" }),
  });
  assert.equal(scan.status, 200);
  assert.equal(scan.data.turn, 1);

  // 5. Move toward portal / survive / or reach floor_clear using simple greedy steps
  let current = scan.data;
  for (let i = 0; i < 25; i++) {
    if (current.phase !== "active") break;
    const player = current.player as { x: number; y: number };
    const portal = current.portal as { x: number; y: number };
    const sentinels = current.sentinels as Array<{ x: number; y: number }>;

    const dirs: Array<{ dir: string; dx: number; dy: number }> = [];
    if (portal.x > player.x) dirs.push({ dir: "right", dx: 1, dy: 0 });
    if (portal.y < player.y) dirs.push({ dir: "up", dx: 0, dy: -1 });
    if (portal.x < player.x) dirs.push({ dir: "left", dx: -1, dy: 0 });
    if (portal.y > player.y) dirs.push({ dir: "down", dx: 0, dy: 1 });

    // Prefer non-sentinel step toward portal, fallback to first candidate
    const chosen =
      dirs.find(
        (d) =>
          !sentinels.some(
            (s) => s.x === player.x + d.dx && s.y === player.y + d.dy
          )
      ) || dirs[0];

    const mv = await jsonFetch("/api/byte/move", {
      method: "POST",
      headers: authHeaders,
      body: JSON.stringify({ dir: chosen.dir }),
    });
    assert.equal(mv.status, 200);
    current = mv.data;
  }

  // If we hit floor_clear, test breach_deeper then retreat/extract
  if (current.phase === "floor_clear") {
    const deep = await jsonFetch("/api/byte/choose", {
      method: "POST",
      headers: authHeaders,
      body: JSON.stringify({ choice: "breach_deeper" }),
    });
    assert.equal(deep.status, 200);
    assert.equal(deep.data.floor, 2);
    assert.equal(deep.data.maxFloorReached, 2);
    current = deep.data;
  }

  // Ensure sticky finished state via retreat if still running
  if (current.phase !== "finished") {
    const ret = await jsonFetch("/api/byte/retreat", {
      method: "POST",
      headers: authHeaders,
    });
    assert.equal(ret.status, 200);
    current = ret.data;
  }

  assert.equal(current.phase, "finished");
  assert.ok(
    ["extracted", "cleared", "eliminated", "retreated"].includes(
      current.status as string
    )
  );

  // Sticky end: state still returns 200 after finishing (never 404!)
  const after = await jsonFetch("/api/byte/state", { headers: authHeaders });
  assert.equal(after.status, 200);
  assert.equal(after.data.status, current.status);

  // 6. Verify /watch/[runId] HTML + Byte iframe CSP headers
  const watchRes = await fetch(`${BASE}/watch/${runId}`);
  assert.equal(watchRes.status, 200);
  const contentType = watchRes.headers.get("content-type") || "";
  assert.match(contentType, /text\/html/i);

  const csp = watchRes.headers.get("content-security-policy") || "";
  assert.match(csp, /frame-ancestors/i);
  assert.match(csp, /https:\/\/app\.bytearena\.fun/i);

  const xfo = watchRes.headers.get("x-frame-options");
  assert.equal(xfo, null, "X-Frame-Options must NOT be set on /watch/[runId]");

  console.log("ALL BYTE ARENA E2E CHECKS PASSED!");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
