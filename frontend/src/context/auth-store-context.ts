import { createContext, use } from "react";

export type CanonicalRole =
  | "platform_admin"
  | "owner"
  | "manager"
  | "cashier"
  | "barista"
  | "waiter"
  | "accountant"
  | "inventory_manager";

export interface PlanCapabilities {
  effectivePlan: "starter" | "growth" | "pro";
  maxOutlets: number;
  maxStaff: number;
  auditLevel: "basic" | "standard" | "full";
  isReadOnly: boolean;
  features: {
    kds: boolean;
    tableManagement: boolean;
    inventory: boolean;
    multiOutlet: boolean;
    auditViewer: boolean;
    auditExport: boolean;
    supportAccessLog: boolean;
    tamperVerify: boolean;
  };
}

export interface AuthUser {
  slug: string;
  name: string;
  email?: string | null;
  role: string;
  canonicalRole?: CanonicalRole;
  assignedOutlet?: {
    slug: string;
    name: string;
  } | null;
}

export interface AuthTenant {
  slug: string;
  name: string;
  planId: string;
  status: string;
  capabilities?: PlanCapabilities;
}

export interface StoredDeviceState {
  deviceSlug: string | null;
  deviceKey: string | null;
}

export interface AuthState extends StoredDeviceState {
  isAuthenticated: boolean;
  authChecked: boolean;
  user: AuthUser | null;
  tenant: AuthTenant | null;
}

export interface AuthContextValue extends AuthState {
  setSession: (payload: { user: AuthUser; tenant: AuthTenant }) => void;
  setDevice: (deviceSlug: string, deviceKey: string) => void;
  clearDevice: () => void;
  logout: () => Promise<void>;
}

export const UNAUTHORIZED_EVENT = "brezza:unauthorized";

export const AuthContext = createContext<AuthContextValue | null>(null);

export function useAuth(): AuthContextValue {
  const context = use(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}
