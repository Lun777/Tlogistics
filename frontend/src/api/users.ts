import { apiClient } from "./client";
import { User } from "../types";

export const getUsers = async (): Promise<User[]> => {
  const { data } = await apiClient.get<User[]>("/api/v1/users");
  return data;
};

export const getDrivers = async (): Promise<User[]> => {
  const { data } = await apiClient.get<User[]>("/api/v1/users/drivers");
  return data;
};

export const updateUserStatus = async (id: number, isActive: boolean): Promise<User> => {
  const { data } = await apiClient.patch<User>(`/api/v1/users/${id}/status`, null, {
    params: { is_active: isActive },
  });
  return data;
};

export const deleteUser = async (id: number): Promise<void> => {
  await apiClient.delete(`/api/v1/users/${id}`);
};
