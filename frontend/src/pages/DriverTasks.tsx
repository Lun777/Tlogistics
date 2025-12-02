import { Button, Card, Form, Input, InputNumber, List, Space, Tag, Typography, message } from "antd";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { completeTask, getDriverTasks, startTask } from "../api/tasks";
import { createDriverIncident, IncidentCreatePayload } from "../api/incidents";

const statusColor: Record<string, string> = {
  new: "blue",
  in_progress: "gold",
  done: "green",
};

const statusLabels: Record<string, string> = {
  new: "Новая",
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
                <Button
                  key="start"
                  type="link"
                  size="small"
                  onClick={() => startMutation.mutate(item.id)}
                  disabled={item.status_name !== "new" || startMutation.isLoading}
                >
                  Начать
                </Button>,
                <Button
                  key="complete"
                  type="link"
                  size="small"
                  onClick={() => completeMutation.mutate(item.id)}
                  disabled={item.status_name !== "in_progress" || completeMutation.isLoading}
                >
                  Завершить
                </Button>,
              ]}
            >
              <List.Item.Meta
                title={<span style={{ color: "#fff" }}>{item.title}</span>}
                description={<span style={{ color: "#c7d6ff" }}>Задача #{item.id}</span>}
              />
              <Tag color={statusColor[item.status_name] ?? "default"}>
                {statusLabels[item.status_name] ?? item.status_name}
              </Tag>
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
