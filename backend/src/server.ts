import type { Server } from "node:http";
import { app } from "@/app.js";
import { env } from "@/config/env.js";
import { connectDb, disconnectDb } from "@/lib/dbConnect.js";
import { markServerShuttingDown, markServerStarted } from "@/routes/health.routes.js";

let server: Server | undefined;
let shuttingDown = false;

async function shutdown(signal: string): Promise<void> {
  if (shuttingDown) return;
  shuttingDown = true;
  markServerShuttingDown();
  console.log(`Received ${signal}; draining HTTP connections and database pool...`);

  const forceExitTimer = setTimeout(() => {
    console.error(`Graceful shutdown timed out after ${env.SHUTDOWN_TIMEOUT_MS}ms; forcing exit.`);
    process.exit(1);
  }, env.SHUTDOWN_TIMEOUT_MS);
  forceExitTimer.unref();

  try {
    if (server) {
      await new Promise<void>((resolve, reject) => {
        server!.close((err) => (err ? reject(err) : resolve()));
      });
    }
    await disconnectDb();
    clearTimeout(forceExitTimer);
    console.log("Graceful shutdown complete.");
    process.exit(0);
  } catch (err) {
    console.error("Error during graceful shutdown:", err);
    process.exit(1);
  }
}

try {
  await connectDb();
  console.log("Connected to PostgreSQL");
  server = app.listen(env.PORT, () => {
    markServerStarted();
    console.log(`Cafe POS API listening on port ${env.PORT}`);
  });

  process.on("SIGTERM", () => void shutdown("SIGTERM"));
  process.on("SIGINT", () => void shutdown("SIGINT"));
} catch (error) {
  console.error("Failed to connect to PostgreSQL; check DATABASE_URL in .env", error);
  await disconnectDb();
  process.exitCode = 1;
}
