import { type ReactNode, useCallback, useEffect, useState } from "react";

import type { User } from "@/interfaces/user";
import { setAuthFailureHandler } from "@/services/apiClient";
import userService from "@/services/users";

import { AuthContext, type AuthContextType } from "./AuthContext";

interface AuthProviderProps {
  children: ReactNode;
}

// ========================================
// HELPERS
// ========================================

const getStoredUser = (): User | null => {
  const user = localStorage.getItem("user");

  if (!user) return null;

  try {
    return JSON.parse(user) as User;
  } catch {
    localStorage.removeItem("user");
    return null;
  }
};

const wait = (ms: number) =>
  new Promise<void>((resolve) => setTimeout(resolve, ms));

const getMeWithRetry = async (maxRetries = 2): Promise<User> => {
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      return await userService.getMe();
    } catch (error) {
      if (attempt === maxRetries) {
        throw error;
      }

      await wait(500 * (attempt + 1));
    }
  }

  throw new Error("Không thể lấy thông tin người dùng.");
};

// ========================================
// PROVIDER
// ========================================

export const AuthProvider = ({ children }: AuthProviderProps) => {
  const [token, setToken] = useState<string | null>(() =>
    localStorage.getItem("accessToken"),
  );

  const [user, setUser] = useState<User | null>(() => getStoredUser());

  const [isInitializing, setIsInitializing] = useState(() =>
    Boolean(localStorage.getItem("accessToken")),
  );

  const isSignedIn = Boolean(token && user);

  // ========================================
  // UPDATE USER
  // ========================================

  const updateUser = useCallback((updatedUser: User) => {
    localStorage.setItem("user", JSON.stringify(updatedUser));
    setUser(updatedUser);
  }, []);

  // ========================================
  // LOGOUT
  // ========================================

  const logout = useCallback(() => {
    localStorage.removeItem("accessToken");
    localStorage.removeItem("user");

    setToken(null);
    setUser(null);
    setIsInitializing(false);
  }, []);

  // ========================================
  // RESTORE SESSION
  // ========================================

  useEffect(() => {
    const storedToken = localStorage.getItem("accessToken");
    if (!storedToken) return;

    let cancelled = false;

    const restoreSession = async () => {
      try {
        const freshUser = await getMeWithRetry(2);

        if (cancelled) return;

        localStorage.setItem("user", JSON.stringify(freshUser));
        setUser(freshUser);
      } catch {
        if (cancelled) return;
      } finally {
        if (!cancelled) {
          setIsInitializing(false);
        }
      }
    };

    void restoreSession();

    return () => {
      cancelled = true;
    };
  }, []);

  // ========================================
  // LOGIN
  // ========================================

  const login = useCallback(
    async (accessToken: string) => {
      setIsInitializing(true);

      localStorage.setItem("accessToken", accessToken);
      localStorage.removeItem("user");

      setToken(accessToken);
      setUser(null);

      try {
        const signedInUser = await getMeWithRetry(2);

        localStorage.setItem("user", JSON.stringify(signedInUser));
        setUser(signedInUser);
      } catch {
        logout();
      } finally {
        setIsInitializing(false);
      }
    },
    [logout],
  );

  // ========================================
  // AUTH FAILURE HANDLER
  // ========================================

  useEffect(() => {
    return setAuthFailureHandler(logout);
  }, [logout]);

  // ========================================
  // CONTEXT VALUE
  // ========================================

  const value: AuthContextType = {
    user,
    token,
    isSignedIn,
    isInitializing,
    login,
    logout,
    updateUser,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};
