import type { LoginCredentials, RegisterData, User } from "../types/auth";
import client, { setAccessToken } from "./client";

interface AccessResponse {
  access: string;
}

interface RegisterResponse {
  user: User;
  access: string;
}

export const authApi = {
  login: async (credentials: LoginCredentials): Promise<User> => {
    const { data } = await client.post<AccessResponse>(
      "/accounts/login/",
      credentials,
    );
    setAccessToken(data.access);
    const meResponse = await client.get<User>("/accounts/me/");
    return meResponse.data;
  },

  register: async (userData: RegisterData): Promise<User> => {
    const { data } = await client.post<RegisterResponse>(
      "/accounts/register/",
      userData,
    );
    setAccessToken(data.access);
    return data.user;
  },

  me: async (): Promise<User> => {
    const { data } = await client.get<User>("/accounts/me/");
    return data;
  },

  logout: async (): Promise<void> => {
    try {
      await client.post("/accounts/logout/");
    } finally {
      setAccessToken(null);
    }
  },
};
