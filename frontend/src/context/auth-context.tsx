import { useQueryClient } from "@tanstack/react-query";
import {
  type ReactNode,
  useCallback,
  useEffect,
  useMemo,
  useReducer,
} from "react";
import { notify } from "@/lib/notifications/notification";
import {
  fetchCurrentSession,
  logoutSession,
} from "@/features/auth/api/auth.api";
import {
  AuthContext,
  type AuthContextValue,
  type AuthState,
  type AuthTenant,
  type AuthUser,
  type StoredDeviceState,
  UNAUTHORIZED_EVENT,
} from "./auth-store-context";

type AuthAction =
  | {
      type: "SET_SESSION";
      payload: { user: AuthUser; tenant: AuthTenant };
    }
  | { type: "LOGOUT" }
  | {
      type: "SET_DEVICE";
      payload: { deviceSlug: string; deviceKey: string };
    }
  | { type: "CLEAR_DEVICE" };

const DEVICE_STORAGE_KEY = "brezza-device-storage";
const DEVICE_STORAGE_VERSION = 1;

let cachedDevice: StoredDeviceState | null = null;

function readStoredDevice(): StoredDeviceState {
  if (cachedDevice) return cachedDevice;
  if (typeof window === "undefined") {
    return { deviceSlug: null, deviceKey: null };
  }

  try {
    const raw = window.localStorage.getItem(DEVICE_STORAGE_KEY);
    if (!raw) {
      cachedDevice = { deviceSlug: null, deviceKey: null };
      return cachedDevice;
    }
    const parsed = JSON.parse(raw) as Partial<StoredDeviceState> & {
      v?: number;
    };
    if (parsed.v && parsed.v !== DEVICE_STORAGE_VERSION) {
      window.localStorage.removeItem(DEVICE_STORAGE_KEY);
      cachedDevice = { deviceSlug: null, deviceKey: null };
      return cachedDevice;
    }
    cachedDevice = {
      deviceSlug: typeof parsed.deviceSlug === "string" ? parsed.deviceSlug : null,
      deviceKey: typeof parsed.deviceKey === "string" ? parsed.deviceKey : null,
    };
    return cachedDevice;
  } catch {
    cachedDevice = { deviceSlug: null, deviceKey: null };
    return cachedDevice;
  }
}

function writeStoredDevice(device: StoredDeviceState) {
  cachedDevice = device;
  if (typeof window === "undefined") return;
  try {
    if (!device.deviceSlug && !device.deviceKey) {
      window.localStorage.removeItem(DEVICE_STORAGE_KEY);
      return;
    }
    window.localStorage.setItem(
      DEVICE_STORAGE_KEY,
      JSON.stringify({ v: DEVICE_STORAGE_VERSION, ...device }),
    );
  } catch {
    // Ignore storage quota errors
  }
}

function authReducer(state: AuthState, action: AuthAction): AuthState {
  switch (action.type) {
    case "SET_SESSION":
      return {
        ...state,
        isAuthenticated: true,
        authChecked: true,
        user: action.payload.user,
        tenant: action.payload.tenant,
      };
    case "LOGOUT":
      return {
        ...state,
        isAuthenticated: false,
        authChecked: true,
        user: null,
        tenant: null,
      };
    case "SET_DEVICE":
      return {
        ...state,
        deviceSlug: action.payload.deviceSlug,
        deviceKey: action.payload.deviceKey,
      };
    case "CLEAR_DEVICE":
      return {
        ...state,
        deviceSlug: null,
        deviceKey: null,
      };
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const [state, dispatch] = useReducer(authReducer, undefined, () => {
    const device = readStoredDevice();
    return {
      isAuthenticated: false,
      authChecked: false,
      user: null,
      tenant: null,
      deviceSlug: device.deviceSlug,
      deviceKey: device.deviceKey,
    };
  });

  useEffect(() => {
    let active = true;

    fetchCurrentSession()
      .then((session) => {
        if (!active) return;
        dispatch({ type: "SET_SESSION", payload: session });
      })
      .catch(() => {
        if (!active) return;
        dispatch({ type: "LOGOUT" });
      });

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const handleUnauthorized = () => {
      dispatch({ type: "LOGOUT" });
      notify.error("Your session expired. Please sign in again.");
    };

    window.addEventListener(UNAUTHORIZED_EVENT, handleUnauthorized);
    return () => {
      window.removeEventListener(UNAUTHORIZED_EVENT, handleUnauthorized);
    };
  }, []);

  const setSession = useCallback(
    (payload: { user: AuthUser; tenant: AuthTenant }) => {
      queryClient.clear();
      dispatch({ type: "SET_SESSION", payload });
    },
    [queryClient],
  );

  const setDevice = useCallback((deviceSlug: string, deviceKey: string) => {
    writeStoredDevice({ deviceSlug, deviceKey });
    dispatch({ type: "SET_DEVICE", payload: { deviceSlug, deviceKey } });
  }, []);

  const clearDevice = useCallback(() => {
    writeStoredDevice({ deviceSlug: null, deviceKey: null });
    dispatch({ type: "CLEAR_DEVICE" });
  }, []);

  const logout = useCallback(async () => {
    await logoutSession().catch(() => {});
    queryClient.clear();
    dispatch({ type: "LOGOUT" });
  }, [queryClient]);

  const value = useMemo<AuthContextValue>(
    () => ({
      ...state,
      setSession,
      setDevice,
      clearDevice,
      logout,
    }),
    [state, setSession, setDevice, clearDevice, logout],
  );

  return <AuthContext value={value}>{children}</AuthContext>;
}
