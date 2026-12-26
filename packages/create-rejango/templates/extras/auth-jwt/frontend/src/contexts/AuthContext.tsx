import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { authApi } from "../api/auth";
import {
  onUnauthorized,
  refreshAccessToken,
  setAccessToken,
} from "../api/client";
import type { LoginCredentials, RegisterData, User } from "../types/auth";
import { AuthContext } from "./auth-context";

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const clearAuth = useCallback(() => {
    setAccessToken(null);
    setUser(null);
  }, []);

  useEffect(() => {
    onUnauthorized(clearAuth);
    return () => onUnauthorized(null);
  }, [clearAuth]);

  useEffect(() => {
    let active = true;

    async function bootstrap() {
      try {
        const token = await refreshAccessToken();
        if (!token) {
          if (active) clearAuth();
          return;
        }
        const currentUser = await authApi.me();
        if (active) setUser(currentUser);
      } catch {
        if (active) clearAuth();
      } finally {
        if (active) setIsLoading(false);
      }
    }

    void bootstrap();
    return () => {
      active = false;
    };
  }, [clearAuth]);

  const login = useCallback(async (credentials: LoginCredentials) => {
    const userData = await authApi.login(credentials);
    setUser(userData);
  }, []);

  const register = useCallback(async (data: RegisterData) => {
    const newUser = await authApi.register(data);
    setUser(newUser);
  }, []);

  const logout = useCallback(async () => {
    try {
      await authApi.logout();
    } catch {
      // Clear local auth state even if network request fails
    }
    clearAuth();
  }, [clearAuth]);

  const value = useMemo(
    () => ({
      user,
      isAuthenticated: Boolean(user),
      isLoading,
      login,
      register,
      logout,
    }),
    [user, isLoading, login, register, logout],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
