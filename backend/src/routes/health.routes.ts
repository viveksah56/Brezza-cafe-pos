import { Router } from "express";
import { env } from "@/config/env.js";
import { checkDbReadiness } from "@/lib/dbConnect.js";

export const healthRouter = Router();

let isShuttingDown = false;
let isStarted = false;

export function markServerShuttingDown(): void {
  isShuttingDown = true;
}

export function markServerStarted(): void {
  isStarted = true;
}

healthRouter.get("/", (_req, res) => {
  res.status(200).json({
    status: "ok",
    version: env.APP_VERSION,
    uptimeSeconds: Math.floor(process.uptime()),
  });
});

healthRouter.get("/live", (_req, res) => {
  res.status(200).json({
    status: "alive",
    version: env.APP_VERSION,
    uptimeSeconds: Math.floor(process.uptime()),
  });
});

healthRouter.get("/startup", (_req, res) => {
  if (!isStarted || isShuttingDown) {
    res.status(503).json({
      status: isShuttingDown ? "draining" : "starting",
      version: env.APP_VERSION,
    });
    return;
  }
  res.status(200).json({
    status: "started",
    version: env.APP_VERSION,
    uptimeSeconds: Math.floor(process.uptime()),
  });
});

healthRouter.get("/ready", async (_req, res) => {
  if (isShuttingDown) {
    res.status(503).json({
      status: "draining",
      checks: { database: "skipped" },
    });
    return;
  }
  try {
    const db = await checkDbReadiness(2000);
    res.status(200).json({
      status: "ready",
      version: env.APP_VERSION,
      checks: {
        database: { status: "up", latencyMs: db.latencyMs },
      },
    });
  } catch (err) {
    res.status(503).json({
      status: "not_ready",
      checks: {
        database: {
          status: "down",
          error:
            env.NODE_ENV === "production"
              ? "Database unavailable"
              : err instanceof Error
                ? err.message
                : "Database check failed",
        },
      },
    });
  }
});
