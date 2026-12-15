import type { NextFunction, Request, Response } from "express";
import type { AuthContext } from "@/middleware/auth.middleware.js";
import * as syncService from "../services/sync.service.js";

function getAuth(res: Response): AuthContext {
  return res.locals.auth as AuthContext;
}

export async function issueOfflineLeaseHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const data = await syncService.issueOfflineLease(
      getAuth(res),
      String(req.params.id),
      req.body,
    );
    res.status(201).json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

export async function getSyncBootstrapHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const outletId = typeof req.query.outletId === "string" ? req.query.outletId : undefined;
    const data = await syncService.getSyncBootstrap(getAuth(res), outletId);
    res.status(200).json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

export async function pushSyncEventsHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const data = await syncService.pushSyncEvents(getAuth(res), req.body.events);
    res.status(200).json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

export async function pullSyncChangesHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const since = typeof req.query.since === "string" ? req.query.since : undefined;
    const limit = typeof req.query.limit === "string" ? Number(req.query.limit) : 50;
    const data = await syncService.pullSyncChanges(getAuth(res), since, limit);
    res.status(200).json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

export async function recordHeartbeatHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const data = await syncService.recordDeviceHeartbeat(getAuth(res), req.body);
    res.status(200).json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

export async function getSyncStatusHandler(_req: Request, res: Response, next: NextFunction) {
  try {
    const data = await syncService.getSyncStatus(getAuth(res));
    res.status(200).json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

export async function listSyncConflictsHandler(_req: Request, res: Response, next: NextFunction) {
  try {
    const data = await syncService.listSyncConflicts(getAuth(res));
    res.status(200).json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

export async function resolveSyncConflictHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const data = await syncService.resolveSyncConflict(
      getAuth(res),
      String(req.params.id),
      req.body,
    );
    res.status(200).json({ success: true, data });
  } catch (err) {
    next(err);
  }
}
