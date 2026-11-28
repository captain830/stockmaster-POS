import { useAuthStore } from "../store/authStore.js";
import { authApi } from "../services/authApi.js";

export function useAuth() {
  const { user, accessToken, setSession, clear } = useAuthStore();

  const login = async (credentials) => {
    const data = await authApi.login(credentials);
    setSession(data);
    return data;
  };

  const register = async (payload) => {
    const data = await authApi.register(payload);
    setSession(data);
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
