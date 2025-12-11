import {
  Alert,
  Button,
  Card,
  Col,
  Descriptions,
  Divider,
  Empty,
  Form,
  Input,
  InputNumber,
  List,
  Modal,
  Row,
  Select,
  Space,
  Spin,
  Tag,
  Typography,
  message,
} from "antd";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";

import {
  calculateRequestCost,
  createRequest,
  getMyRequests,
  RequestCreatePayload,
  RequestItem,
} from "../api/requests";
import { CargoType, getCargoTypes } from "../api/cargoTypes";
import GeoSuggestInput from "../components/GeoSuggestInput";
import { GeoSuggestion } from "../api/geosuggest";
import { fetchDistanceKm, Point } from "../api/distance";
import { getMyOrders, markOrderPaid, downloadOrderDocument, OrderDto } from "../api/orders";
import { getOrderTrack, TrackingItem } from "../api/tracking";
import {
  ChatMessagePayload,
  NotificationDto,
  listChatMessages,
  listNotifications,
  markNotificationRead,
  sendChatMessage,
} from "../api/notifications";
import DriverMap from "../components/DriverMap";

type SortOption = "id_desc" | "id_asc" | "pickup_city" | "delivery_city";

const CustomerDashboard = () => {
  const [form] = Form.useForm();
  const [chatForm] = Form.useForm();
  const queryClient = useQueryClient();
  const [pickupPoint, setPickupPoint] = useState<Point | null>(null);
  const [deliveryPoint, setDeliveryPoint] = useState<Point | null>(null);
  const [distanceKm, setDistanceKm] = useState<number | null>(null);
  const [price, setPrice] = useState<number | null>(null);
  const [distanceNotice, setDistanceNotice] = useState<string | null>(null);
  const [trackingOrder, setTrackingOrder] = useState<OrderDto | null>(null);
  const [docsOrder, setDocsOrder] = useState<OrderDto | null>(null);
  
  // Сортировка и фильтрация для заявок
  const [requestSort, setRequestSort] = useState<SortOption>("id_desc");
  const [requestStatusFilter, setRequestStatusFilter] = useState<string | undefined>(undefined);
  
  // Сортировка и фильтрация для заказов
  const [orderSort, setOrderSort] = useState<SortOption>("id_desc");
  const [orderStatusFilter, setOrderStatusFilter] = useState<string | undefined>(undefined);
  
  const navigate = useNavigate();
  const cargoTypeId = Form.useWatch("cargo_type_id", form);
  const distanceValue = Form.useWatch("distance_km", form);
  const displayDistance = distanceKm ?? distanceValue;

  const { data: requests, isLoading } = useQuery<RequestItem[]>({
    queryKey: ["my-requests"],
    queryFn: getMyRequests,
  });

  const { data: cargoTypes, isLoading: isCargoTypesLoading } = useQuery<CargoType[]>({
    queryKey: ["cargo-types"],
    queryFn: getCargoTypes,
  });

  const { data: orders, isLoading: ordersLoading } = useQuery<OrderDto[]>({
    queryKey: ["my-orders"],
    queryFn: getMyOrders,
  });

  const { data: notifications, isLoading: notificationsLoading } = useQuery<NotificationDto[]>({
    queryKey: ["notifications"],
    queryFn: listNotifications,
    refetchInterval: 15000,
  });

  const { data: chatMessages, isLoading: chatLoading } = useQuery<NotificationDto[]>({
    queryKey: ["chat-messages"],
    queryFn: () => listChatMessages(),
    refetchInterval: 15000,
  });

  const trackingOrderId = trackingOrder?.id ?? null;
  const {
    data: trackingPoints,
    isFetching: trackingLoading,
  } = useQuery<TrackingItem[]>({
    queryKey: ["order-track", trackingOrderId],
    queryFn: () => getOrderTrack(trackingOrderId as number),
    enabled: Boolean(trackingOrderId),
    refetchInterval: trackingOrderId ? 10000 : false,
  });

  const statusLabels: Record<string, string> = {
    draft: "Черновик",
    submitted: "Отправлена",
    approved: "Одобрена",
    rejected: "Отклонена",
    cancelled: "Отменена",
  };

  const orderStatusLabels: Record<string, string> = {
    created: "Создан",
    assigned: "Назначен",
    in_transit: "В пути",
    completed: "Завершен",
  };

  const orderStatusColors: Record<string, string> = {
    created: "gold",
    assigned: "blue",
    in_transit: "purple",
    completed: "green",
  };

  const createMutation = useMutation({
    mutationFn: (values: any) => {
      const payload: RequestCreatePayload = {
        pickup_address: {
          full_address: values.pickup_address,
          city: values.pickup_city,
          country: values.pickup_country,
        },
        delivery_address: {
          full_address: values.delivery_address,
          city: values.delivery_city,
          country: values.delivery_country,
        },
        cargo: {
          cargo_type_id: values.cargo_type_id,
          weight: values.weight,
          volume: values.volume,
          description: values.cargo_description,
          special_requirements: values.cargo_special_requirements,
        },
        distance_km: distanceKm ?? values.distance_km,
      };
      return createRequest(payload);
    },
    onSuccess: () => {
      message.success("Заявка создана");
      form.resetFields();
      queryClient.invalidateQueries({ queryKey: ["my-requests"] });
    },
    onError: (error: any) => {
      message.error(error?.response?.data?.detail ?? "Не удалось создать заявку");
    },
  });

  const markPaidMutation = useMutation({
    mutationFn: (orderId: number) => markOrderPaid(orderId),
    onSuccess: (_, variables) => {
      message.success(`Оплата заказа #${variables} отмечена`);
      queryClient.invalidateQueries({ queryKey: ["my-orders"] });
    },
    onError: (err: any) => message.error(err?.response?.data?.detail ?? "Не удалось отметить оплату"),
  });

  const markNotificationMutation = useMutation({
    mutationFn: (id: number) => markNotificationRead(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["notifications"] });
    },
    onError: () => message.error("Не удалось обновить уведомление"),
  });

  const chatMutation = useMutation({
    mutationFn: (payload: ChatMessagePayload) => sendChatMessage(payload),
    onSuccess: () => {
      message.success("Сообщение отправлено");
      chatForm.resetFields();
      queryClient.invalidateQueries({ queryKey: ["chat-messages"] });
    },
    onError: () => message.error("Не удалось отправить сообщение"),
  });

  useEffect(() => {
    const calculateDistance = async () => {
      if (pickupPoint && deliveryPoint) {
        try {
          const km = await fetchDistanceKm(pickupPoint, deliveryPoint);
          if (km !== null) {
            const rounded = Number(km.toFixed(1));
            setDistanceKm(rounded);
            form.setFieldsValue({ distance_km: rounded });
            setDistanceNotice(null);
          } else {
            setDistanceKm(null);
            setDistanceNotice("Не удалось вычислить расстояние автоматически. Введите расстояние вручную.");
            form.setFieldsValue({ distance_km: undefined });
          }
        } catch (err) {
          setDistanceKm(null);
          setDistanceNotice("Ошибка расчета расстояния. Введите расстояние вручную.");
          form.setFieldsValue({ distance_km: undefined });
        }
      } else {
        setDistanceKm(null);
        setPrice(null);
        form.setFieldsValue({ distance_km: undefined });
        setDistanceNotice(null);
      }
    };
    void calculateDistance();
  }, [pickupPoint, deliveryPoint, form]);

  useEffect(() => {
    const calcCost = async () => {
      const distance = Number(distanceValue);
      if (!cargoTypeId || !distance || Number.isNaN(distance) || distance <= 0) {
        setPrice(null);
        return;
      }
      try {
        const resp = await calculateRequestCost({
          distance_km: distance,
          cargo_type_id: cargoTypeId,
        });
        setPrice(resp.cost);
      } catch (err: any) {
        console.warn("Failed to calculate cost", err);
        setPrice(null);
        if (err?.response?.data?.detail) {
          message.warning(err.response.data.detail);
        } else {
          message.warning("Стоимость не рассчитана. Проверьте параметры.");
        }
      }
    };
    void calcCost();
  }, [cargoTypeId, distanceValue]);

  const unreadCount = useMemo(
    () => (notifications ?? []).filter((n) => !n.is_read).length,
    [notifications],
  );

  // Фильтрация и сортировка заявок
  const filteredRequests = useMemo(() => {
    let result = [...(requests ?? [])];
    
    // Фильтрация по статусу
    if (requestStatusFilter) {
      result = result.filter((r) => r.status_name === requestStatusFilter);
    }
    
    // Сортировка
    result.sort((a, b) => {
      switch (requestSort) {
        case "id_asc":
          return a.id - b.id;
        case "id_desc":
          return b.id - a.id;
        case "pickup_city":
          return a.pickup_address.city.localeCompare(b.pickup_address.city);
        case "delivery_city":
          return a.delivery_address.city.localeCompare(b.delivery_address.city);
        default:
          return 0;
      }
    });
    
    return result;
  }, [requests, requestStatusFilter, requestSort]);

  // Фильтрация и сортировка заказов
  const filteredOrders = useMemo(() => {
    let result = [...(orders ?? [])];
    
    // Фильтрация по статусу
    if (orderStatusFilter) {
      result = result.filter((o) => o.status_name === orderStatusFilter);
    }
    
    // Сортировка
    result.sort((a, b) => {
      switch (orderSort) {
        case "id_asc":
          return a.id - b.id;
        case "id_desc":
          return b.id - a.id;
        case "pickup_city":
          return a.pickup_address.city.localeCompare(b.pickup_address.city);
        case "delivery_city":
          return a.delivery_address.city.localeCompare(b.delivery_address.city);
        default:
          return 0;
      }
    });
    
    return result;
  }, [orders, orderStatusFilter, orderSort]);

  const sortOptions = [
    { value: "id_desc", label: "№ (новые)" },
    { value: "id_asc", label: "№ (старые)" },
    { value: "pickup_city", label: "Город отправления" },
    { value: "delivery_city", label: "Город назначения" },
  ];

  const requestStatusOptions = [
    { value: undefined, label: "Все статусы" },
    { value: "submitted", label: "Отправлена" },
    { value: "approved", label: "Одобрена" },
    { value: "rejected", label: "Отклонена" },
    { value: "cancelled", label: "Отменена" },
  ];

  const orderStatusOptions = [
    { value: undefined, label: "Все статусы" },
    { value: "created", label: "Создан" },
    { value: "assigned", label: "Назначен" },
    { value: "in_transit", label: "В пути" },
    { value: "completed", label: "Завершен" },
  ];

  return (
    <>
      <Typography.Title level={3} style={{ color: "#fff" }}>
        Клиент: Заявки
      </Typography.Title>
      <Row gutter={16}>
        <Col xs={24} md={14}>
          <Card title="Новая заявка" bordered={false} style={{ background: "rgba(255,255,255,0.04)" }}>
            <Form layout="vertical" form={form} onFinish={(values) => createMutation.mutate(values)}>
              <Typography.Text style={{ color: "#c7d6ff" }}>Отправление</Typography.Text>
              <Form.Item name="pickup_address" rules={[{ required: true, message: "Обязательное поле" }]}>
                <GeoSuggestInput
                  placeholder="Адрес отправления"
                  onSelectSuggestion={(s: GeoSuggestion) => {
                    if (s.position) {
                      setPickupPoint({ lat: s.position.lat, lon: s.position.lon });
                    }
                  }}
                  onValueChange={(val) => {
                    if (!val) {
                      setPickupPoint(null);
                    }
                  }}
                />
              </Form.Item>
              <Form.Item name="pickup_city" rules={[{ required: true, message: "Обязательное поле" }]}>
                <Input placeholder="Город" />
              </Form.Item>
              <Form.Item name="pickup_country" rules={[{ required: true, message: "Обязательное поле" }]}>
                <Input placeholder="Страна" />
              </Form.Item>
              <Typography.Text style={{ color: "#c7d6ff" }}>Доставка</Typography.Text>
              <Form.Item name="delivery_address" rules={[{ required: true, message: "Обязательное поле" }]}>
                <GeoSuggestInput
                  placeholder="Адрес доставки"
                  onSelectSuggestion={(s: GeoSuggestion) => {
                    if (s.position) {
                      setDeliveryPoint({ lat: s.position.lat, lon: s.position.lon });
                    }
                  }}
                  onValueChange={(val) => {
                    if (!val) {
                      setDeliveryPoint(null);
                    }
                  }}
                />
              </Form.Item>
              <Form.Item name="delivery_city" rules={[{ required: true, message: "Обязательное поле" }]}>
                <Input placeholder="Город" />
              </Form.Item>
              <Form.Item name="delivery_country" rules={[{ required: true, message: "Обязательное поле" }]}>
                <Input placeholder="Страна" />
              </Form.Item>
              <Row gutter={12}>
                <Col span={8}>
                  <Form.Item
                    label="Тип груза"
                    name="cargo_type_id"
                    rules={[{ required: true, message: "Обязательное поле" }]}
                  >
                    {cargoTypes && cargoTypes.length > 0 ? (
                      <Select
                        showSearch
                        optionFilterProp="label"
                        placeholder="Выберите тип груза"
                        loading={isCargoTypesLoading}
                        options={cargoTypes.map((type) => ({
                          label: `${type.name} (ID ${type.id})`,
                          value: type.id,
                        }))}
                        style={{ width: "100%" }}
                      />
                    ) : (
                      <InputNumber min={1} style={{ width: "100%" }} placeholder="Введите ID типа груза" />
                    )}
                  </Form.Item>
                </Col>
                <Col span={8}>
                  <Form.Item label="Вес (кг)" name="weight" rules={[{ required: true, message: "Обязательное поле" }]}>
                    <InputNumber min={1} style={{ width: "100%" }} />
                  </Form.Item>
                </Col>
                <Col span={8}>
                  <Form.Item label="Объем (м³)" name="volume" rules={[{ required: true, message: "Обязательное поле" }]}>
                    <InputNumber min={0.1} step={0.1} style={{ width: "100%" }} />
                  </Form.Item>
                </Col>
              </Row>
              <Form.Item label="Описание груза" name="cargo_description">
                <Input.TextArea placeholder="Например: паллеты с бытовой техникой" rows={2} />
              </Form.Item>
              <Form.Item label="Особые требования" name="cargo_special_requirements">
                <Input.TextArea placeholder="Температурный режим, бережная перевозка, страхование и т.д." rows={2} />
              </Form.Item>
              <Space direction="vertical" style={{ width: "100%" }}>
                <Form.Item
                  label="Расстояние (км)"
                  name="distance_km"
                  extra="Если автоматический расчет недоступен, введите значение вручную"
                >
                  <InputNumber min={0} style={{ width: "100%" }} placeholder="Введите или дождитесь автозаполнения" />
                </Form.Item>
                {distanceNotice && (
                  <Typography.Text style={{ color: "#ffecb3" }}>{distanceNotice}</Typography.Text>
                )}
                {displayDistance ? (
                  <Typography.Text style={{ color: "#c7d6ff" }}>
                    Маршрут: ~{displayDistance} км
                    {price ? ` · Оценка стоимости: ${price} ₽` : " · Выберите тип груза для расчёта стоимости"}
                  </Typography.Text>
                ) : null}
              </Space>
              <Button type="primary" htmlType="submit" loading={createMutation.isLoading}>
                Отправить заявку
              </Button>
            </Form>
          </Card>
        </Col>
        <Col xs={24} md={10}>
          <Card title="Мои заявки" bordered={false} style={{ background: "rgba(255,255,255,0.04)" }}>
            <Space style={{ marginBottom: 12, width: "100%" }} wrap>
              <Select
                value={requestStatusFilter}
                onChange={setRequestStatusFilter}
                options={requestStatusOptions}
                placeholder="Статус"
                style={{ minWidth: 140 }}
                allowClear
              />
              <Select
                value={requestSort}
                onChange={setRequestSort}
                options={sortOptions}
                placeholder="Сортировка"
                style={{ minWidth: 160 }}
              />
              <Typography.Text style={{ color: "#c7d6ff", fontSize: 12 }}>
                Найдено: {filteredRequests.length}
              </Typography.Text>
            </Space>
            <List
              loading={isLoading}
              dataSource={filteredRequests}
              locale={{ emptyText: <Empty description="Нет заявок" /> }}
              renderItem={(item) => (
                <List.Item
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
                  <Tag color="blue">{statusLabels[item.status_name] ?? item.status_name}</Tag>
                </List.Item>
              )}
            />
          </Card>
          <Card
            title="Мои заказы"
            bordered={false}
            style={{ background: "rgba(255,255,255,0.04)", marginTop: 16 }}
          >
            <Space style={{ marginBottom: 12, width: "100%" }} wrap>
              <Select
                value={orderStatusFilter}
                onChange={setOrderStatusFilter}
                options={orderStatusOptions}
                placeholder="Статус"
                style={{ minWidth: 140 }}
                allowClear
              />
              <Select
                value={orderSort}
                onChange={setOrderSort}
                options={sortOptions}
                placeholder="Сортировка"
                style={{ minWidth: 160 }}
              />
              <Typography.Text style={{ color: "#c7d6ff", fontSize: 12 }}>
                Найдено: {filteredOrders.length}
              </Typography.Text>
            </Space>
            <List
              loading={ordersLoading}
              locale={{ emptyText: <Empty description="Заказы появятся после одобрения заявки" /> }}
              dataSource={filteredOrders}
              renderItem={(order) => (
                <List.Item
                  actions={[
                    <Button key="track" type="link" onClick={() => setTrackingOrder(order)}>
                      Отследить
                    </Button>,
                    <Button key="docs" type="link" onClick={() => setDocsOrder(order)}>
                      Документы
                    </Button>,
                    !order.is_paid ? (
                      <Button
                        key="pay"
                        type="primary"
                        loading={markPaidMutation.isLoading}
                        onClick={() => markPaidMutation.mutate(order.id)}
                      >
                        Оплатить
                      </Button>
                    ) : null,
                  ]}
                >
                  <List.Item.Meta
                    title={<span style={{ color: "#fff" }}>Заказ #{order.id}</span>}
                    description={
                      <span style={{ color: "#c7d6ff" }}>
                        {order.pickup_address.city} → {order.delivery_address.city}
                      </span>
                    }
                  />
                  <Space>
                    <Tag color={orderStatusColors[order.status_name] ?? "blue"}>
                      {orderStatusLabels[order.status_name] ?? order.status_name}
                    </Tag>
                    <Tag color={order.is_paid ? "green" : "red"}>{order.is_paid ? "Оплачен" : "Не оплачен"}</Tag>
                  </Space>
                </List.Item>
              )}
            />
          </Card>
          <Card
            title={
              <Space>
                <span>Уведомления</span>
                {unreadCount > 0 && <Tag color="gold">Новых: {unreadCount}</Tag>}
              </Space>
            }
            bordered={false}
            style={{ background: "rgba(255,255,255,0.04)", marginTop: 16 }}
          >
            <List
              loading={notificationsLoading}
              dataSource={notifications ?? []}
              locale={{ emptyText: <Empty description="Пока нет уведомлений" /> }}
              renderItem={(notif) => (
                <List.Item
                  actions={[
                    !notif.is_read ? (
                      <Button key="read" type="link" onClick={() => markNotificationMutation.mutate(notif.id)}>
                        Прочитано
                      </Button>
                    ) : null,
                  ]}
                >
                  <List.Item.Meta
                    title={
                      <Space>
                        <Tag color={notif.is_read ? "default" : "blue"}>{notif.notification_type}</Tag>
                        <span style={{ color: "#fff" }}>{notif.title}</span>
                      </Space>
                    }
                    description={
                      <div style={{ color: "#c7d6ff" }}>
                        <div>{notif.message}</div>
                        <small>{new Date(notif.created_at).toLocaleString()}</small>
                      </div>
                    }
                  />
                </List.Item>
              )}
            />
            <Divider style={{ borderColor: "rgba(255,255,255,0.1)" }} />
            <Typography.Text style={{ color: "#c7d6ff" }}>Спросить менеджера или диспетчера</Typography.Text>
            <Form
              form={chatForm}
              layout="vertical"
              style={{ marginTop: 8 }}
              onFinish={(values) => chatMutation.mutate(values as ChatMessagePayload)}
            >
              <Form.Item name="to_user_id" label="ID получателя" rules={[{ required: true, message: "Укажите ID" }]}>
                <InputNumber min={1} style={{ width: "100%" }} placeholder="Например, менеджер 2 или диспетчер 3" />
              </Form.Item>
              <Form.Item name="order_id" label="ID заказа (опционально)">
                <InputNumber min={1} style={{ width: "100%" }} placeholder="Связать сообщение с заказом" />
              </Form.Item>
              <Form.Item name="message" label="Сообщение" rules={[{ required: true, message: "Введите текст" }]}>
                <Input.TextArea rows={2} maxLength={500} showCount />
              </Form.Item>
              <Button type="primary" htmlType="submit" loading={chatMutation.isLoading}>
                Отправить
              </Button>
            </Form>
            <Divider style={{ borderColor: "rgba(255,255,255,0.1)" }} />
            <Typography.Text style={{ color: "#c7d6ff" }}>Сообщения</Typography.Text>
            <List
              loading={chatLoading}
              dataSource={chatMessages ?? []}
              style={{ marginTop: 8 }}
              locale={{ emptyText: <Empty description="Сообщений пока нет" /> }}
              renderItem={(msg) => (
                <List.Item>
                  <List.Item.Meta
                    title={<span style={{ color: "#fff" }}>{msg.title}</span>}
                    description={
                      <div style={{ color: "#c7d6ff" }}>
                        <div>{msg.message}</div>
                        <small>{new Date(msg.created_at).toLocaleString()}</small>
                      </div>
                    }
                  />
                </List.Item>
              )}
            />
          </Card>
        </Col>
      </Row>

      <Modal
        title={trackingOrder ? `Отслеживание заказа #${trackingOrder.id}` : "Отслеживание"}
        open={Boolean(trackingOrder)}
        onCancel={() => setTrackingOrder(null)}
        footer={null}
        width={900}
      >
        {trackingLoading ? (
          <div style={{ display: "flex", justifyContent: "center", alignItems: "center", minHeight: 260 }}>
            <Spin />
          </div>
        ) : trackingPoints && trackingPoints.length > 0 ? (
          <>
            <DriverMap items={trackingPoints} />
            <Descriptions
              column={2}
              style={{ marginTop: 12 }}
              labelStyle={{ color: "#c7d6ff" }}
              contentStyle={{ color: "#fff" }}
            >
              <Descriptions.Item label="ТС">{trackingPoints[0].vehicle_id}</Descriptions.Item>
              <Descriptions.Item label="Последнее обновление">
                {new Date(trackingPoints[0].timestamp).toLocaleString()}
              </Descriptions.Item>
            </Descriptions>
          </>
        ) : (
          <Alert type="info" message="Локаций по заказу пока нет" showIcon />
        )}
      </Modal>

      <Modal
        title={docsOrder ? `Документы заказа #${docsOrder.id}` : "Документы"}
        open={Boolean(docsOrder)}
        onCancel={() => setDocsOrder(null)}
        footer={null}
      >
        {docsOrder && docsOrder.documents.length === 0 && (
          <Alert type="info" message="Документы пока не добавлены" showIcon />
        )}
        {docsOrder && docsOrder.documents.length > 0 && (
          <List
            dataSource={docsOrder.documents}
            renderItem={(doc) => (
              <List.Item
                actions={[
                  <Button
                    key="download"
                    onClick={() =>
                      downloadOrderDocument(docsOrder.id, doc.id).catch(() =>
                        message.error("Не удалось скачать документ"),
                      )
                    }
                  >
                    Скачать
                  </Button>,
                ]}
              >
                <List.Item.Meta
                  title={<span style={{ color: "#fff" }}>{doc.document_type_name}</span>}
                  description={
                    <span style={{ color: "#c7d6ff" }}>{new Date(doc.created_at).toLocaleString()}</span>
                  }
                />
              </List.Item>
            )}
          />
        )}
      </Modal>
    </>
  );
};

export default CustomerDashboard;
