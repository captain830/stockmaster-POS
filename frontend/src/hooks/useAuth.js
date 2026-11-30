import { useAuthStore } from "../store/authStore.js";
import { authApi } from "../services/authApi.js";

export function useAuth() {
  const { user, accessToken, setSession, setUser, clear } = useAuthStore();

  const login = async (credentials) => {
    const data = await authApi.login(credentials);
    setSession(data);
    // Always refresh to get the nested business data (name, logo, etc.)
    try {
      const me = await authApi.me();
      setUser(me.user);
    } catch {
      // Non-fatal — tokens are set, we'll rehydrate on next refresh
    }
    return data;
  };

  const register = async (payload) => {
    const data = await authApi.register(payload);
    setSession(data);
    try {
      const me = await authApi.me();
      setUser(me.user);
    } catch {}
    return data;
  };

  const logout = async () => {
    try {
      await authApi.logout();
    } finally {
      clear();
    }
  };

  return {
    user,
    isAuthenticated: Boolean(user && accessToken),
    login,
    register,
    logout,
  };
}