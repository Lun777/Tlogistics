import { apiClient } from "./client";

export interface OrdersSummary {
  total: number;
  by_status: Record<string, number>;
  unpaid_count: number;
  total_final_cost: number;
}

export const fetchOrdersSummary = async (): Promise<OrdersSummary> => {
  const { data } = await apiClient.get<OrdersSummary>("/api/v1/orders/report/summary");
  return data;
};
