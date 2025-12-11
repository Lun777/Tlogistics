import { Badge, Button, Card, Form, List, Modal, Select, Space, Typography, message } from "antd";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import { useMemo, useState } from "react";

import { approveRequest, ApproveRequestPayload, getRequests, rejectRequest, RequestItem } from "../api/requests";
import { getDrivers } from "../api/users";
import { getVehicles, Vehicle } from "../api/vehicles";
import { User } from "../types";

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
  const [approveModalOpen, setApproveModalOpen] = useState(false);
  const [selectedRequest, setSelectedRequest] = useState<RequestItem | null>(null);
  const [approveForm] = Form.useForm();

  const { data, isLoading } = useQuery<RequestItem[]>({
    queryKey: ["manager-requests", statusFilter],
    queryFn: () => getRequests(statusFilter),
  });

  const { data: drivers } = useQuery<User[]>({
    queryKey: ["drivers"],
    queryFn: getDrivers,
  });

  const { data: vehicles } = useQuery<Vehicle[]>({
    queryKey: ["vehicles"],
    queryFn: getVehicles,
  });

  const availableVehicles = useMemo(
    () => vehicles?.filter((v) => v.is_available) ?? [],
    [vehicles],
  );

  const driverOptions = useMemo(
    () =>
      drivers?.map((d) => ({
        label: `${d.data?.full_name ?? d.email} (ID: ${d.id})`,
        value: d.id,
      })) ?? [],
    [drivers],
  );

  const vehicleOptions = useMemo(
    () =>
      availableVehicles.map((v) => ({
        label: `${v.license_plate} — ${v.vehicle_type?.name ?? "Тип " + v.vehicle_type_id} (ID: ${v.id})`,
        value: v.id,
      })),
    [availableVehicles],
  );

  const approveMutation = useMutation({
    mutationFn: ({ id, payload }: { id: number; payload: ApproveRequestPayload }) =>
      approveRequest(id, payload),
    onSuccess: () => {
      message.success("Заявка одобрена, водитель назначен");
      setApproveModalOpen(false);
      setSelectedRequest(null);
      approveForm.resetFields();
      queryClient.invalidateQueries({ queryKey: ["manager-requests"] });
      queryClient.invalidateQueries({ queryKey: ["vehicles"] });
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

  const handleApproveClick = (item: RequestItem) => {
    setSelectedRequest(item);
    setApproveModalOpen(true);
  };

  const handleApproveSubmit = (values: { driver_id: number; vehicle_id: number }) => {
    if (!selectedRequest) return;
    approveMutation.mutate({
      id: selectedRequest.id,
      payload: values,
    });
  };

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
                item.status_name === "submitted" ? (
                  <Button
                    key="approve"
                    type="link"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleApproveClick(item);
                    }}
                  >
                    Одобрить
                  </Button>
                ) : null,
                item.status_name === "submitted" ? (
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
                  </Button>
                ) : null,
              ].filter(Boolean)}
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

      <Modal
        title={selectedRequest ? `Одобрение заявки #${selectedRequest.id}` : "Одобрение заявки"}
        open={approveModalOpen}
        onCancel={() => {
          setApproveModalOpen(false);
          setSelectedRequest(null);
          approveForm.resetFields();
        }}
        okText="Одобрить и назначить"
        cancelText="Отмена"
        confirmLoading={approveMutation.isLoading}
        onOk={() => approveForm.submit()}
        destroyOnClose
      >
        {selectedRequest && (
          <div style={{ marginBottom: 16 }}>
            <Typography.Text style={{ color: "#c7d6ff" }}>
              Маршрут: {selectedRequest.pickup_address.city} → {selectedRequest.delivery_address.city}
            </Typography.Text>
            {selectedRequest.calc_cost && (
              <Typography.Text style={{ color: "#c7d6ff", display: "block" }}>
                Стоимость: {selectedRequest.calc_cost} ₽
              </Typography.Text>
            )}
          </div>
        )}
        <Form
          layout="vertical"
          form={approveForm}
          onFinish={handleApproveSubmit}
        >
          <Form.Item
            name="driver_id"
            label="Водитель"
            rules={[{ required: true, message: "Выберите водителя" }]}
          >
            <Select
              showSearch
              optionFilterProp="label"
              placeholder="Выберите водителя"
              options={driverOptions}
              style={{ width: "100%" }}
            />
          </Form.Item>
          <Form.Item
            name="vehicle_id"
            label="Транспортное средство"
            rules={[{ required: true, message: "Выберите ТС" }]}
            extra={availableVehicles.length === 0 ? "Нет доступных ТС" : undefined}
          >
            <Select
              showSearch
              optionFilterProp="label"
              placeholder="Выберите ТС"
              options={vehicleOptions}
              style={{ width: "100%" }}
              disabled={availableVehicles.length === 0}
            />
          </Form.Item>
        </Form>
      </Modal>
    </Space>
  );
};

export default ManagerRequests;
