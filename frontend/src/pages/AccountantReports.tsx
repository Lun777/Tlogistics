import { Card, Col, List, Row, Space, Statistic, Tag, Typography } from "antd";
import { useQuery } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";

import { fetchOrdersSummary } from "../api/reports";
import { getOrders, OrderDto } from "../api/orders";

const AccountantReports = () => {
  const navigate = useNavigate();
  const { data: summary } = useQuery({
    queryKey: ["orders-summary"],
    queryFn: fetchOrdersSummary,
    refetchInterval: 30000,
  });

  const { data: orders, isLoading } = useQuery<OrderDto[]>({
    queryKey: ["orders-all"],
    queryFn: getOrders,
    refetchInterval: 30000,
  });

  const missingTTN = (orders ?? []).filter(
    (order) => !order.documents.some((doc) => doc.document_type_name === "consignment_note"),
  );

  const statusColors: Record<string, string> = {
    created: "gold",
    assigned: "blue",
    in_transit: "purple",
    completed: "green",
  };

  return (
    <Space direction="vertical" style={{ width: "100%" }} size="large">
      <Typography.Title level={3} style={{ color: "#fff" }}>
        Бухгалтер: отчеты и документы
      </Typography.Title>
      <Row gutter={16}>
        <Col xs={24} md={8}>
          <Card bordered={false} style={{ background: "rgba(255,255,255,0.04)" }}>
            <Statistic
              title={<span style={{ color: "#c7d6ff" }}>Всего заказов</span>}
              value={summary?.total ?? 0}
              valueStyle={{ color: "#fff" }}
            />
          </Card>
        </Col>
        <Col xs={24} md={8}>
          <Card bordered={false} style={{ background: "rgba(255,255,255,0.04)" }}>
            <Statistic
              title={<span style={{ color: "#c7d6ff" }}>Не оплачено</span>}
              value={summary?.unpaid_count ?? 0}
              valueStyle={{ color: "#ffa940" }}
            />
          </Card>
        </Col>
        <Col xs={24} md={8}>
          <Card bordered={false} style={{ background: "rgba(255,255,255,0.04)" }}>
            <Statistic
              title={<span style={{ color: "#c7d6ff" }}>Сумма (final_cost)</span>}
              value={summary?.total_final_cost ?? 0}
              suffix="₽"
              precision={2}
              valueStyle={{ color: "#95de64" }}
            />
          </Card>
        </Col>
      </Row>

      <Card
        title="Статус заказов"
        bordered={false}
        style={{ background: "rgba(255,255,255,0.04)" }}
      >
        <Space wrap>
          {summary &&
            Object.entries(summary.by_status).map(([statusName, count]) => {
              const statusLabels: Record<string, string> = {
                created: "created",
                assigned: "assigned",
                in_transit: "in_transit",
                completed: "completed",
                at_pickup: "at_pickup",
                loaded: "loaded",
                at_delivery: "at_delivery",
                unloaded: "unloaded",
                cancelled: "cancelled",
              };
              return (
                <Tag key={statusName} color={statusColors[statusName] ?? "blue"} style={{ padding: "6px 10px" }}>
                  {statusLabels[statusName] ?? statusName}: {count}
                </Tag>
              );
            })}
          {!summary && <Typography.Text style={{ color: "#c7d6ff" }}>Нет данных</Typography.Text>}
        </Space>
      </Card>

      <Card
        title="Заказы без ТТН"
        bordered={false}
        style={{ background: "rgba(255,255,255,0.04)" }}
      >
        <List
          loading={isLoading}
          dataSource={missingTTN}
          locale={{ emptyText: "Все заказы имеют ТТН или заказов нет" }}
          renderItem={(order) => (
            <List.Item
              actions={[
                <a key="open" onClick={() => navigate(`/requests/${order.request_id}`)}>
                  Открыть
                </a>,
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
              <Tag color={order.is_paid ? "green" : "red"}>{order.is_paid ? "Оплачен" : "Не оплачен"}</Tag>
            </List.Item>
          )}
        />
      </Card>
    </Space>
  );
};

export default AccountantReports;
