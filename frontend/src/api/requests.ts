import { apiClient } from "./client";

export interface AddressPayload {
  full_address: string;
  city: string;
  country: string;
  region?: string;
  postal_code?: string;
}

export interface CargoInfo {
  id: number;
  cargo_type_id: number;
  weight: number;
  volume: number;
  description?: string;
  special_requirements?: string;
}

export interface CargoPayload {
  cargo_type_id: number;
  weight: number;
  volume: number;
  description?: string;
  special_requirements?: string;
}

export interface RequestCreatePayload {
  pickup_address: AddressPayload;
  delivery_address: AddressPayload;
  cargo: CargoPayload;
  delivery_date?: string;
  distance_km?: number;
  vehicle_type_id?: number;
}

export interface RequestItem {
  id: number;
  status_name: string;
  calc_cost?: number;
  delivery_date?: string;
  is_paid: boolean;
  created_at: string;
  pickup_address: AddressPayload & { id: number };
  delivery_address: AddressPayload & { id: number };
  cargo?: CargoInfo;
}

export const createRequest = async (payload: RequestCreatePayload): Promise<RequestItem> => {
  const { data } = await apiClient.post<RequestItem>("/api/v1/requests", payload);
  return data;
};

export const getMyRequests = async (): Promise<RequestItem[]> => {
  const { data } = await apiClient.get<RequestItem[]>("/api/v1/requests/my");
  return data;
};

export const getRequests = async (status?: string): Promise<RequestItem[]> => {
  const { data } = await apiClient.get<RequestItem[]>("/api/v1/requests", {
    params: { status_name: status },
  });
  return data;
};

export const getRequestById = async (id: number): Promise<RequestItem> => {
  const { data } = await apiClient.get<RequestItem>(`/api/v1/requests/${id}`);
  return data;
};

export interface CostCalculationPayload {
  distance_km: number;
  cargo_type_id: number;
  vehicle_type_id?: number;
}

export interface CostCalculationResponse {
  cost: number;
}

export const calculateRequestCost = async (
  payload: CostCalculationPayload,
): Promise<CostCalculationResponse> => {
  const { data } = await apiClient.post<CostCalculationResponse>("/api/v1/requests/calculate", payload);
  return data;
};

export interface ApproveRequestPayload {
  driver_id: number;
  vehicle_id: number;
}

export const approveRequest = async (id: number, payload: ApproveRequestPayload): Promise<RequestItem> => {
  const { data } = await apiClient.post<RequestItem>(`/api/v1/requests/${id}/approve`, payload);
  return data;
};

export const rejectRequest = async (id: number): Promise<RequestItem> => {
  const { data } = await apiClient.post<RequestItem>(`/api/v1/requests/${id}/reject`);
  return data;
};
