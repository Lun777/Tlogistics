import {
  Button,
  Card,
  Form,
  Input,
  InputNumber,
  Modal,
  Select,
  Space,
  Table,
  TableColumnsType,
  Tag,
  Typography,
  message,
} from "antd";
import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { registerEmployee } from "../api/auth";
import { deleteUser, getUsers, updateUserStatus } from "../api/users";
import { Role, User } from "../types";
import { Vehicle, VehicleType, createVehicle, getVehicleTypes, getVehicles } from "../api/vehicles";

const roleLabels: Record<Role, string> = {
  admin: "Администратор",
  customer: "Клиент",
  manager: "Менеджер",
  dispatcher: "Диспетчер",
  accountant: "Бухгалтер",
  driver: "Водитель",
};

const AdminPage = () => {
  const [form] = Form.useForm();
  const [vehicleForm] = Form.useForm();
  const queryClient = useQueryClient();
  const [modalOpen, setModalOpen] = useState(false);
  const [vehicleModalOpen, setVehicleModalOpen] = useState(false);

  const { data: users, isLoading } = useQuery<User[]>({
    queryKey: ["admin-users"],
    queryFn: getUsers,
  });

  const { data: vehicles, isLoading: isVehiclesLoading } = useQuery<Vehicle[]>({
    queryKey: ["admin-vehicles"],
    queryFn: getVehicles,
  });

  const { data: vehicleTypes, isLoading: isVehicleTypesLoading } = useQuery<VehicleType[]>({
    queryKey: ["vehicle-types"],
    queryFn: getVehicleTypes,
  });

  const createUser = useMutation({
    mutationFn: registerEmployee,
    onSuccess: () => {
      message.success("Пользователь создан");
      form.resetFields();
      setModalOpen(false);
      queryClient.invalidateQueries({ queryKey: ["admin-users"] });
    },
    onError: (error: any) =>
      message.error(error?.response?.data?.detail ?? "Не удалось создать пользователя"),
  });

  const statusMutation = useMutation({
    mutationFn: ({ id, isActive }: { id: number; isActive: boolean }) => updateUserStatus(id, isActive),
    onSuccess: () => {
      message.success("Статус обновлен");
      queryClient.invalidateQueries({ queryKey: ["admin-users"] });
    },
    onError: (error: any) => {
      message.error(error?.response?.data?.detail ?? "Не удалось изменить статус");
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: number) => deleteUser(id),
    onSuccess: () => {
      message.success("Пользователь удален");
      queryClient.invalidateQueries({ queryKey: ["admin-users"] });
    },
    onError: (error: any) => {
      message.error(error?.response?.data?.detail ?? "Не удалось удалить пользователя");
    },
  });

  const columns: TableColumnsType<User> = [
    {
      title: "Email",
      dataIndex: "email",
    },
    {
      title: "Роль",
      dataIndex: "role",
      render: (role: Role) => roleLabels[role] ?? role,
    },
    {
      title: "ФИО",
      dataIndex: ["data", "full_name"],
      render: (value: string | undefined) => value ?? "—",
    },
    {
      title: "Телефон",
      dataIndex: ["data", "phone"],
      render: (value: string | undefined) => value ?? "—",
    },
    {
      title: "Статус",
      render: (_: unknown, record: User) => (
        <Tag color={record.is_active ? "green" : "red"}>
          {record.is_active ? "Активен" : "Отключен"}
        </Tag>
      ),
    },
    {
      title: "Действия",
      render: (_: unknown, record: User) => (
        <Space>
          <Button
            size="small"
            onClick={() =>
              statusMutation.mutate({ id: record.id, isActive: !record.is_active })
            }
          >
            {record.is_active ? "Заблокировать" : "Разблокировать"}
          </Button>
          <Button
            size="small"
            danger
            onClick={() => deleteMutation.mutate(record.id)}
            disabled={record.role === "admin"}
          >
            Удалить
          </Button>
        </Space>
      ),
    },
  ];

  const vehicleTypeOptions = useMemo(
    () => vehicleTypes?.map((t) => ({ label: `${t.name} (${t.base_tariff}₽)`, value: t.id })) ?? [],
    [vehicleTypes],
  );

  const vehicleColumns: TableColumnsType<Vehicle> = [
    {
      title: "Госномер",
      dataIndex: "license_plate",
    },
    {
      title: "Тип",
      dataIndex: ["vehicle_type", "name"],
      render: (_: unknown, record) => record.vehicle_type?.name ?? `ID ${record.vehicle_type_id}`,
    },
    {
      title: "Грузопод., кг",
      dataIndex: "capacity_weight",
    },
    {
      title: "Объем, м³",
      dataIndex: "capacity_volume",
    },
    {
      title: "Год",
      dataIndex: "year_of_manufacture",
    },
    {
      title: "Статус",
      render: (_: unknown, record) => (
        <Tag color={record.is_available ? "green" : "red"}>
          {record.is_available ? "Доступен" : "Занят"}
        </Tag>
      ),
    },
  ];

  const createVehicleMutation = useMutation({
    mutationFn: createVehicle,
    onSuccess: () => {
      message.success("Транспорт добавлен");
      vehicleForm.resetFields();
      setVehicleModalOpen(false);
      queryClient.invalidateQueries({ queryKey: ["admin-vehicles"] });
    },
    onError: (error: any) =>
      message.error(error?.response?.data?.detail ?? "Не удалось добавить транспорт"),
  });

  return (
    <Space direction="vertical" style={{ width: "100%" }} size="large">
      <Card
        title="Админ: пользователи"
        bordered={false}
        style={{ background: "rgba(255,255,255,0.04)" }}
        extra={
          <Button type="primary" onClick={() => setModalOpen(true)}>
            Создать пользователя
          </Button>
        }
      >
        <Typography.Paragraph style={{ color: "#c7d6ff" }}>
          Список пользователей. Создание новых сотрудников доступно только администратору.
        </Typography.Paragraph>
        <Table<User>
          rowKey="id"
          loading={isLoading}
          dataSource={users ?? []}
          pagination={false}
          columns={columns}
        />
      </Card>

      <Card
        title="Админ: транспорт"
        bordered={false}
        style={{ background: "rgba(255,255,255,0.04)" }}
        extra={
          <Button type="primary" onClick={() => setVehicleModalOpen(true)}>
            Добавить транспорт
          </Button>
        }
      >
        <Typography.Paragraph style={{ color: "#c7d6ff" }}>
          Список транспортных средств. Добавление доступно только администратору.
        </Typography.Paragraph>
        <Table<Vehicle>
          rowKey="id"
          loading={isVehiclesLoading}
          dataSource={vehicles ?? []}
          pagination={false}
          columns={vehicleColumns}
        />
      </Card>

      <Modal
        title="Создание пользователя"
        open={modalOpen}
        onCancel={() => setModalOpen(false)}
        okText="Создать"
        cancelText="Отмена"
        confirmLoading={createUser.isLoading}
        onOk={() => form.submit()}
        destroyOnClose
      >
        <Form layout="vertical" form={form} onFinish={(values) => createUser.mutate(values)}>
          <Form.Item name="email" label="Email" rules={[{ required: true, type: "email" }]}>
            <Input />
          </Form.Item>
          <Form.Item
            name="password"
            label="Пароль"
            rules={[{ required: true, min: 6, message: "Не менее 6 символов" }]}
          >
            <Input.Password />
          </Form.Item>
          <Form.Item name="full_name" label="ФИО" rules={[{ required: true }]}>
            <Input />
          </Form.Item>
          <Form.Item name="phone" label="Телефон" rules={[{ required: true }]}>
            <Input />
          </Form.Item>
          <Form.Item name="role" label="Роль" rules={[{ required: true }]}>
            <Select
              options={[
                { value: "manager", label: "Менеджер" },
                { value: "dispatcher", label: "Диспетчер" },
                { value: "accountant", label: "Бухгалтер" },
                { value: "driver", label: "Водитель" },
              ]}
            />
          </Form.Item>
        </Form>
      </Modal>

      <Modal
        title="Добавление транспорта"
        open={vehicleModalOpen}
        onCancel={() => setVehicleModalOpen(false)}
        okText="Добавить"
        cancelText="Отмена"
        confirmLoading={createVehicleMutation.isLoading}
        onOk={() => vehicleForm.submit()}
        destroyOnClose
      >
        <Form
          layout="vertical"
          form={vehicleForm}
          onFinish={(values) => createVehicleMutation.mutate(values)}
        >
          <Form.Item
            name="license_plate"
            label="Госномер"
            rules={[{ required: true, message: "Укажите госномер" }]}
          >
            <Input placeholder="А123БВ777" />
          </Form.Item>
          <Form.Item
            name="vehicle_type_id"
            label="Тип транспорта"
            rules={[{ required: true, message: "Выберите тип" }]}
          >
            <Select
              loading={isVehicleTypesLoading}
              options={vehicleTypeOptions}
              placeholder="Выберите тип"
              showSearch
              optionFilterProp="label"
            />
          </Form.Item>
          <Form.Item
            name="capacity_weight"
            label="Грузоподъемность, кг"
            rules={[{ required: true, message: "Укажите грузоподъемность" }]}
          >
            <InputNumber min={0.1} style={{ width: "100%" }} />
          </Form.Item>
          <Form.Item
            name="capacity_volume"
            label="Объем, м³"
            rules={[{ required: true, message: "Укажите объем" }]}
          >
            <InputNumber min={0.1} step={0.1} style={{ width: "100%" }} />
          </Form.Item>
          <Form.Item
            name="year_of_manufacture"
            label="Год выпуска"
            rules={[{ required: true, message: "Укажите год выпуска" }]}
          >
            <InputNumber min={1900} max={2100} style={{ width: "100%" }} />
          </Form.Item>
          <Form.Item name="is_available" label="Статус" initialValue={true}>
            <Select
              options={[
                { value: true, label: "Доступен" },
                { value: false, label: "Занят" },
              ]}
            />
          </Form.Item>
        </Form>
      </Modal>
    </Space>
  );
};

export default AdminPage;
