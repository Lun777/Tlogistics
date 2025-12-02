import { Button, Card, Col, Empty, List, Row, Space, Statistic, Tag, Typography, message } from "antd";
import { EnvironmentOutlined } from "@ant-design/icons";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { getDispatcherTracking, TrackingItem } from "../api/tracking";
import DriverMap from "../components/DriverMap";
import { Incident, listIncidents, resolveIncident } from "../api/incidents";

const DispatcherMap = () => {
  const queryClient = useQueryClient();
  const { data, isLoading } = useQuery<TrackingItem[]>({
    queryKey: ["tracking"],
    queryFn: getDispatcherTracking,
    refetchInterval: 5000,
  });

  const { data: incidents, isLoading: incidentsLoading } = useQuery<Incident[]>({
    queryKey: ["incidents"],
    queryFn: () => listIncidents(false),
    refetchInterval: 8000,
  });

  const resolveMutation = useMutation({
    mutationFn: (id: number) => resolveIncident(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["incidents"] });
      message.success("Инцидент закрыт");
    },
    onError: () => message.error("Не удалось обновить инцидент"),
  });

  return (
    <Row gutter={16}>
      <Col xs={24} md={16}>
        <DriverMap items={data ?? []} />
      </Col>
      <Col xs={24} md={8}>
        <Card bordered={false} style={{ background: "rgba(255,255,255,0.04)" }}>
          <Typography.Title level={5} style={{ color: "#fff" }}>
            Активные машины
          </Typography.Title>
          <Statistic
            title={<span style={{ color: "#c7d6ff" }}>Отслеживается</span>}
            value={data?.length ?? 0}
            prefix={<EnvironmentOutlined />}
            valueStyle={{ color: "#95de64" }}
          />
          <List
            loading={isLoading}
            dataSource={data ?? []}
            style={{ marginTop: 12 }}
            renderItem={(item) => (
              <List.Item>
                <List.Item.Meta
                  title={<span style={{ color: "#fff" }}>ТС #{item.vehicle_id}</span>}
                  description={
                    <span style={{ color: "#c7d6ff" }}>
                      Шир. {item.latitude.toFixed(4)} · Долг. {item.longitude.toFixed(4)}
                    </span>
                  }
                />
              </List.Item>
            )}
          />
        </Card>
        <Card bordered={false} style={{ background: "rgba(255,255,255,0.04)", marginTop: 16 }}>
          <Typography.Title level={5} style={{ color: "#fff" }}>
            Инциденты и предупреждения
          </Typography.Title>
          <List
            loading={incidentsLoading}
            dataSource={incidents ?? []}
            locale={{ emptyText: <Empty description="Нет открытых инцидентов" /> }}
            renderItem={(item) => (
              <List.Item
                actions={[
                  <Button
                    key="resolve"
                    size="small"
                    onClick={() => resolveMutation.mutate(item.id)}
                    loading={resolveMutation.isLoading}
                  >
                    Закрыть
                  </Button>,
                ]}
              >
                <List.Item.Meta
                  title={
                    <Space>
                      <Tag color="red">{item.title}</Tag>
                      {item.order_id && <Tag color="blue">Заказ #{item.order_id}</Tag>}
                    </Space>
                  }
                  description={
                    <div style={{ color: "#c7d6ff" }}>
                      <div>{item.description ?? "Нет описания"}</div>
                      <small>{new Date(item.created_at).toLocaleString()}</small>
                    </div>
                  }
                />
              </List.Item>
            )}
          />
        </Card>
      </Col>
    </Row>
  );
};

export default DispatcherMap;
