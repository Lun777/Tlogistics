import { apiClient } from "./client";

export interface CargoType {
  id: number;
  name: string;
  tariff_coef: number;
}

export const getCargoTypes = async (): Promise<CargoType[]> => {
  const { data } = await apiClient.get<CargoType[]>("/api/v1/cargo-types");
  return data;
};
