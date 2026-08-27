import { createContext, useCallback, useContext, useEffect, useState } from "react";
import * as SecureStore from "expo-secure-store";
import * as api from "../api/client";

const USER_KEY = "aln_user";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [token, setTokenState] = useState(null);
  const [user, setUser] = useState(null);
  // SecureStore reads are async, so unlike the web version (synchronous
  // localStorage reads at useState-init time) we need an explicit hydration
  // phase before the app can decide whether to show the login gate.
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const storedToken = await api.getToken();
        const storedUser = await SecureStore.getItemAsync(USER_KEY);
        if (!cancelled) {
          setTokenState(storedToken || null);
          setUser(storedUser ? JSON.parse(storedUser) : null);
        }
      } catch {
        if (!cancelled) {
          setTokenState(null);
          setUser(null);
        }
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const persistUser = useCallback(async (nextUser) => {
    try {
      if (nextUser) await SecureStore.setItemAsync(USER_KEY, JSON.stringify(nextUser));
      else await SecureStore.deleteItemAsync(USER_KEY);
    } catch {
      // best-effort
    }
  }, []);

  const login = useCallback(
    async (email, password) => {
      const data = await api.login({ email, password });
      await api.setToken(data.token);
      await persistUser(data.user);
      setTokenState(data.token);
      setUser(data.user);
      return data.user;
    },
    [persistUser]
  );

  const signup = useCallback(
    async (email, password, name) => {
      const data = await api.signup({ email, password, name });
      await api.setToken(data.token);
      await persistUser(data.user);
      setTokenState(data.token);
      setUser(data.user);
      return data.user;
    },
    [persistUser]
  );

  const logout = useCallback(async () => {
    await api.setToken(null);
    await persistUser(null);
    setTokenState(null);
    setUser(null);
  }, [persistUser]);

  // Merge a partial/updated user object (e.g. after PATCH /auth/me) into
  // both in-memory state and persisted storage.
  const updateUser = useCallback(
    async (nextUser) => {
      setUser(nextUser);
      await persistUser(nextUser);
    },
    [persistUser]
  );

  // React to 401s from anywhere in the app (e.g. an expired token on a
  // background screen) by clearing session state so the layout guard redirects.
  useEffect(() => {
    api.setUnauthorizedHandler(() => {
      setTokenState(null);
      setUser(null);
    });
    return () => api.setUnauthorizedHandler(null);
  }, []);

  return (
    <AuthContext.Provider value={{ user, token, isLoading, login, signup, logout, updateUser }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within an AuthProvider");
  return ctx;
}
