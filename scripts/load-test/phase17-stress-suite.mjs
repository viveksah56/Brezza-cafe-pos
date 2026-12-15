#!/usr/bin/env node
/**
 * PHASE 17 — Production Stress, Load, Spike, Soak & Endpoint Latency Suite
 * Runs repeatable synthetic HTTP workloads against the local compiled Brezza API.
 * Never run against production without explicit authorization.
 */
import { performance } from "node:perf_hooks";
import os from "node:os";

const BASE_URL = process.env.API_BASE_URL ?? "http://localhost:8000";
const OWNER_EMAIL = process.env.TEST_OWNER_EMAIL ?? "owner@gmail.com";
const OWNER_PASSWORD = process.env.TEST_OWNER_PASSWORD ?? "password";

function percentile(sorted, p) {
  if (sorted.length === 0) return 0;
  const idx = Math.min(sorted.length - 1, Math.floor((p / 100) * sorted.length));
  return sorted[idx];
}

async function runPool({ name, concurrency, totalRequests, fn }) {
  const latencies = [];
  let ok = 0;
  let errors = 0;
  let rateLimited = 0;
  let totalBytes = 0;
  let issued = 0;

  const t0 = performance.now();
  async function worker() {
    while (true) {
      const idx = issued++;
      if (idx >= totalRequests) return;
      const reqStart = performance.now();
      try {
        const res = await fn(idx);
        const elapsed = performance.now() - reqStart;
        latencies.push(elapsed);
        totalBytes += res.bytes ?? 0;
        if (res.status === 429) {
          rateLimited++;
        } else if (res.status >= 200 && res.status < 400) {
          ok++;
        } else {
          errors++;
        }
      } catch {
        latencies.push(performance.now() - reqStart);
        errors++;
      }
    }
  }

  await Promise.all(Array.from({ length: concurrency }, () => worker()));
  const durationSec = (performance.now() - t0) / 1000;
  latencies.sort((a, b) => a - b);

  return {
    name,
    concurrency,
    totalRequests,
    durationSec: Number(durationSec.toFixed(2)),
    rps: Number((totalRequests / durationSec).toFixed(1)),
    ok,
    rateLimited,
    errors,
    errorRatePct: Number(((errors / totalRequests) * 100).toFixed(3)),
    avgBytes: Math.round(totalBytes / Math.max(1, totalRequests)),
    p50Ms: Number(percentile(latencies, 50).toFixed(2)),
    p90Ms: Number(percentile(latencies, 90).toFixed(2)),
    p95Ms: Number(percentile(latencies, 95).toFixed(2)),
    p99Ms: Number(percentile(latencies, 99).toFixed(2)),
  };
}

async function timedFetch(url, options = {}) {
  const res = await fetch(url, options);
  const text = await res.text();
  return { status: res.status, bytes: Buffer.byteLength(text, "utf8"), text };
}

async function authenticate() {
  const t0 = performance.now();
  const res = await fetch(`${BASE_URL}/api/v1/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email: OWNER_EMAIL, password: OWNER_PASSWORD }),
  });
  const elapsedMs = Number((performance.now() - t0).toFixed(2));
  if (!res.ok) {
    throw new Error(`Login failed (${res.status}): ${await res.text()}`);
  }
  const body = await res.json();
  const token = body?.data?.accessToken ?? body?.data?.tokens?.accessToken;
  const outletId =
    body?.data?.user?.outlets?.[0]?.outletId ??
    body?.data?.user?.defaultOutletId ??
    body?.data?.activeOutletId;
  return { token, outletId, loginMs: elapsedMs };
}

async function main() {
  console.log("=== PHASE 17 PERFORMANCE & STRESS SUITE ===");
  console.log(`Target: ${BASE_URL}`);
  console.log(`Host: ${os.cpus().length} CPUs (${os.cpus()[0]?.model}), ${(os.totalmem() / 1024 ** 3).toFixed(1)} GB RAM`);

  const auth = await authenticate();
  console.log(`Auth login (Argon2id verify + JWT issue): ${auth.loginMs} ms (outletId=${auth.outletId ?? "auto"})`);
  const headers = {
    Authorization: `Bearer ${auth.token}`,
    ...(auth.outletId ? { "x-outlet-id": auth.outletId } : {}),
  };

  const results = [];

  // 1. Per-endpoint latency baseline (50 reqs @ 10 concurrency each)
  const endpoints = [
    ["health_live", `${BASE_URL}/api/v1/health/live`, {}],
    ["health_ready", `${BASE_URL}/api/v1/health/ready`, {}],
    ["dashboard", `${BASE_URL}/api/v1/dashboard`, headers],
    ["outlets_list", `${BASE_URL}/api/v1/outlets`, headers],
    ["pos_orders", `${BASE_URL}/api/v1/pos/orders?page=1&limit=20`, headers],
    ["customers_list", `${BASE_URL}/api/v1/customers?page=1&limit=20`, headers],
    ["inventory_dashboard", `${BASE_URL}/api/v1/inventory/dashboard`, headers],
    ["finance_overview", `${BASE_URL}/api/v1/finance/overview`, headers],
  ];

  console.log("\n--- 1. PER-ENDPOINT BASELINE (50 reqs @ 10 conc) ---");
  for (const [name, url, hdrs] of endpoints) {
    const r = await runPool({
      name,
      concurrency: 10,
      totalRequests: 50,
      fn: () => timedFetch(url, { headers: hdrs }),
    });
    results.push(r);
  }

  // 2. Stepped Load & Stress Test on mixed authenticated read endpoints
  const readUrls = [
    `${BASE_URL}/api/v1/dashboard`,
    `${BASE_URL}/api/v1/outlets`,
    `${BASE_URL}/api/v1/customers?page=1&limit=20`,
    `${BASE_URL}/api/v1/finance/overview`,
  ];

  console.log("\n--- 2. STEPPED LOAD & STRESS (25 -> 50 -> 100 -> 200 conc) ---");
  for (const [label, conc, total] of [
    ["load_25c", 25, 250],
    ["load_50c", 50, 500],
    ["stress_100c", 100, 600],
    ["stress_200c", 200, 800],
  ]) {
    const r = await runPool({
      name: label,
      concurrency: conc,
      totalRequests: total,
      fn: (i) => timedFetch(readUrls[i % readUrls.length], { headers }),
    });
    results.push(r);
  }

  // 3. Spike & Recovery Test (10 -> 150 -> 10)
  console.log("\n--- 3. SPIKE & RECOVERY (10 -> 150 -> 10 conc) ---");
  for (const [label, conc, total] of [
    ["spike_pre_10c", 10, 50],
    ["spike_peak_150c", 150, 450],
    ["spike_recovery_10c", 10, 50],
  ]) {
    const r = await runPool({
      name: label,
      concurrency: conc,
      totalRequests: total,
      fn: (i) => timedFetch(readUrls[i % readUrls.length], { headers }),
    });
    results.push(r);
  }

  // 4. Short Soak Test (20 seconds @ 20 concurrency)
  console.log("\n--- 4. SHORT SOAK TEST (20s sustained @ 20 conc) ---");
  const soakLatencies = [];
  let soakOk = 0;
  let soakErr = 0;
  let soak429 = 0;
  const soakEnd = performance.now() + 20_000;
  const soakStart = performance.now();
  await Promise.all(
    Array.from({ length: 20 }, async (_, wIdx) => {
      let c = wIdx;
      while (performance.now() < soakEnd) {
        const s = performance.now();
        try {
          const res = await timedFetch(readUrls[c++ % readUrls.length], { headers });
          soakLatencies.push(performance.now() - s);
          if (res.status === 429) soak429++;
          else if (res.status >= 200 && res.status < 400) soakOk++;
          else soakErr++;
        } catch {
          soakLatencies.push(performance.now() - s);
          soakErr++;
        }
      }
    }),
  );
  const soakDurationSec = (performance.now() - soakStart) / 1000;
  soakLatencies.sort((a, b) => a - b);
  results.push({
    name: "soak_20s_20c",
    concurrency: 20,
    totalRequests: soakOk + soakErr + soak429,
    durationSec: Number(soakDurationSec.toFixed(2)),
    rps: Number(((soakOk + soakErr + soak429) / soakDurationSec).toFixed(1)),
    ok: soakOk,
    rateLimited: soak429,
    errors: soakErr,
    errorRatePct: Number(((soakErr / Math.max(1, soakOk + soakErr + soak429)) * 100).toFixed(3)),
    avgBytes: 0,
    p50Ms: Number(percentile(soakLatencies, 50).toFixed(2)),
    p90Ms: Number(percentile(soakLatencies, 90).toFixed(2)),
    p95Ms: Number(percentile(soakLatencies, 95).toFixed(2)),
    p99Ms: Number(percentile(soakLatencies, 99).toFixed(2)),
  });

  console.table(results);
}

main().catch((err) => {
  console.error("Benchmark failed:", err);
  process.exit(1);
});
