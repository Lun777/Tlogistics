import { ClockCircleOutlined, EnvironmentOutlined } from "@ant-design/icons";
import { Alert, Button, Card, Form, Input, InputNumber, List, Space, Tag, Tooltip, Typography, message } from "antd";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { completeTask, DriverTask, getDriverTasks, startTask } from "../api/tasks";
import { createDriverIncident, IncidentCreatePayload } from "../api/incidents";
import { pushDriverLocation } from "../api/tracking";

const statusColor: Record<string, string> = {
  new: "orange",
  in_progress: "gold",
  done: "green",
};

const statusLabels: Record<string, string> = {
  new: "Ожидание оплаты",
  in_progress: "В работе",
  done: "Завершена",
};

const DriverTasks = () => {
  const [incidentForm] = Form.useForm();
  const queryClient = useQueryClient();
  const { data, isLoading } = useQuery({
    queryKey: ["driver-tasks"],
    queryFn: getDriverTasks,
  });

  const startMutation = useMutation({
    mutationFn: (id: number) => startTask(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["driver-tasks"] });
    },
    onError: () => message.error("Не удалось начать задачу"),
  });

  const completeMutation = useMutation({
    mutationFn: (id: number) => completeTask(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["driver-tasks"] });
    },
    onError: () => message.error("Не удалось завершить задачу"),
  });

  const incidentMutation = useMutation({
    mutationFn: (payload: IncidentCreatePayload) => createDriverIncident(payload),
    onSuccess: () => {
      message.success("Инцидент отправлен диспетчеру");
      incidentForm.resetFields();
    },
    onError: () => message.error("Не удалось отправить инцидент"),
  });

  const locationMutation = useMutation({
    mutationFn: (task: DriverTask) => {
      if (!task.vehicle_id) {
        return Promise.reject(new Error("Нет назначенного ТС"));
      }
      // Generate random location along a simulated route
      // Base coordinates (Moscow area) with random offset
      const baseLat = 55.75 + (Math.random() - 0.5) * 0.2;
      const baseLon = 37.62 + (Math.random() - 0.5) * 0.3;
      const speed = 40 + Math.random() * 50; // 40-90 km/h
      const fuel = 30 + Math.random() * 60; // 30-90%

      return pushDriverLocation({
        vehicle_id: task.vehicle_id,
        order_id: task.order_id,
        latitude: Number(baseLat.toFixed(6)),
        longitude: Number(baseLon.toFixed(6)),
        speed: Number(speed.toFixed(1)),
        fuel_level: Number(fuel.toFixed(1)),
      });
    },
    onSuccess: (_, task) => {
      message.success(`Локация отправлена для ТС #${task.vehicle_id}`);
      queryClient.invalidateQueries({ queryKey: ["tracking"] });
    },
    onError: (err: any) => message.error(err?.message ?? "Не удалось отправить локацию"),
  });

  return (
    <Space direction="vertical" style={{ width: "100%" }} size="large">
      <Typography.Title level={3} style={{ color: "#fff" }}>
        Водитель: Задачи
      </Typography.Title>
      <Card bordered={false} style={{ background: "rgba(255,255,255,0.04)" }}>
        <List
          loading={isLoading}
          itemLayout="horizontal"
          dataSource={data ?? []}
          renderItem={(item) => (
            <List.Item
              actions={[
                // Показываем "Ожидание оплаты" если не оплачено и задача новая
                item.status_name === "new" && !item.is_paid ? (
                  <Tag key="waiting" color="orange" icon={<ClockCircleOutlined />}>
                    Ожидание оплаты
                  </Tag>
                ) : null,
                // Кнопка "Начать" только если оплачено
                item.status_name === "new" && item.is_paid ? (
                  <Button
                    key="start"
                    type="primary"
                    size="small"
                    onClick={() => startMutation.mutate(item.id)}
                    loading={startMutation.isLoading}
                  >
                    Начать
                  </Button>
                ) : null,
                // Кнопка локации
                item.status_name === "in_progress" ? (
                  <Tooltip key="location" title="Отправить текущую локацию">
                    <Button
                      type="link"
                      size="small"
                      icon={<EnvironmentOutlined />}
                      onClick={() => locationMutation.mutate(item)}
                      disabled={!item.vehicle_id || locationMutation.isLoading}
                      loading={locationMutation.isLoading}
                    >
                      Локация
                    </Button>
                  </Tooltip>
                ) : null,
                // Кнопка завершения
                item.status_name === "in_progress" ? (
                  <Button
                    key="complete"
                    type="link"
                    size="small"
                    onClick={() => completeMutation.mutate(item.id)}
                    loading={completeMutation.isLoading}
                  >
                    Завершить
                  </Button>
                ) : null,
              ].filter(Boolean)}
            >
              <List.Item.Meta
                title={<span style={{ color: "#fff" }}>{item.title}</span>}
                description={
                  <span style={{ color: "#c7d6ff" }}>
                    Задача #{item.id} · Заказ #{item.order_id}
                    {item.vehicle_id && ` · ТС #${item.vehicle_id}`}
                  </span>
                }
              />
              <Space>
                <Tag color={statusColor[item.status_name] ?? "default"}>
                  {item.status_name === "new" && !item.is_paid 
                    ? "Ожидание оплаты" 
                    : statusLabels[item.status_name] ?? item.status_name}
                </Tag>
                {item.is_paid && <Tag color="green">Оплачено</Tag>}
              </Space>
            </List.Item>
          )}
        />
      </Card>
      <Card bordered={false} style={{ background: "rgba(255,255,255,0.04)" }} title="Сообщить об инциденте">
        <Form
          layout="vertical"
          form={incidentForm}
          onFinish={(values) => incidentMutation.mutate(values as IncidentCreatePayload)}
        >
          <Form.Item name="order_id" label="ID заказа (опционально)">
            <InputNumber min={1} style={{ width: "100%" }} placeholder="Укажите, если связано с заказом" />
          </Form.Item>
          <Form.Item
            name="title"
            label="Краткое описание"
            rules={[{ required: true, message: "Введите заголовок" }]}
          >
            <Input placeholder="Например, поломка, ДТП, задержка" />
          </Form.Item>
          <Form.Item name="description" label="Детали">
            <Input.TextArea rows={2} placeholder="Что произошло? Какие действия предприняты?" />
          </Form.Item>
          <Form.Item name="severity" label="Важность (1-5)">
            <InputNumber min={1} max={5} style={{ width: "100%" }} />
          </Form.Item>
          <Space>
            <Button type="primary" htmlType="submit" loading={incidentMutation.isLoading}>
              Отправить
            </Button>
            <Button onClick={() => incidentForm.resetFields()}>Сбросить</Button>
          </Space>
        </Form>
      </Card>
    </Space>
  );
};

export default DriverTasks;
