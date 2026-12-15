import { Check, KeyRound, Minus, ShieldAlert } from "lucide-react";
import { Badge } from "@/components/ui/badge";

type CellKind = "allowed" | "pin" | "scoped" | "none";

interface MatrixCell {
  kind: CellKind;
  label: string;
}

interface MatrixRow {
  operation: string;
  requiresPinBadge?: boolean;
  owner: MatrixCell;
  manager: MatrixCell;
  cashier: MatrixCell;
  barista: MatrixCell;
  waiter: MatrixCell;
}

const ALLOWED: MatrixCell = { kind: "allowed", label: "Allowed" };
const PIN: MatrixCell = { kind: "pin", label: "Manager PIN" };
const NONE: MatrixCell = { kind: "none", label: "—" };

const MATRIX_ROWS: MatrixRow[] = [
  {
    operation: "Take Orders",
    owner: ALLOWED,
    manager: ALLOWED,
    cashier: ALLOWED,
    barista: NONE,
    waiter: ALLOWED,
  },
  {
    operation: "Accept Payment",
    owner: ALLOWED,
    manager: ALLOWED,
    cashier: ALLOWED,
    barista: NONE,
    waiter: NONE,
  },
  {
    operation: "Discount Above Limit (10%)",
    requiresPinBadge: true,
    owner: ALLOWED,
    manager: ALLOWED,
    cashier: PIN,
    barista: NONE,
    waiter: NONE,
  },
  {
    operation: "Void Before Payment",
    requiresPinBadge: true,
    owner: ALLOWED,
    manager: ALLOWED,
    cashier: PIN,
    barista: NONE,
    waiter: NONE,
  },
  {
    operation: "Refund After Payment",
    owner: ALLOWED,
    manager: ALLOWED,
    cashier: NONE,
    barista: NONE,
    waiter: NONE,
  },
  {
    operation: "Update KDS Status",
    owner: ALLOWED,
    manager: ALLOWED,
    cashier: ALLOWED,
    barista: ALLOWED,
    waiter: NONE,
  },
  {
    operation: "Open / Close Own Shift",
    owner: ALLOWED,
    manager: ALLOWED,
    cashier: ALLOWED,
    barista: NONE,
    waiter: NONE,
  },
  {
    operation: "Edit Menu & Prices",
    owner: ALLOWED,
    manager: ALLOWED,
    cashier: NONE,
    barista: NONE,
    waiter: NONE,
  },
  {
    operation: "Manage Stock & Wastage",
    owner: ALLOWED,
    manager: ALLOWED,
    cashier: NONE,
    barista: NONE,
    waiter: NONE,
  },
  {
    operation: "View Cost & Profit Reports",
    owner: ALLOWED,
    manager: { kind: "scoped", label: "Branch Only" },
    cashier: NONE,
    barista: NONE,
    waiter: NONE,
  },
  {
    operation: "Manage Staff & PINs",
    owner: ALLOWED,
    manager: { kind: "scoped", label: "View Only" },
    cashier: NONE,
    barista: NONE,
    waiter: NONE,
  },
];

function MatrixCellBadge({ cell }: { cell: MatrixCell }) {
  if (cell.kind === "allowed") {
    return (
      <Badge
        variant="secondary"
        className="gap-1 rounded-full bg-success-soft text-success-soft-foreground"
      >
        <Check className="size-3" aria-hidden="true" />
        <span>{cell.label}</span>
      </Badge>
    );
  }
  if (cell.kind === "pin") {
    return (
      <Badge
        variant="secondary"
        className="gap-1 rounded-full bg-warning-soft text-warning-soft-foreground"
      >
        <KeyRound className="size-3" aria-hidden="true" />
        <span>{cell.label}</span>
      </Badge>
    );
  }
  if (cell.kind === "scoped") {
    return (
      <Badge
        variant="secondary"
        className="rounded-full bg-primary-soft text-primary-ink"
      >
        {cell.label}
      </Badge>
    );
  }
  return (
    <span
      className="inline-flex items-center justify-center text-muted-foreground"
      aria-label="Not permitted"
    >
      <Minus className="size-3.5" aria-hidden="true" />
    </span>
  );
}

export function RolePermissionsMatrix() {
  return (
    <section className="space-y-4">
      <div className="flex flex-col gap-3 rounded-xl border border-border bg-card p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-title-lg text-foreground">
              POS Role Capabilities &amp; Manager PIN Overrides
            </h2>
            <Badge variant="outline" className="rounded-full">
              11 Core POS Capabilities
            </Badge>
          </div>
          <p className="text-body-sm text-muted-foreground">
            Operations marked with{" "}
            <span className="font-semibold text-warning-soft-foreground">
              Manager PIN
            </span>{" "}
            allow Cashiers to proceed only after a Manager or Owner enters their
            4-digit PIN. Enforced server-side via RBAC.
          </p>
        </div>
        <div className="flex items-center gap-2 rounded-full bg-muted px-3 py-1.5 text-label-sm text-muted-foreground">
          <ShieldAlert className="size-4 text-primary-ink" aria-hidden="true" />
          <span>Server-Enforced Policy</span>
        </div>
      </div>

      <div className="min-w-0 overflow-hidden rounded-xl border border-border bg-card">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[680px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-border bg-muted/50 text-label-sm font-semibold tracking-wide text-muted-foreground uppercase">
                <th className="whitespace-nowrap px-4 py-3">POS Operation</th>
                <th className="whitespace-nowrap px-3 py-3 text-center">Owner</th>
                <th className="whitespace-nowrap px-3 py-3 text-center">Manager</th>
                <th className="whitespace-nowrap px-3 py-3 text-center">Cashier</th>
                <th className="whitespace-nowrap px-3 py-3 text-center">Barista</th>
                <th className="whitespace-nowrap px-3 py-3 text-center">Waiter</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {MATRIX_ROWS.map((row) => (
                <tr key={row.operation} className="hover:bg-muted/30">
                  <td className="px-4 py-3 font-medium text-foreground">
                    <div className="flex flex-wrap items-center gap-2">
                      <span>{row.operation}</span>
                      {row.requiresPinBadge ? (
                        <Badge
                          variant="outline"
                          className="rounded-full text-[11px] text-muted-foreground"
                        >
                          PIN Override
                        </Badge>
                      ) : null}
                    </div>
                  </td>
                  <td className="px-3 py-3 text-center">
                    <MatrixCellBadge cell={row.owner} />
                  </td>
                  <td className="px-3 py-3 text-center">
                    <MatrixCellBadge cell={row.manager} />
                  </td>
                  <td className="px-3 py-3 text-center">
                    <MatrixCellBadge cell={row.cashier} />
                  </td>
                  <td className="px-3 py-3 text-center">
                    <MatrixCellBadge cell={row.barista} />
                  </td>
                  <td className="px-3 py-3 text-center">
                    <MatrixCellBadge cell={row.waiter} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}
