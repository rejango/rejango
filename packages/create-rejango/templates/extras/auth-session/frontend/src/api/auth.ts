import type { LoginCredentials, RegisterData, User } from "../types/auth";
import client from "./client";

export const authApi = {
  ensureCsrf: async (): Promise<void> => {
    await client.get("/accounts/csrf/");
  },

  login: async (credentials: LoginCredentials): Promise<User> => {
    const { data } = await client.post<User>("/accounts/login/", credentials);
    return data;
  },

  register: async (userData: RegisterData): Promise<User> => {
    const { data } = await client.post<User>("/accounts/register/", userData);
    return data;
  },

  me: async (): Promise<User> => {
    const { data } = await client.get<User>("/accounts/me/");
    return data;
  },

  logout: async (): Promise<void> => {
    await client.post("/accounts/logout/");
  },
};
