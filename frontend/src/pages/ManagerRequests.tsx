import { Badge, Button, Card, List, Select, Space, Typography, message } from "antd";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import { useState } from "react";

import { approveRequest, getRequests, rejectRequest, RequestItem } from "../api/requests";

const statusColors: Record<string, string> = {
  submitted: "blue",
  approved: "green",
  rejected: "red",
  created: "gold",
};

const statusLabels: Record<string, string> = {
  submitted: "На рассмотрении",
  approved: "Одобрена",
  rejected: "Отклонена",
  created: "Создана",
};

const ManagerRequests = () => {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const [statusFilter, setStatusFilter] = useState<string | undefined>(undefined);

  const { data, isLoading } = useQuery<RequestItem[]>({
    queryKey: ["manager-requests", statusFilter],
    queryFn: () => getRequests(statusFilter),
  });

  const approveMutation = useMutation({
    mutationFn: (id: number) => approveRequest(id),
    onSuccess: () => {
      message.success("Заявка одобрена");
      queryClient.invalidateQueries({ queryKey: ["manager-requests"] });
    },
    onError: (error: any) => message.error(error?.response?.data?.detail ?? "Не удалось одобрить заявку"),
  });

  const rejectMutation = useMutation({
    mutationFn: (id: number) => rejectRequest(id),
    onSuccess: () => {
      message.success("Заявка отклонена");
      queryClient.invalidateQueries({ queryKey: ["manager-requests"] });
    },
    onError: (error: any) => message.error(error?.response?.data?.detail ?? "Не удалось отклонить заявку"),
  });

  return (
    <Space direction="vertical" style={{ width: "100%" }} size="large">
      <Typography.Title level={3} style={{ color: "#fff" }}>
        Менеджер: Входящие заявки
      </Typography.Title>
      <Card
        bordered={false}
        style={{ background: "rgba(255,255,255,0.04)" }}
        extra={
          <Select
            allowClear
            placeholder="Статус"
            value={statusFilter}
            onChange={(v) => setStatusFilter(v)}
            options={[
              { value: "submitted", label: "На рассмотрении" },
              { value: "approved", label: "Одобрена" },
              { value: "rejected", label: "Отклонена" },
              { value: "cancelled", label: "Отменена" },
              { value: "created", label: "Создана" },
            ]}
            style={{ minWidth: 180 }}
          />
        }
      >
        <List
          loading={isLoading}
          itemLayout="horizontal"
          dataSource={data ?? []}
          renderItem={(item) => (
            <List.Item
              actions={[
                <Button
                  key="approve"
                  type="link"
                  onClick={(e) => {
                    e.stopPropagation();
                    approveMutation.mutate(item.id);
                  }}
                  loading={approveMutation.isLoading}
                >
                  Одобрить
                </Button>,
                <Button
                  key="reject"
                  danger
                  type="link"
                  onClick={(e) => {
                    e.stopPropagation();
                    rejectMutation.mutate(item.id);
                  }}
                  loading={rejectMutation.isLoading}
                >
                  Отклонить
                </Button>,
              ]}
              onClick={() => navigate(`/requests/${item.id}`)}
              style={{ cursor: "pointer" }}
            >
              <List.Item.Meta
                title={<span style={{ color: "#fff" }}>Заявка #{item.id}</span>}
                description={
                  <span style={{ color: "#c7d6ff" }}>
                    {item.pickup_address.city} → {item.delivery_address.city}
                  </span>
                }
              />
              <Badge
                color={statusColors[item.status_name] ?? "gray"}
                text={statusLabels[item.status_name] ?? item.status_name}
              />
            </List.Item>
          )}
        />
      </Card>
    </Space>
  );
};

export default ManagerRequests;
