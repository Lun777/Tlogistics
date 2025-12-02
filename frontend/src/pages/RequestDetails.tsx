import {
  Badge,
  Button,
  Card,
  Col,
  Descriptions,
  Form,
  Input,
  InputNumber,
  Modal,
  Row,
  Space,
  Spin,
  Tag,
  Typography,
  Upload,
  message,
} from "antd";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useNavigate, useParams } from "react-router-dom";
import { useEffect, useState } from "react";

import { getRequestById, RequestItem } from "../api/requests";
import {
  assignOrder,
  completeOrder,
  getOrderByRequestId,
  markOrderPaid,
  OrderDto,
  startOrder,
  downloadOrderDocument,
  uploadConsignmentNote,
} from "../api/orders";
import { useAuth } from "../auth/AuthContext";

const statusColors: Record<string, string> = {
  draft: "default",
  submitted: "blue",
  approved: "green",
  rejected: "red",
  cancelled: "magenta",
};

const statusLabels: Record<string, string> = {
  draft: "Черновик",
  submitted: "Отправлена",
  approved: "Одобрена",
  rejected: "Отклонена",
  cancelled: "Отменена",
};

const RequestDetails = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [assignForm] = Form.useForm();
  const [consignmentModalOpen, setConsignmentModalOpen] = useState(false);
  const [consignmentFile, setConsignmentFile] = useState<File | null>(null);

  const requestId = Number(id);
  const { data, isLoading, isError } = useQuery<RequestItem>({
    queryKey: ["request", requestId],
    queryFn: () => getRequestById(requestId),
    enabled: Number.isInteger(requestId) && requestId > 0,
  });

  const {
    data: order,
    isLoading: orderLoading,
    isError: orderError,
  } = useQuery<OrderDto>({
    queryKey: ["request-order", requestId],
    queryFn: () => getOrderByRequestId(requestId),
    enabled: Number.isInteger(requestId) && requestId > 0,
  });

  useEffect(() => {
    if (order) {
      assignForm.setFieldsValue({
        driver_id: order.driver_id ?? undefined,
        vehicle_id: order.vehicle_id ?? undefined,
      });
    }
  }, [order, assignForm]);

  const markPaidMutation = useMutation({
    mutationFn: () => (order ? markOrderPaid(order.id) : Promise.reject()),
    onSuccess: () => {
      message.success("Оплата отмечена");
      queryClient.invalidateQueries({ queryKey: ["request-order", requestId] });
    },
    onError: () => message.error("Не удалось отметить оплату"),
  });

  const startOrderMutation = useMutation({
    mutationFn: () => (order ? startOrder(order.id) : Promise.reject()),
    onSuccess: () => {
      message.success("Заказ запущен");
      queryClient.invalidateQueries({ queryKey: ["request-order", requestId] });
    },
    onError: (err: any) => message.error(err?.response?.data?.detail ?? "Не удалось запустить заказ"),
  });

  const completeOrderMutation = useMutation({
    mutationFn: () => (order ? completeOrder(order.id) : Promise.reject()),
    onSuccess: () => {
      message.success("Заказ завершен");
      queryClient.invalidateQueries({ queryKey: ["request-order", requestId] });
    },
    onError: (err: any) => message.error(err?.response?.data?.detail ?? "Не удалось завершить заказ"),
  });

  const assignMutation = useMutation({
    mutationFn: (values: { driver_id: number; vehicle_id: number }) =>
      order ? assignOrder(order.id, values) : Promise.reject(),
    onSuccess: () => {
      message.success("Назначено");
      queryClient.invalidateQueries({ queryKey: ["request-order", requestId] });
    },
    onError: (err: any) => message.error(err?.response?.data?.detail ?? "Не удалось назначить"),
  });

  const consignmentMutation = useMutation({
    mutationFn: () => {
      if (!order || !consignmentFile) return Promise.reject(new Error("no-file"));
      return uploadConsignmentNote(order.id, consignmentFile);
    },
    onSuccess: () => {
      message.success("ТТН добавлена");
      setConsignmentModalOpen(false);
      setConsignmentFile(null);
      queryClient.invalidateQueries({ queryKey: ["request-order", requestId] });
    },
    onError: (err: any) => {
      if (err?.message === "no-file") {
        message.error("Выберите файл ТТН");
      } else {
        message.error(err?.response?.data?.detail ?? "Не удалось добавить ТТН");
      }
    },
  });

  if (!Number.isInteger(requestId) || requestId <= 0) {
    return <Typography.Text style={{ color: "#fff" }}>Некорректный идентификатор заявки</Typography.Text>;
  }

  if (isLoading) {
    return (
      <div style={{ display: "flex", justifyContent: "center", alignItems: "center", minHeight: "50vh" }}>
        <Spin size="large" />
      </div>
    );
  }

  if (isError || !data) {
    return (
      <Space direction="vertical" size="middle">
        <Typography.Text style={{ color: "#fff" }}>Не удалось загрузить заявку</Typography.Text>
        <Button onClick={() => navigate(-1)}>Назад</Button>
      </Space>
    );
  }

  const handleBack = () => {
    if (user?.role === "manager") {
      navigate("/manager");
      return;
    }
    if (user?.role === "customer") {
      navigate("/customer");
      return;
    }
    navigate(-1);
  };

  return (
    <Space direction="vertical" style={{ width: "100%" }} size="large">
      <Space align="center">
        <Typography.Title level={3} style={{ color: "#fff", margin: 0 }}>
          Заявка #{data.id}
        </Typography.Title>
        <Badge
          color={statusColors[data.status_name] ?? "gray"}
          text={statusLabels[data.status_name] ?? data.status_name}
          style={{ color: "#fff" }}
        />
      </Space>
      <Card bordered={false} style={{ background: "rgba(255,255,255,0.04)" }}>
        <Row gutter={24}>
          <Col xs={24} md={12}>
            <Descriptions title="Отправление" column={1} labelStyle={{ color: "#c7d6ff" }} contentStyle={{ color: "#fff" }}>
              <Descriptions.Item label="Адрес">{data.pickup_address.full_address}</Descriptions.Item>
              <Descriptions.Item label="Город">{data.pickup_address.city}</Descriptions.Item>
              <Descriptions.Item label="Страна">{data.pickup_address.country}</Descriptions.Item>
            </Descriptions>
          </Col>
          <Col xs={24} md={12}>
            <Descriptions title="Доставка" column={1} labelStyle={{ color: "#c7d6ff" }} contentStyle={{ color: "#fff" }}>
              <Descriptions.Item label="Адрес">{data.delivery_address.full_address}</Descriptions.Item>
              <Descriptions.Item label="Город">{data.delivery_address.city}</Descriptions.Item>
              <Descriptions.Item label="Страна">{data.delivery_address.country}</Descriptions.Item>
            </Descriptions>
          </Col>
        </Row>
        <Row gutter={24} style={{ marginTop: 16 }}>
          <Col xs={24} md={12}>
            <Descriptions title="Груз" column={1} labelStyle={{ color: "#c7d6ff" }} contentStyle={{ color: "#fff" }}>
              <Descriptions.Item label="Тип">{data.cargo ? `ID ${data.cargo.cargo_type_id}` : "—"}</Descriptions.Item>
              <Descriptions.Item label="Вес, кг">{data.cargo?.weight ?? "—"}</Descriptions.Item>
              <Descriptions.Item label="Объем, м³">{data.cargo?.volume ?? "—"}</Descriptions.Item>
              {data.cargo?.description && (
                <Descriptions.Item label="Описание">{data.cargo.description}</Descriptions.Item>
              )}
              {data.cargo?.special_requirements && (
                <Descriptions.Item label="Требования">{data.cargo.special_requirements}</Descriptions.Item>
              )}
            </Descriptions>
          </Col>
          <Col xs={24} md={12}>
            <Descriptions title="Прочее" column={1} labelStyle={{ color: "#c7d6ff" }} contentStyle={{ color: "#fff" }}>
              <Descriptions.Item label="Стоимость (оценка)">
                {data.calc_cost ? `${data.calc_cost} ₽` : "—"}
              </Descriptions.Item>
              <Descriptions.Item label="Создана">
                {new Date(data.created_at).toLocaleString()}
              </Descriptions.Item>
              <Descriptions.Item label="Оплачена">{data.is_paid ? "Да" : "Нет"}</Descriptions.Item>
            </Descriptions>
          </Col>
        </Row>
        <div style={{ marginTop: 24, display: "flex", justifyContent: "flex-end" }}>
          <Button onClick={handleBack}>Назад</Button>
        </div>
      </Card>

      <Card title="Заказ" bordered={false} style={{ background: "rgba(255,255,255,0.04)" }}>
        {orderLoading && <Spin />}
        {!orderLoading && orderError && (
          <Typography.Text style={{ color: "#fff" }}>Заказ еще не создан или недоступен</Typography.Text>
        )}
        {!orderLoading && order && (
          <Space direction="vertical" style={{ width: "100%" }} size="middle">
            <Space align="center">
              <Badge color={statusColors[order.status_name] ?? "gray"} text={order.status_name} />
              <Tag color={order.is_paid ? "green" : "red"} style={{ marginLeft: 8 }}>
                {order.is_paid ? "Оплачен" : "Не оплачен"}
              </Tag>
            </Space>
            <Descriptions column={2} labelStyle={{ color: "#c7d6ff" }} contentStyle={{ color: "#fff" }}>
              <Descriptions.Item label="Водитель ID">{order.driver_id ?? "—"}</Descriptions.Item>
              <Descriptions.Item label="ТС ID">{order.vehicle_id ?? "—"}</Descriptions.Item>
              <Descriptions.Item label="Создан">{new Date(order.created_at).toLocaleString()}</Descriptions.Item>
              <Descriptions.Item label="Оценка стоимости">{order.final_cost ?? data.calc_cost ?? "—"}</Descriptions.Item>
            </Descriptions>
            <Space wrap>
              {user?.role === "customer" && !order.is_paid && (
                <Button type="primary" onClick={() => markPaidMutation.mutate()} loading={markPaidMutation.isLoading}>
                  Оплатить
                </Button>
              )}
              {user?.role === "manager" && (
                <Button onClick={() => assignForm.submit()} loading={assignMutation.isLoading}>
                  Назначить водителя/ТС
                </Button>
              )}
              {(user?.role === "manager" || user?.role === "dispatcher") && (
                <Button
                  type="primary"
                  onClick={() => startOrderMutation.mutate()}
                  loading={startOrderMutation.isLoading}
                  disabled={!order.is_paid || !order.driver_id || !order.vehicle_id}
                >
                  Запустить в работу
                </Button>
              )}
              {(user?.role === "manager" || user?.role === "admin" || user?.role === "customer") && (
                <Button onClick={() => completeOrderMutation.mutate()} loading={completeOrderMutation.isLoading}>
                  Завершить и оформить приемку
                </Button>
              )}
              {(user?.role === "accountant" || user?.role === "manager" || user?.role === "admin") && (
                <Button onClick={() => setConsignmentModalOpen(true)}>Добавить ТТН</Button>
              )}
            </Space>

            {user?.role === "manager" && (
              <Form
                form={assignForm}
                layout="inline"
                onFinish={(values) => assignMutation.mutate(values as { driver_id: number; vehicle_id: number })}
              >
                <Form.Item name="driver_id" label="Водитель ID" rules={[{ required: true }]}>
                  <InputNumber min={1} />
                </Form.Item>
                <Form.Item name="vehicle_id" label="ТС ID" rules={[{ required: true }]}>
                  <InputNumber min={1} />
                </Form.Item>
              </Form>
            )}

            <div>
              <Typography.Text style={{ color: "#c7d6ff" }}>Документы</Typography.Text>
              {order.documents.length === 0 ? (
                <Typography.Paragraph style={{ color: "#fff" }}>Документов пока нет</Typography.Paragraph>
              ) : (
                <ul style={{ paddingLeft: 16 }}>
                  {order.documents.map((doc) => (
                    <li key={doc.id} style={{ color: "#fff", display: "flex", gap: 8, alignItems: "center" }}>
                      <span>
                        {doc.document_type_name} (#{doc.id}) · {new Date(doc.created_at).toLocaleString()}
                      </span>
                      <Button
                        size="small"
                        onClick={() =>
                          downloadOrderDocument(order.id, doc.id).catch(() =>
                            message.error("Не удалось скачать документ"),
                          )
                        }
                      >
                        Скачать
                      </Button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </Space>
        )}
      </Card>

      <Modal
        title="Добавить ТТН"
        open={consignmentModalOpen}
        onCancel={() => setConsignmentModalOpen(false)}
        okText="Сохранить"
        cancelText="Отмена"
        onOk={() => consignmentMutation.mutate()}
        confirmLoading={consignmentMutation.isLoading}
      >
        <Upload
          beforeUpload={(file) => {
            setConsignmentFile(file);
            return false;
          }}
          maxCount={1}
          accept=".pdf,.jpg,.png,.jpeg,.doc,.docx"
        >
          <Button>Выбрать файл</Button>
        </Upload>
        {consignmentFile && (
          <Typography.Paragraph style={{ marginTop: 8, color: "#fff" }}>
            Выбран: {consignmentFile.name}
          </Typography.Paragraph>
        )}
      </Modal>
    </Space>
  );
};

export default RequestDetails;
