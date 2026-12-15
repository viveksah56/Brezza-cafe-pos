import assert from "node:assert/strict";
import test from "node:test";
import {
  buildEscPosBuffer,
  ESCPOS_COMMANDS,
  EscPosBridgeAdapter,
} from "../../src/modules/printing/adapters/escpos.adapter.js";
import { resolveKitchenStationRouting } from "../../src/modules/printing/routing/station-routing.service.js";
import {
  PrinterConnectionType,
  PrinterType,
  PrintPaperSize,
  type AuthorizedPrinter,
} from "../../src/modules/printing/printing.types.js";

test("BREZZA-PRINTING-001: generates ESC/POS bytes, gates cash drawer on reprints, and resolves KOT station routing", async () => {
  const originalBytes = buildEscPosBuffer({
    documentType: "receipt",
    documentRef: "RCP-ORD-000128",
    isReprint: false,
    openCashDrawer: true,
    lines: ["Cappuccino x2  NPR 440.00"],
    totalLine: "TOTAL: NPR 440.00",
  });
  assert.ok(originalBytes.includes(ESCPOS_COMMANDS.INIT));
  assert.ok(originalBytes.includes(ESCPOS_COMMANDS.FEED_AND_CUT));
  assert.ok(originalBytes.includes(ESCPOS_COMMANDS.CASH_DRAWER_PULSE));

  // Reprints must NEVER trigger the cash drawer pulse
  const reprintBytes = buildEscPosBuffer({
    documentType: "receipt",
    documentRef: "RCP-ORD-000128",
    isReprint: true,
    openCashDrawer: true,
    lines: ["Cappuccino x2  NPR 440.00"],
    totalLine: "TOTAL: NPR 440.00",
  });
  assert.ok(reprintBytes.toString("utf8").includes("(COPY)"));
  assert.ok(!reprintBytes.includes(ESCPOS_COMMANDS.CASH_DRAWER_PULSE));

  // Adapter checks enabled/disabled state
  const adapter = new EscPosBridgeAdapter();
  const disabledPrinter: AuthorizedPrinter = {
    printerId: "prt-1",
    tenantId: "t-1",
    outletId: "o-1",
    name: "Counter 80mm",
    type: PrinterType.RECEIPT,
    connectionType: PrinterConnectionType.ESCPOS_BRIDGE,
    paperSize: PrintPaperSize.THERMAL_80MM,
    enabled: false,
    isDefault: true,
  };
  const disabledResult = await adapter.submit(
    disabledPrinter,
    { documentType: "receipt", documentRef: "RCP-1", isReprint: false, lines: ["Item"] },
    "att-1",
  );
  assert.equal(disabledResult.status, "unavailable");

  // KOT station routing precedence: product override -> category -> fallback -> unassigned
  const routes = resolveKitchenStationRouting(
    [
      { orderItemId: "i1", productId: "p-espresso", categoryId: "cat-coffee", name: "Espresso", quantity: 1 },
      { orderItemId: "i2", productId: "p-momo", categoryId: "cat-food", name: "Momo", quantity: 2 },
      { orderItemId: "i3", productId: "p-water", categoryId: "cat-other", name: "Water", quantity: 1 },
    ],
    [
      { stationId: "st-barista", stationName: "Barista Bar", printerId: "prt-bar", productIds: ["p-espresso"] },
      { stationId: "st-kitchen", stationName: "Hot Kitchen", printerId: "prt-kit", categoryIds: ["cat-food"] },
      { stationId: "st-fallback", stationName: "Main Counter", printerId: "prt-main", isOutletFallback: true },
    ],
  );
  assert.equal(routes.length, 3);
  assert.equal(routes.find((r) => r.stationId === "st-barista")?.items.length, 1);
  assert.equal(routes.find((r) => r.stationId === "st-kitchen")?.items.length, 1);
  assert.equal(routes.find((r) => r.stationId === "st-fallback")?.items.length, 1);
});
