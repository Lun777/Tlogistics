import { apiClient } from "./client";

export interface CargoType {
  id: number;
  name: string;
  tariff_coef: number;
}

export interface CargoTypeCreatePayload {
  name: string;
  tariff_coef: number;
}

export interface CargoTypeUpdatePayload {
  name?: string;
  tariff_coef?: number;
}

export const getCargoTypes = async (): Promise<CargoType[]> => {
  const { data } = await apiClient.get<CargoType[]>("/api/v1/cargo-types");
  return data;
};

export const createCargoType = async (payload: CargoTypeCreatePayload): Promise<CargoType> => {
  const { data } = await apiClient.post<CargoType>("/api/v1/cargo-types", payload);
  return data;
};

export const updateCargoType = async (id: number, payload: CargoTypeUpdatePayload): Promise<CargoType> => {
  const { data } = await apiClient.put<CargoType>(`/api/v1/cargo-types/${id}`, payload);
  return data;
};

export const deleteCargoType = async (id: number): Promise<void> => {
  await apiClient.delete(`/api/v1/cargo-types/${id}`);
};
