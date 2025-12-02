import { apiClient, setAuthToken } from "./client";
import { User } from "../types";

interface TokenResponse {
  access_token: string;
  token_type: string;
}

export interface RegisterCustomerPayload {
  email: string;
  password: string;
  full_name: string;
  phone: string;
  gender?: string;
  date_of_birth?: string;
  avatar_url?: string;
}

export const login = async (email: string, password: string): Promise<string> => {
  const form = new URLSearchParams();
  form.append("username", email);
  form.append("password", password);
  const { data } = await apiClient.post<TokenResponse>("/api/v1/auth/login", form, {
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
  });
  setAuthToken(data.access_token);
  return data.access_token;
};

export const fetchMe = async (): Promise<User> => {
  const { data } = await apiClient.get<User>("/api/v1/auth/me");
  return data;
};

export const registerCustomer = async (payload: RegisterCustomerPayload): Promise<User> => {
  const { data } = await apiClient.post<User>("/api/v1/auth/register", payload);
  return data;
};

export interface RegisterEmployeePayload {
  email: string;
  password: string;
  full_name: string;
  phone: string;
  role: string;
}

export const registerEmployee = async (payload: RegisterEmployeePayload): Promise<User> => {
  const { data } = await apiClient.post<User>("/api/v1/auth/register/employee", payload);
  return data;
};
