import { apiClient } from "./client";

export interface NotificationDto {
  id: number;
  title: string;
  message: string;
  is_read: boolean;
  created_at: string;
  read_at?: string | null;
  notification_type: string;
}

export interface ChatMessagePayload {
  to_user_id: number;
  message: string;
  order_id?: number;
}

export const listNotifications = async (): Promise<NotificationDto[]> => {
  const { data } = await apiClient.get<NotificationDto[]>("/api/v1/notifications");
  return data;
};

export const markNotificationRead = async (notificationId: number): Promise<void> => {
  await apiClient.post(`/api/v1/notifications/${notificationId}/read`);
};

export const sendChatMessage = async (payload: ChatMessagePayload): Promise<void> => {
  await apiClient.post("/api/v1/chat/messages", payload);
};

export const listChatMessages = async (orderId?: number): Promise<NotificationDto[]> => {
  const { data } = await apiClient.get<NotificationDto[]>("/api/v1/chat/messages", {
    params: orderId ? { order_id: orderId } : undefined,
  });
  return data;
};
