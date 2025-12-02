import { apiClient } from "./client";
import { AddressPayload, CargoInfo } from "./requests";

export interface DocumentDto {
  id: number;
  document_type_name: string;
  created_at: string;
}

export interface OrderDto {
  id: number;
  status_name: string;
  driver_id?: number | null;
  vehicle_id?: number | null;
  final_cost?: number | null;
  created_at: string;
  request_id: number;
  cargo: CargoInfo;
  pickup_address: AddressPayload & { id: number };
  delivery_address: AddressPayload & { id: number };
  is_paid: boolean;
  documents: DocumentDto[];
}

export interface AssignOrderPayload {
  driver_id: number;
  vehicle_id: number;
}

export const getMyOrders = async (): Promise<OrderDto[]> => {
  const { data } = await apiClient.get<OrderDto[]>("/api/v1/orders/my");
  return data;
};

export const getOrders = async (): Promise<OrderDto[]> => {
  const { data } = await apiClient.get<OrderDto[]>("/api/v1/orders");
  return data;
};

export const getOrderById = async (id: number): Promise<OrderDto> => {
  const { data } = await apiClient.get<OrderDto>(`/api/v1/orders/${id}`);
  return data;
};

export const getOrderByRequestId = async (requestId: number): Promise<OrderDto> => {
  const { data } = await apiClient.get<OrderDto>(`/api/v1/requests/${requestId}/order`);
  return data;
};

export const markOrderPaid = async (id: number): Promise<OrderDto> => {
  const { data } = await apiClient.post<OrderDto>(`/api/v1/orders/${id}/mark-paid`, { is_paid: true });
  return data;
};

export const startOrder = async (id: number): Promise<OrderDto> => {
  const { data } = await apiClient.post<OrderDto>(`/api/v1/orders/${id}/start`);
  return data;
};

export const completeOrder = async (id: number): Promise<OrderDto> => {
  const { data } = await apiClient.post<OrderDto>(`/api/v1/orders/${id}/complete`);
  return data;
};

export const downloadOrderDocument = async (orderId: number, documentId: number): Promise<void> => {
  const response = await apiClient.get<ArrayBuffer>(
    `/api/v1/orders/${orderId}/documents/${documentId}/download`,
    {
      responseType: "arraybuffer",
    },
  );

  // Try to extract filename from header; fallback to generic.
  const disposition = response.headers["content-disposition"] as string | undefined;
  const fallback = `document-${documentId}.bin`;
  const match = disposition?.match(/filename=\"?([^\";]+)\"?/i);
  const filename = match?.[1] ?? fallback;

  const blob = new Blob([response.data], { type: "application/octet-stream" });
  const url = window.URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.setAttribute("download", filename);
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.URL.revokeObjectURL(url);
};

export const assignOrder = async (id: number, payload: AssignOrderPayload): Promise<OrderDto> => {
  const { data } = await apiClient.post<OrderDto>(`/api/v1/orders/${id}/assign`, payload);
  return data;
};

export const uploadConsignmentNote = async (id: number, file: File): Promise<DocumentDto> => {
  const formData = new FormData();
  formData.append("file", file);
  const { data } = await apiClient.post<DocumentDto>(`/api/v1/orders/${id}/documents/consignment`, formData, {
    headers: { "Content-Type": "multipart/form-data" },
  });
  return data;
};
