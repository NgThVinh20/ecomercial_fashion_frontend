"use client";

// Trạng thái đăng nhập dùng chung cho toàn trang.
// Mở trang lần đầu: dùng refresh token trong cookie để lấy access token mới, rồi hỏi /auth/me.
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { getMe, loginSession, logoutSession, type User } from "@/lib/api/auth";
import { getAccessToken, onSessionChange, refreshSession } from "@/lib/api/client";

type AuthStatus = "loading" | "authenticated" | "anonymous";

type AuthContextValue = {
  status: AuthStatus;
  user: User | null;
  /** Vừa chủ động đăng xuất (trang cần đăng nhập không chuyển sang trang đăng nhập) */
  loggedOut: boolean;
  login: (email: string, password: string, remember?: boolean) => Promise<User>;
  logout: () => Promise<void>;
  /** Làm mới token rồi tải lại thông tin (vd sau khi shop được duyệt, role đổi sang SELLER) */
  reload: () => Promise<User | null>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [status, setStatus] = useState<AuthStatus>("loading");
  const [user, setUser] = useState<User | null>(null);
  const [loggedOut, setLoggedOut] = useState(false);
  const queryClient = useQueryClient();

  const loadUser = useCallback(async () => {
    try {
      const me = await getMe();
      setUser(me);
      setStatus("authenticated");
      return me;
    } catch {
      setUser(null);
      setStatus("anonymous");
      return null;
    }
  }, []);

  const reload = useCallback(async () => {
    const token = await refreshSession();
    if (!token) {
      setUser(null);
      setStatus("anonymous");
      return null;
    }
    return loadUser();
  }, [loadUser]);

  // Khôi phục phiên khi mở trang
  useEffect(() => {
    let cancelled = false;
    refreshSession().then((token) => {
      if (cancelled) return;
      if (token) return loadUser();
      setUser(null);
      setStatus("anonymous");
    });
    return () => {
      cancelled = true;
    };
  }, [loadUser]);

  // Làm mới token thất bại giữa chừng (phiên hết hạn / bị đăng xuất ở tab khác) → coi như chưa đăng nhập
  useEffect(
    () =>
      onSessionChange(() => {
        if (!getAccessToken()) {
          setUser(null);
          setStatus("anonymous");
        }
      }),
    [],
  );

  const login = useCallback(
    async (email: string, password: string, remember = true) => {
      await loginSession(email, password, remember);
      setLoggedOut(false);
      queryClient.clear(); // bỏ dữ liệu của phiên trước (nếu có)
      const me = await loadUser();
      if (!me) throw new Error("Không tải được thông tin tài khoản");
      return me;
    },
    [loadUser, queryClient],
  );

  const logout = useCallback(async () => {
    await logoutSession();
    queryClient.clear();
    setLoggedOut(true);
    setUser(null);
    setStatus("anonymous");
  }, [queryClient]);

  const value = useMemo(
    () => ({ status, user, loggedOut, login, logout, reload }),
    [status, user, loggedOut, login, logout, reload],
  );
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth phải dùng bên trong <AuthProvider>");
  return ctx;
}
