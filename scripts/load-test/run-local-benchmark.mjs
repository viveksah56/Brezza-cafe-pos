#!/usr/bin/env node
/**
 * Local Node.js HTTP performance benchmark for ChiyaPOS API.
 * Used when k6 is unavailable on the local host; measures p50/p95/p99 latency and error rate.
 * Usage: API_BASE_URL=http://localhost:8000/api/v1 CONCURRENCY=20 REQUESTS=200 node scripts/load-test/run-local-benchmark.mjs
 */

const BASE_URL = process.env.API_BASE_URL || "http://localhost:8000/api/v1";
const CONCURRENCY = Number(process.env.CONCURRENCY || 20);
const REQUESTS = Number(process.env.REQUESTS || 200);

function percentile(sorted, p) {
  if (sorted.length === 0) return 0;
  const idx = Math.min(sorted.length - 1, Math.ceil((p / 100) * sorted.length) - 1);
  return Number(sorted[idx].toFixed(2));
}

async function benchEndpoint(name, path, headers = {}) {
  const latencies = [];
  let failures = 0;
  let completed = 0;

  async function worker() {
    while (true) {
      const i = completed++;
      if (i >= REQUESTS) break;
      const start = performance.now();
      try {
        const res = await fetch(`${BASE_URL}${path}`, { headers });
        await res.arrayBuffer();
        const elapsed = performance.now() - start;
        latencies.push(elapsed);
        if (!res.ok) failures++;
      } catch {
        failures++;
      }
    }
  }

  const startedAt = performance.now();
  await Promise.all(Array.from({ length: CONCURRENCY }, () => worker()));
  const totalMs = performance.now() - startedAt;
  latencies.sort((a, b) => a - b);

  return {
    endpoint: name,
    requests: REQUESTS,
    concurrency: CONCURRENCY,
    failures,
    errorRatePct: Number(((failures / REQUESTS) * 100).toFixed(2)),
    rps: Number((REQUESTS / (totalMs / 1000)).toFixed(1)),
    p50Ms: percentile(latencies, 50),
    p95Ms: percentile(latencies, 95),
    p99Ms: percentile(latencies, 99),
  };
}

async function main() {
  const results = [];
  results.push(await benchEndpoint("health_live", "/health/live"));
  results.push(await benchEndpoint("health_ready", "/health/ready"));

  // Attempt login with optional credentials to benchmark authenticated reads
  const email = process.env.BENCH_EMAIL;
  const password = process.env.BENCH_PASSWORD;
  if (email && password) {
    const loginRes = await fetch(`${BASE_URL}/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password }),
    });
    if (loginRes.ok) {
      const json = await loginRes.json();
      const token = json?.data?.accessToken;
      if (token) {
        const authHeaders = { Authorization: `Bearer ${token}` };
        results.push(await benchEndpoint("menu_items", "/menu/items", authHeaders));
        results.push(await benchEndpoint("dashboard", "/dashboard", authHeaders));
      }
    }
  }

  console.log(JSON.stringify({ baseUrl: BASE_URL, timestamp: new Date().toISOString(), results }, null, 2));

  const anyFailed = results.some((r) => r.errorRatePct > 1);
  if (anyFailed) process.exit(1);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
