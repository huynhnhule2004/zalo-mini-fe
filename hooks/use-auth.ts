"use client";

import * as React from "react";
import {
  useState,
  useEffect,
  useCallback,
  createContext,
  useContext,
  type ReactNode,
} from "react";
import { useRouter } from "next/navigation";
import {
  authAPI,
  setTokens,
  clearTokens,
  getAccessToken,
  getRefreshToken,
  User,
} from "@/lib/api";

interface AuthContextType {
  user: User | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  refreshToken: () => Promise<boolean>;
  ensureAuthenticated: () => void;
  updateUser: (user: User) => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

interface AuthProviderProps {
  children: ReactNode;
}

export function AuthProvider({ children }: AuthProviderProps) {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  // Định nghĩa refreshToken trước
  const refreshToken = useCallback(async (): Promise<boolean> => {
    const refresh_token = getRefreshToken();

    if (!refresh_token) {
      return false;
    }

    try {
      const { data } = await authAPI.refresh(refresh_token);

      setTokens(data.access_token, data.refresh_token);

      const profileResponse = await authAPI.getProfile();
      setUser(profileResponse.data.user);

      return true;
    } catch (error) {
      console.error("Token refresh failed:", error);
      clearTokens();
      setUser(null);
      return false;
    }
  }, []); // Phụ thuộc rỗng

  // Bọc initializeAuth bằng useCallback
  const initializeAuth = useCallback(async () => {
    const token = getAccessToken();

    if (!token) {
      setLoading(false);
      return;
    }

    try {
      const { data } = await authAPI.getProfile();
      setUser(data.user);
    } catch (error: any) {
      console.error("Failed to get profile:", error);

      // Thử làm mới token nếu getProfile thất bại
      const refreshed = await refreshToken();

      if (!refreshed) {
        clearTokens();
        setUser(null);
      }
    } finally {
      setLoading(false);
    }
  }, [refreshToken]); // Phụ thuộc vào refreshToken

  // useEffect chuẩn, chỉ chạy 1 lần khi mount
  useEffect(() => {
    initializeAuth();
  }, [initializeAuth]);

  const login = useCallback(
    async (email: string, password: string) => {
      setLoading(true);

      try {
        const { data } = await authAPI.login({ email, password });

        setTokens(data.access_token, data.refresh_token);

        const profileResponse = await authAPI.getProfile();
        setUser(profileResponse.data.user);

        router.push("/");
      } catch (error: any) {
        console.error("Login failed:", error);
        throw error;
      } finally {
        setLoading(false);
      }
    },
    [router]
  );

  const logout = useCallback(async () => {
    setLoading(true);

    try {
      await authAPI.logout();
    } catch (error) {
      console.error("Logout error:", error);
    } finally {
      clearTokens();
      setUser(null);
      setLoading(false);
      router.push("/login");
    }
  }, [router]);

  const ensureAuthenticated = useCallback(() => {
    const token = getAccessToken();

    if (!token || !user) {
      router.push("/login");
    }
  }, [user, router]);

  const updateUser = useCallback((updatedUser: User) => {
    setUser(updatedUser);
  }, []);

  const contextValue: AuthContextType = {
    user,
    loading,
    login,
    logout,
    refreshToken,
    ensureAuthenticated,
    updateUser,
  };

  // Replace JSX with createElement to avoid TSX parse in .ts files
  return React.createElement(AuthContext.Provider, { value: contextValue }, children);
}

export function useAuth() {
  const context = useContext(AuthContext);

  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider");
  }

  return context;
}