import { apiClient } from "./client";

export interface Incident {
  id: number;
  order_id?: number | null;
  user_id: number;
  title: string;
  description?: string | null;
  severity?: number | null;
  created_at: string;
  resolved: boolean;
  resolution_comment?: string | null;
}

export interface IncidentCreatePayload {
  order_id?: number;
  title: string;
  description?: string;
  severity?: number;
  latitude?: number;
  longitude?: number;
}

export interface IncidentResolvePayload {
  resolution_comment?: string;
}

export const listIncidents = async (includeResolved = false): Promise<Incident[]> => {
  const { data } = await apiClient.get<Incident[]>("/api/v1/dispatcher/incidents", {
    params: { include_resolved: includeResolved },
  });
  return data;
};

export const resolveIncident = async (id: number, payload: IncidentResolvePayload = {}): Promise<Incident> => {
  const { data } = await apiClient.post<Incident>(`/api/v1/dispatcher/incidents/${id}/resolve`, payload);
  return data;
};

export const createDriverIncident = async (payload: IncidentCreatePayload): Promise<Incident> => {
  const { data } = await apiClient.post<Incident>("/api/v1/driver/incidents", payload);
  return data;
};
