import { Router } from "express";
import { requireAuth, requireRoles } from "@/middleware/auth.middleware.js";
import { requireActiveTenantWrite } from "@/middleware/plan-guard.middleware.js";
import { validateRequest } from "@/middleware/validate.middleware.js";
import { SYNC_ROLES } from "../constants/sync-roles.constant.js";
import {
  getSyncBootstrapHandler,
  getSyncStatusHandler,
  issueOfflineLeaseHandler,
  listSyncConflictsHandler,
  pullSyncChangesHandler,
  pushSyncEventsHandler,
  recordHeartbeatHandler,
  resolveSyncConflictHandler,
} from "../controller/sync.controller.js";
import {
  idParamSchema,
  issueOfflineLeaseSchema,
  resolveConflictSchema,
  syncHeartbeatSchema,
  syncPullQuerySchema,
  syncPushSchema,
} from "../schema/sync.schema.js";

export const syncRouter = Router();
syncRouter.use(requireAuth);

syncRouter.post(
  "/devices/:id/offline-lease",
  requireRoles(...SYNC_ROLES.DEVICE_SYNC),
  validateRequest({ params: idParamSchema, body: issueOfflineLeaseSchema }),
  issueOfflineLeaseHandler,
);

syncRouter.get(
  "/bootstrap",
  requireRoles(...SYNC_ROLES.DEVICE_SYNC),
  getSyncBootstrapHandler,
);

syncRouter.post(
  "/push",
  requireRoles(...SYNC_ROLES.DEVICE_SYNC),
  validateRequest({ body: syncPushSchema }),
  pushSyncEventsHandler,
);

syncRouter.get(
  "/pull",
  requireRoles(...SYNC_ROLES.DEVICE_SYNC),
  validateRequest({ query: syncPullQuerySchema }),
  pullSyncChangesHandler,
);

syncRouter.post(
  "/heartbeat",
  requireRoles(...SYNC_ROLES.DEVICE_SYNC),
  validateRequest({ body: syncHeartbeatSchema }),
  recordHeartbeatHandler,
);

syncRouter.get(
  "/status",
  requireRoles(...SYNC_ROLES.STATUS_READ),
  getSyncStatusHandler,
);

syncRouter.get(
  "/conflicts",
  requireRoles(...SYNC_ROLES.STATUS_READ),
  listSyncConflictsHandler,
);

syncRouter.post(
  "/conflicts/:id/resolve",
  requireActiveTenantWrite(),
  requireRoles(...SYNC_ROLES.CONFLICT_RESOLVE),
  validateRequest({ params: idParamSchema, body: resolveConflictSchema }),
  resolveSyncConflictHandler,
);
