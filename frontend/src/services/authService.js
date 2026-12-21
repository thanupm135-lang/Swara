import api from "./api";

export const authService = {
  login: async (payload) => (await api.post("/api/auth/login", payload)).data,
  register: async (payload) => (await api.post("/api/auth/register", payload)).data,
  me: async () => (await api.get("/api/auth/me")).data,
  updateProfile: async (payload) => (await api.put("/api/auth/me", payload)).data,
  logout: async () => (await api.post("/api/auth/logout")).data,
  forgotPassword: async (payload) => (await api.post("/api/auth/forgot-password", payload)).data,
  resetPassword: async (payload) => (await api.post("/api/auth/reset-password", payload)).data,
};
