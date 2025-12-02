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
