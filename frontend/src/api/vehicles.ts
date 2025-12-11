import { apiClient } from "./client";

export interface VehicleType {
  id: number;
  name: string;
  base_tariff: number;
}

export interface Vehicle {
  id: number;
  license_plate: string;
  vehicle_type_id: number;
  vehicle_type?: VehicleType;
  capacity_weight: number;
  capacity_volume: number;
  year_of_manufacture: number;
  is_available: boolean;
  current_driver_id?: number | null;
}

export interface VehicleCreatePayload {
  license_plate: string;
  vehicle_type_id: number;
  capacity_weight: number;
  capacity_volume: number;
  year_of_manufacture: number;
  is_available?: boolean;
  current_driver_id?: number | null;
}

export const getVehicles = async (): Promise<Vehicle[]> => {
  const { data } = await apiClient.get<Vehicle[]>("/api/v1/vehicles");
  return data;
};

export const createVehicle = async (payload: VehicleCreatePayload): Promise<Vehicle> => {
  const { data } = await apiClient.post<Vehicle>("/api/v1/vehicles", payload);
  return data;
};

export const getVehicleTypes = async (): Promise<VehicleType[]> => {
  const { data } = await apiClient.get<VehicleType[]>("/api/v1/vehicle-types");
  return data;
};

export interface VehicleTypeCreatePayload {
  name: string;
  base_tariff: number;
}

export interface VehicleTypeUpdatePayload {
  name?: string;
  base_tariff?: number;
}

export const createVehicleType = async (payload: VehicleTypeCreatePayload): Promise<VehicleType> => {
  const { data } = await apiClient.post<VehicleType>("/api/v1/vehicle-types", payload);
  return data;
};

export const updateVehicleType = async (id: number, payload: VehicleTypeUpdatePayload): Promise<VehicleType> => {
  const { data } = await apiClient.put<VehicleType>(`/api/v1/vehicle-types/${id}`, payload);
  return data;
};

export const deleteVehicleType = async (id: number): Promise<void> => {
  await apiClient.delete(`/api/v1/vehicle-types/${id}`);
};

// Tariffs API
export interface Tariff {
  id: number;
  vehicle_type_id: number;
  cargo_type_id: number;
  vehicle_type_name?: string;
  cargo_type_name?: string;
  price: number;
  min_cost: number;
  active_from: string;
  active_until: string;
}

export interface TariffCreatePayload {
  vehicle_type_id: number;
  cargo_type_id: number;
  price: number;
  min_cost: number;
  active_from: string;
  active_until: string;
}

export interface TariffUpdatePayload {
  price?: number;
  min_cost?: number;
  active_from?: string;
  active_until?: string;
}

export const getTariffs = async (): Promise<Tariff[]> => {
  const { data } = await apiClient.get<Tariff[]>("/api/v1/tariffs");
  return data;
};

export const createTariff = async (payload: TariffCreatePayload): Promise<Tariff> => {
  const { data } = await apiClient.post<Tariff>("/api/v1/tariffs", payload);
  return data;
};

export const updateTariff = async (id: number, payload: TariffUpdatePayload): Promise<Tariff> => {
  const { data } = await apiClient.put<Tariff>(`/api/v1/tariffs/${id}`, payload);
  return data;
};

export const deleteTariff = async (id: number): Promise<void> => {
  await apiClient.delete(`/api/v1/tariffs/${id}`);
};