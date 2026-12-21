import { useCallback, useEffect, useState } from "react";
import { AuthContext } from "./authState";
import {
  clearAuthStorage,
  getStoredToken,
  getStoredUser,
  setAuthStorage,
} from "../services/api";
import { authService } from "../services/authService";

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => getStoredUser());
  const [token, setToken] = useState(() => getStoredToken());
  const [initializing, setInitializing] = useState(() => Boolean(getStoredToken()));

  useEffect(() => {
    let active = true;
    async function verifySession() {
      const savedToken = getStoredToken();
      if (!savedToken) {
        if (active) setInitializing(false);
        return;
      }
      try {
        const res = await authService.me();
        if (active && res?.user) {
          setUser(res.user);
          const isLocal = Boolean(localStorage.getItem("swara_access_token"));
          setAuthStorage(savedToken, res.user, isLocal);
        }
      } catch {
        if (active) {
          clearAuthStorage();
          setUser(null);
          setToken("");
        }
      } finally {
        if (active) setInitializing(false);
      }
    }
    verifySession();
    return () => {
      active = false;
    };
  }, []);

  const persistLogin = useCallback((accessToken, nextUser, rememberMe = true) => {
    setAuthStorage(accessToken, nextUser, rememberMe);
    setToken(accessToken);
    setUser(nextUser);
  }, []);

  const refreshUser = useCallback(async () => {
    const res = await authService.me();
    if (res?.user) {
      setUser(res.user);
      const isLocal = Boolean(localStorage.getItem("swara_access_token"));
      setAuthStorage(getStoredToken(), res.user, isLocal);
    }
    return res?.user;
  }, []);

  const logout = useCallback(async () => {
    try {
      if (getStoredToken()) await authService.logout();
    } catch {
      // Ignore network errors during logout cleanup
    } finally {
      clearAuthStorage();
      setToken("");
      setUser(null);
    }
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        initializing,
        isAuthenticated: Boolean(token && user),
        persistLogin,
        refreshUser,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}


