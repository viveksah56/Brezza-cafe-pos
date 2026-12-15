import { Router } from "express";
import { auditRouter } from "@/modules/audit/index.js";
import { authRouter } from "@/modules/auth/index.js";
import { customerRouter } from "@/modules/customer/routes/customer.routes.js";
import { deviceRouter } from "@/modules/device/index.js";
import { expenseRouter } from "@/modules/expense/routes/expense.routes.js";
import { cashierRouter } from "@/modules/cashier/index.js";
import { financeRouter } from "@/modules/finance/routes/finance.routes.js";
import { managerRouter } from "@/modules/manager/index.js";
import { loyaltyRouter } from "@/modules/loyalty/routes/loyalty.routes.js";
import { outletRouter } from "@/modules/outlet/index.js";
import { getDashboardHandler, posRouter } from "@/modules/order/index.js";
import { inventoryReportsRouter, inventoryRouter } from "@/modules/inventory/index.js";
import { menuRouter } from "@/modules/menu/index.js";
import { notificationsRouter } from "@/modules/notifications/routes/notifications.routes.js";
import { settingsRouter } from "@/modules/settings/routes/settings.routes.js";
import { operationsRouter } from "@/modules/operations/operations.routes.js";
import { printingRouter } from "@/modules/printing/printing.routes.js";
import { paymentRouter } from "@/modules/payment/index.js";
import { platformAdminRouter } from "@/modules/platform-admin/index.js";
import { platformRouter, subscriptionRouter } from "@/modules/subscription/index.js";
import { syncRouter } from "@/modules/sync/routes/sync.routes.js";
import { tenantRouter } from "@/modules/tenant/index.js";
import { waiterRouter } from "@/modules/waiter/index.js";
import { ROLE_GROUPS } from "@/modules/auth/constants/role-groups.constant.js";
import { requireAuth, requireRoles } from "@/middleware/auth.middleware.js";
import { healthRouter } from "@/routes/health.routes.js";

const routesConfig = Router();

routesConfig.use("/health", healthRouter);
routesConfig.use("/auth", authRouter);
routesConfig.get(
  "/dashboard",
  requireAuth,
  requireRoles(...ROLE_GROUPS.DASHBOARD_ACCESS),
  getDashboardHandler,
);
routesConfig.use("/tenant", tenantRouter);
routesConfig.use("/outlets", outletRouter);
routesConfig.use("/menu", menuRouter);
routesConfig.use("/inventory", inventoryRouter);
routesConfig.use("/reports", inventoryReportsRouter);
routesConfig.use("/pos", posRouter);
routesConfig.use("/devices", deviceRouter);
routesConfig.use("/audit", auditRouter);
routesConfig.use("/admin", platformAdminRouter);
routesConfig.use("/subscription", subscriptionRouter);
routesConfig.use("/platform", platformRouter);
routesConfig.use("/sync", syncRouter);
routesConfig.use("/customers", customerRouter);
routesConfig.use("/loyalty", loyaltyRouter);
routesConfig.use("/expenses", expenseRouter);
routesConfig.use("/finance", financeRouter);
routesConfig.use("/manager", managerRouter);
routesConfig.use("/cashier", cashierRouter);
routesConfig.use("/waiter", waiterRouter);
routesConfig.use("/notifications", notificationsRouter);
routesConfig.use("/settings", settingsRouter);
routesConfig.use("/", paymentRouter);
routesConfig.use("/", operationsRouter);
routesConfig.use("/", printingRouter);

export default routesConfig;
