import { apiClient } from "./client";

export interface TrackingItem {
  vehicle_id: number;
  order_id?: number;
  latitude: number;
  longitude: number;
  speed?: number;
  fuel_level?: number;
  timestamp: string;
}

export const getDispatcherTracking = async (): Promise<TrackingItem[]> => {
  const { data } = await apiClient.get<TrackingItem[]>("/api/v1/dispatcher/tracking");
  return data;
};

export const getOrderTrack = async (orderId: number, limit = 20): Promise<TrackingItem[]> => {
  const { data } = await apiClient.get<TrackingItem[]>(`/api/v1/orders/${orderId}/track`, {
    params: { limit },
  });
  return data;
};
