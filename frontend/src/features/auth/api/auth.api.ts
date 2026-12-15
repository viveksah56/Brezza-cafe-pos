import type { AuthTenant, AuthUser } from "@/context";
import { httpClient } from "@/lib/api/http-client";

interface AuthResponse {
  success: boolean;
  data: {
    user: AuthUser;
    tenant: AuthTenant;
  };
}

interface MeResponse {
  success: boolean;
  data: AuthUser & {
    tenant: AuthTenant;
  };
}

export async function loginWithPassword(payload: {
  email: string;
  password: string;
  rememberMe?: boolean;
}) {
  const res = await httpClient.post<AuthResponse>("/auth/login", payload);
  return res.data.data;
}

export async function loginWithPin(payload: {
  userSlug: string;
  deviceSlug: string;
  pin: string;
  rememberMe?: boolean;
}) {
  const res = await httpClient.post<AuthResponse>("/auth/pin-login", payload);
  return res.data.data;
}

export async function fetchCurrentSession() {
  const res = await httpClient.get<MeResponse>("/auth/me");
  const { tenant, ...user } = res.data.data;
  return { user, tenant };
}

export async function logoutSession() {
  await httpClient.post("/auth/logout", {});
}

export async function registerTenant(payload: {
  businessName: string;
  ownerName: string;
  email: string;
  phone?: string;
  password: string;
  outletName: string;
  outletAddress?: string;
  panVatNo?: string;
}) {
  const res = await httpClient.post<AuthResponse>("/auth/register", payload);
  return res.data.data;
}

export async function requestPasswordReset(payload: { email: string }) {
  const res = await httpClient.post<{
    success: boolean;
    data: { message: string; devResetToken?: string };
  }>("/auth/forgot-password", payload);
  return res.data.data;
}

export async function resetPassword(payload: {
  token: string;
  newPassword: string;
}) {
  const res = await httpClient.post<{
    success: boolean;
    data: { message: string };
  }>("/auth/reset-password", payload);
  return res.data.data;
}
