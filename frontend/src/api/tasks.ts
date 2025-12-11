import { apiClient } from "./client";

export interface DriverTask {
  id: number;
  order_id: number;
  driver_id: number;
  vehicle_id?: number;
  is_paid: boolean;
  title: string;
  description?: string;
  status_name: string;
  created_at: string;
  updated_at: string;
  completed_at?: string;
}

export const getDriverTasks = async (): Promise<DriverTask[]> => {
  const { data } = await apiClient.get<DriverTask[]>("/api/v1/driver/tasks");
  return data;
};

export const startTask = async (id: number): Promise<DriverTask> => {
  const { data } = await apiClient.post<DriverTask>(`/api/v1/driver/tasks/${id}/start`);
  return data;
};

export const completeTask = async (id: number): Promise<DriverTask> => {
  const { data } = await apiClient.post<DriverTask>(`/api/v1/driver/tasks/${id}/complete`);
  return data;
};
