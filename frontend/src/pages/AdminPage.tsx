import {
  Button,
  Card,
  Col,
  DatePicker,
  Form,
  Input,
  InputNumber,
  Modal,
  Popconfirm,
  Row,
  Select,
  Space,
  Table,
  TableColumnsType,
  Tag,
  Typography,
  message,
} from "antd";
import { DeleteOutlined, EditOutlined, PlusOutlined } from "@ant-design/icons";
import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import dayjs from "dayjs";

import { registerEmployee } from "../api/auth";
import { deleteUser, getUsers, updateUserStatus } from "../api/users";
import { Role, User } from "../types";
import {
  Vehicle,
  VehicleType,
  Tariff,
  createVehicle,
  getVehicleTypes,
  getVehicles,
  createVehicleType,
  updateVehicleType,
  deleteVehicleType,
  getTariffs,
  createTariff,
  updateTariff,
  deleteTariff,
} from "../api/vehicles";
import {
  CargoType,
  getCargoTypes,
  createCargoType,
  updateCargoType,
  deleteCargoType,
} from "../api/cargoTypes";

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
  const [vehicleTypeForm] = Form.useForm();
  const [cargoTypeForm] = Form.useForm();
  const [tariffForm] = Form.useForm();
  const queryClient = useQueryClient();

  // Modal states
  const [modalOpen, setModalOpen] = useState(false);
  const [vehicleModalOpen, setVehicleModalOpen] = useState(false);
  const [vehicleTypeModalOpen, setVehicleTypeModalOpen] = useState(false);
  const [cargoTypeModalOpen, setCargoTypeModalOpen] = useState(false);
  const [tariffModalOpen, setTariffModalOpen] = useState(false);

  // Edit states
  const [editingVehicleType, setEditingVehicleType] = useState<VehicleType | null>(null);
  const [editingCargoType, setEditingCargoType] = useState<CargoType | null>(null);
  const [editingTariff, setEditingTariff] = useState<Tariff | null>(null);

  // Queries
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

  const { data: cargoTypes, isLoading: isCargoTypesLoading } = useQuery<CargoType[]>({
    queryKey: ["cargo-types"],
    queryFn: getCargoTypes,
  });

  const { data: tariffs, isLoading: isTariffsLoading } = useQuery<Tariff[]>({
    queryKey: ["tariffs"],
    queryFn: getTariffs,
  });

  // User mutations
  const createUserMutation = useMutation({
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
    onError: (error: any) => message.error(error?.response?.data?.detail ?? "Не удалось изменить статус"),
  });

  const deleteUserMutation = useMutation({
    mutationFn: (id: number) => deleteUser(id),
    onSuccess: () => {
      message.success("Пользователь удален");
      queryClient.invalidateQueries({ queryKey: ["admin-users"] });
    },
    onError: (error: any) => message.error(error?.response?.data?.detail ?? "Не удалось удалить пользователя"),
  });

  // Vehicle mutations
  const createVehicleMutation = useMutation({
    mutationFn: createVehicle,
    onSuccess: () => {
      message.success("Транспорт добавлен");
      vehicleForm.resetFields();
      setVehicleModalOpen(false);
      queryClient.invalidateQueries({ queryKey: ["admin-vehicles"] });
    },
    onError: (error: any) => message.error(error?.response?.data?.detail ?? "Не удалось добавить транспорт"),
  });

  // Vehicle Type mutations
  const createVehicleTypeMutation = useMutation({
    mutationFn: createVehicleType,
    onSuccess: () => {
      message.success("Тип транспорта добавлен");
      vehicleTypeForm.resetFields();
      setVehicleTypeModalOpen(false);
      setEditingVehicleType(null);
      queryClient.invalidateQueries({ queryKey: ["vehicle-types"] });
    },
    onError: (error: any) => message.error(error?.response?.data?.detail ?? "Не удалось добавить тип"),
  });

  const updateVehicleTypeMutation = useMutation({
    mutationFn: ({ id, payload }: { id: number; payload: any }) => updateVehicleType(id, payload),
    onSuccess: () => {
      message.success("Тип транспорта обновлен");
      vehicleTypeForm.resetFields();
      setVehicleTypeModalOpen(false);
      setEditingVehicleType(null);
      queryClient.invalidateQueries({ queryKey: ["vehicle-types"] });
    },
    onError: (error: any) => message.error(error?.response?.data?.detail ?? "Не удалось обновить тип"),
  });

  const deleteVehicleTypeMutation = useMutation({
    mutationFn: deleteVehicleType,
    onSuccess: () => {
      message.success("Тип транспорта удален");
      queryClient.invalidateQueries({ queryKey: ["vehicle-types"] });
    },
    onError: (error: any) => message.error(error?.response?.data?.detail ?? "Не удалось удалить тип"),
  });

  // Cargo Type mutations
  const createCargoTypeMutation = useMutation({
    mutationFn: createCargoType,
    onSuccess: () => {
      message.success("Тип груза добавлен");
      cargoTypeForm.resetFields();
      setCargoTypeModalOpen(false);
      setEditingCargoType(null);
      queryClient.invalidateQueries({ queryKey: ["cargo-types"] });
    },
    onError: (error: any) => message.error(error?.response?.data?.detail ?? "Не удалось добавить тип груза"),
  });

  const updateCargoTypeMutation = useMutation({
    mutationFn: ({ id, payload }: { id: number; payload: any }) => updateCargoType(id, payload),
    onSuccess: () => {
      message.success("Тип груза обновлен");
      cargoTypeForm.resetFields();
      setCargoTypeModalOpen(false);
      setEditingCargoType(null);
      queryClient.invalidateQueries({ queryKey: ["cargo-types"] });
    },
    onError: (error: any) => message.error(error?.response?.data?.detail ?? "Не удалось обновить тип груза"),
  });

  const deleteCargoTypeMutation = useMutation({
    mutationFn: deleteCargoType,
    onSuccess: () => {
      message.success("Тип груза удален");
      queryClient.invalidateQueries({ queryKey: ["cargo-types"] });
    },
    onError: (error: any) => message.error(error?.response?.data?.detail ?? "Не удалось удалить тип груза"),
  });

  // Tariff mutations
  const createTariffMutation = useMutation({
    mutationFn: (values: any) => {
      const payload = {
        ...values,
        active_from: values.active_from.format("YYYY-MM-DD"),
        active_until: values.active_until.format("YYYY-MM-DD"),
      };
      return createTariff(payload);
    },
    onSuccess: () => {
      message.success("Тариф добавлен");
      tariffForm.resetFields();
      setTariffModalOpen(false);
      setEditingTariff(null);
      queryClient.invalidateQueries({ queryKey: ["tariffs"] });
    },
    onError: (error: any) => message.error(error?.response?.data?.detail ?? "Не удалось добавить тариф"),
  });

  const updateTariffMutation = useMutation({
    mutationFn: ({ id, values }: { id: number; values: any }) => {
      const payload: any = {};
      if (values.price !== undefined) payload.price = values.price;
      if (values.min_cost !== undefined) payload.min_cost = values.min_cost;
      if (values.active_from) payload.active_from = values.active_from.format("YYYY-MM-DD");
      if (values.active_until) payload.active_until = values.active_until.format("YYYY-MM-DD");
      return updateTariff(id, payload);
    },
    onSuccess: () => {
      message.success("Тариф обновлен");
      tariffForm.resetFields();
      setTariffModalOpen(false);
      setEditingTariff(null);
      queryClient.invalidateQueries({ queryKey: ["tariffs"] });
    },
    onError: (error: any) => message.error(error?.response?.data?.detail ?? "Не удалось обновить тариф"),
  });

  const deleteTariffMutation = useMutation({
    mutationFn: deleteTariff,
    onSuccess: () => {
      message.success("Тариф удален");
      queryClient.invalidateQueries({ queryKey: ["tariffs"] });
    },
    onError: (error: any) => message.error(error?.response?.data?.detail ?? "Не удалось удалить тариф"),
  });

  // Options
  const vehicleTypeOptions = useMemo(
    () => vehicleTypes?.map((t) => ({ label: `${t.name} (${t.base_tariff}₽/км)`, value: t.id })) ?? [],
    [vehicleTypes],
  );

  const cargoTypeOptions = useMemo(
    () => cargoTypes?.map((t) => ({ label: `${t.name} (×${t.tariff_coef})`, value: t.id })) ?? [],
    [cargoTypes],
  );

  // Columns
  const userColumns: TableColumnsType<User> = [
    { title: "Email", dataIndex: "email" },
    { title: "Роль", dataIndex: "role", render: (role: Role) => roleLabels[role] ?? role },
    { title: "ФИО", dataIndex: ["data", "full_name"], render: (v) => v ?? "—" },
    { title: "Телефон", dataIndex: ["data", "phone"], render: (v) => v ?? "—" },
    {
      title: "Статус",
      render: (_, r) => <Tag color={r.is_active ? "green" : "red"}>{r.is_active ? "Активен" : "Отключен"}</Tag>,
    },
    {
      title: "Действия",
      render: (_, r) => (
        <Space>
          <Button size="small" onClick={() => statusMutation.mutate({ id: r.id, isActive: !r.is_active })}>
            {r.is_active ? "Заблокировать" : "Разблокировать"}
          </Button>
          <Button size="small" danger onClick={() => deleteUserMutation.mutate(r.id)} disabled={r.role === "admin"}>
            Удалить
          </Button>
        </Space>
      ),
    },
  ];

  const vehicleColumns: TableColumnsType<Vehicle> = [
    { title: "Госномер", dataIndex: "license_plate" },
    { title: "Тип", render: (_, r) => r.vehicle_type?.name ?? `ID ${r.vehicle_type_id}` },
    { title: "Грузопод., кг", dataIndex: "capacity_weight" },
    { title: "Объем, м³", dataIndex: "capacity_volume" },
    { title: "Год", dataIndex: "year_of_manufacture" },
    { title: "Статус", render: (_, r) => <Tag color={r.is_available ? "green" : "red"}>{r.is_available ? "Доступен" : "Занят"}</Tag> },
  ];

  const vehicleTypeColumns: TableColumnsType<VehicleType> = [
    { title: "ID", dataIndex: "id", width: 60 },
    { title: "Название", dataIndex: "name" },
    { title: "Базовый тариф (₽/км)", dataIndex: "base_tariff" },
    {
      title: "Действия",
      width: 150,
      render: (_, r) => (
        <Space>
          <Button
            size="small"
            icon={<EditOutlined />}
            onClick={() => {
              setEditingVehicleType(r);
              vehicleTypeForm.setFieldsValue(r);
              setVehicleTypeModalOpen(true);
            }}
          />
          <Popconfirm title="Удалить тип транспорта?" onConfirm={() => deleteVehicleTypeMutation.mutate(r.id)}>
            <Button size="small" danger icon={<DeleteOutlined />} />
          </Popconfirm>
        </Space>
      ),
    },
  ];

  const cargoTypeColumns: TableColumnsType<CargoType> = [
    { title: "ID", dataIndex: "id", width: 60 },
    { title: "Название", dataIndex: "name" },
    { title: "Коэффициент", dataIndex: "tariff_coef" },
    {
      title: "Действия",
      width: 150,
      render: (_, r) => (
        <Space>
          <Button
            size="small"
            icon={<EditOutlined />}
            onClick={() => {
              setEditingCargoType(r);
              cargoTypeForm.setFieldsValue(r);
              setCargoTypeModalOpen(true);
            }}
          />
          <Popconfirm title="Удалить тип груза?" onConfirm={() => deleteCargoTypeMutation.mutate(r.id)}>
            <Button size="small" danger icon={<DeleteOutlined />} />
          </Popconfirm>
        </Space>
      ),
    },
  ];

  const tariffColumns: TableColumnsType<Tariff> = [
    { title: "ID", dataIndex: "id", width: 60 },
    { title: "Тип транспорта", dataIndex: "vehicle_type_name", render: (v, r) => v ?? `ID ${r.vehicle_type_id}` },
    { title: "Тип груза", dataIndex: "cargo_type_name", render: (v, r) => v ?? `ID ${r.cargo_type_id}` },
    { title: "Цена (₽/км)", dataIndex: "price" },
    { title: "Мин. стоимость", dataIndex: "min_cost" },
    { title: "Действует с", dataIndex: "active_from" },
    { title: "Действует до", dataIndex: "active_until" },
    {
      title: "Действия",
      width: 150,
      render: (_, r) => (
        <Space>
          <Button
            size="small"
            icon={<EditOutlined />}
            onClick={() => {
              setEditingTariff(r);
              tariffForm.setFieldsValue({
                ...r,
                active_from: dayjs(r.active_from),
                active_until: dayjs(r.active_until),
              });
              setTariffModalOpen(true);
            }}
          />
          <Popconfirm title="Удалить тариф?" onConfirm={() => deleteTariffMutation.mutate(r.id)}>
            <Button size="small" danger icon={<DeleteOutlined />} />
          </Popconfirm>
        </Space>
      ),
    },
  ];

  return (
    <Space direction="vertical" style={{ width: "100%" }} size="large">
      {/* Users */}
      <Card
        title="Пользователи"
        bordered={false}
        style={{ background: "rgba(255,255,255,0.04)" }}
        extra={<Button type="primary" icon={<PlusOutlined />} onClick={() => setModalOpen(true)}>Создать</Button>}
      >
        <Table<User> rowKey="id" loading={isLoading} dataSource={users ?? []} pagination={false} columns={userColumns} size="small" />
      </Card>

      {/* Vehicles */}
      <Card
        title="Транспорт"
        bordered={false}
        style={{ background: "rgba(255,255,255,0.04)" }}
        extra={<Button type="primary" icon={<PlusOutlined />} onClick={() => setVehicleModalOpen(true)}>Добавить</Button>}
      >
        <Table<Vehicle> rowKey="id" loading={isVehiclesLoading} dataSource={vehicles ?? []} pagination={false} columns={vehicleColumns} size="small" />
      </Card>

      {/* Vehicle Types & Cargo Types */}
      <Row gutter={16}>
        <Col xs={24} md={12}>
          <Card
            title="Типы транспорта"
            bordered={false}
            style={{ background: "rgba(255,255,255,0.04)" }}
            extra={<Button type="primary" icon={<PlusOutlined />} onClick={() => { setEditingVehicleType(null); vehicleTypeForm.resetFields(); setVehicleTypeModalOpen(true); }}>Добавить</Button>}
          >
            <Table<VehicleType> rowKey="id" loading={isVehicleTypesLoading} dataSource={vehicleTypes ?? []} pagination={false} columns={vehicleTypeColumns} size="small" />
          </Card>
        </Col>
        <Col xs={24} md={12}>
          <Card
            title="Типы грузов"
            bordered={false}
            style={{ background: "rgba(255,255,255,0.04)" }}
            extra={<Button type="primary" icon={<PlusOutlined />} onClick={() => { setEditingCargoType(null); cargoTypeForm.resetFields(); setCargoTypeModalOpen(true); }}>Добавить</Button>}
          >
            <Table<CargoType> rowKey="id" loading={isCargoTypesLoading} dataSource={cargoTypes ?? []} pagination={false} columns={cargoTypeColumns} size="small" />
          </Card>
        </Col>
      </Row>

      {/* Tariffs */}
      <Card
        title="Тарифы"
        bordered={false}
        style={{ background: "rgba(255,255,255,0.04)" }}
        extra={<Button type="primary" icon={<PlusOutlined />} onClick={() => { setEditingTariff(null); tariffForm.resetFields(); setTariffModalOpen(true); }}>Добавить</Button>}
      >
        <Typography.Paragraph style={{ color: "#c7d6ff" }}>
          Стоимость = (Цена × Расстояние × Коэффициент груза), но не менее минимальной стоимости.
        </Typography.Paragraph>
        <Table<Tariff> rowKey="id" loading={isTariffsLoading} dataSource={tariffs ?? []} pagination={false} columns={tariffColumns} size="small" />
      </Card>

      {/* User Modal */}
      <Modal title="Создание пользователя" open={modalOpen} onCancel={() => setModalOpen(false)} okText="Создать" cancelText="Отмена" confirmLoading={createUserMutation.isLoading} onOk={() => form.submit()} destroyOnClose>
        <Form layout="vertical" form={form} onFinish={(v) => createUserMutation.mutate(v)}>
          <Form.Item name="email" label="Email" rules={[{ required: true, type: "email" }]}><Input /></Form.Item>
          <Form.Item name="password" label="Пароль" rules={[{ required: true, min: 6 }]}><Input.Password /></Form.Item>
          <Form.Item name="full_name" label="ФИО" rules={[{ required: true }]}><Input /></Form.Item>
          <Form.Item name="phone" label="Телефон" rules={[{ required: true }]}><Input /></Form.Item>
          <Form.Item name="role" label="Роль" rules={[{ required: true }]}>
            <Select options={[{ value: "manager", label: "Менеджер" }, { value: "dispatcher", label: "Диспетчер" }, { value: "accountant", label: "Бухгалтер" }, { value: "driver", label: "Водитель" }]} />
          </Form.Item>
        </Form>
      </Modal>

      {/* Vehicle Modal */}
      <Modal title="Добавление транспорта" open={vehicleModalOpen} onCancel={() => setVehicleModalOpen(false)} okText="Добавить" cancelText="Отмена" confirmLoading={createVehicleMutation.isLoading} onOk={() => vehicleForm.submit()} destroyOnClose>
        <Form layout="vertical" form={vehicleForm} onFinish={(v) => createVehicleMutation.mutate(v)}>
          <Form.Item name="license_plate" label="Госномер" rules={[{ required: true }]}><Input placeholder="А123БВ777" /></Form.Item>
          <Form.Item name="vehicle_type_id" label="Тип транспорта" rules={[{ required: true }]}>
            <Select loading={isVehicleTypesLoading} options={vehicleTypeOptions} placeholder="Выберите тип" showSearch optionFilterProp="label" />
          </Form.Item>
          <Form.Item name="capacity_weight" label="Грузоподъемность, кг" rules={[{ required: true }]}><InputNumber min={0.1} style={{ width: "100%" }} /></Form.Item>
          <Form.Item name="capacity_volume" label="Объем, м³" rules={[{ required: true }]}><InputNumber min={0.1} step={0.1} style={{ width: "100%" }} /></Form.Item>
          <Form.Item name="year_of_manufacture" label="Год выпуска" rules={[{ required: true }]}><InputNumber min={1900} max={2100} style={{ width: "100%" }} /></Form.Item>
          <Form.Item name="is_available" label="Статус" initialValue={true}>
            <Select options={[{ value: true, label: "Доступен" }, { value: false, label: "Занят" }]} />
          </Form.Item>
        </Form>
      </Modal>

      {/* Vehicle Type Modal */}
      <Modal
        title={editingVehicleType ? "Редактирование типа транспорта" : "Добавление типа транспорта"}
        open={vehicleTypeModalOpen}
        onCancel={() => { setVehicleTypeModalOpen(false); setEditingVehicleType(null); }}
        okText={editingVehicleType ? "Сохранить" : "Добавить"}
        cancelText="Отмена"
        confirmLoading={createVehicleTypeMutation.isLoading || updateVehicleTypeMutation.isLoading}
        onOk={() => vehicleTypeForm.submit()}
        destroyOnClose
      >
        <Form
          layout="vertical"
          form={vehicleTypeForm}
          onFinish={(v) => editingVehicleType ? updateVehicleTypeMutation.mutate({ id: editingVehicleType.id, payload: v }) : createVehicleTypeMutation.mutate(v)}
        >
          <Form.Item name="name" label="Название" rules={[{ required: true }]}><Input placeholder="Например: Фура, Газель" /></Form.Item>
          <Form.Item name="base_tariff" label="Базовый тариф (₽/км)" rules={[{ required: true }]}><InputNumber min={0.01} step={0.01} style={{ width: "100%" }} /></Form.Item>
        </Form>
      </Modal>

      {/* Cargo Type Modal */}
      <Modal
        title={editingCargoType ? "Редактирование типа груза" : "Добавление типа груза"}
        open={cargoTypeModalOpen}
        onCancel={() => { setCargoTypeModalOpen(false); setEditingCargoType(null); }}
        okText={editingCargoType ? "Сохранить" : "Добавить"}
        cancelText="Отмена"
        confirmLoading={createCargoTypeMutation.isLoading || updateCargoTypeMutation.isLoading}
        onOk={() => cargoTypeForm.submit()}
        destroyOnClose
      >
        <Form
          layout="vertical"
          form={cargoTypeForm}
          onFinish={(v) => editingCargoType ? updateCargoTypeMutation.mutate({ id: editingCargoType.id, payload: v }) : createCargoTypeMutation.mutate(v)}
        >
          <Form.Item name="name" label="Название" rules={[{ required: true }]}><Input placeholder="Например: Хрупкий, Опасный" /></Form.Item>
          <Form.Item name="tariff_coef" label="Коэффициент" rules={[{ required: true }]} extra="Множитель к базовой цене (1.0 = без наценки)">
            <InputNumber min={0.1} step={0.1} style={{ width: "100%" }} />
          </Form.Item>
        </Form>
      </Modal>

      {/* Tariff Modal */}
      <Modal
        title={editingTariff ? "Редактирование тарифа" : "Добавление тарифа"}
        open={tariffModalOpen}
        onCancel={() => { setTariffModalOpen(false); setEditingTariff(null); }}
        okText={editingTariff ? "Сохранить" : "Добавить"}
        cancelText="Отмена"
        confirmLoading={createTariffMutation.isLoading || updateTariffMutation.isLoading}
        onOk={() => tariffForm.submit()}
        destroyOnClose
      >
        <Form
          layout="vertical"
          form={tariffForm}
          onFinish={(v) => editingTariff ? updateTariffMutation.mutate({ id: editingTariff.id, values: v }) : createTariffMutation.mutate(v)}
        >
          {!editingTariff && (
            <>
              <Form.Item name="vehicle_type_id" label="Тип транспорта" rules={[{ required: true }]}>
                <Select options={vehicleTypeOptions} placeholder="Выберите тип" showSearch optionFilterProp="label" />
              </Form.Item>
              <Form.Item name="cargo_type_id" label="Тип груза" rules={[{ required: true }]}>
                <Select options={cargoTypeOptions} placeholder="Выберите тип" showSearch optionFilterProp="label" />
              </Form.Item>
            </>
          )}
          <Form.Item name="price" label="Цена (₽/км)" rules={[{ required: !editingTariff }]}><InputNumber min={0.01} step={0.01} style={{ width: "100%" }} /></Form.Item>
          <Form.Item name="min_cost" label="Минимальная стоимость (₽)" rules={[{ required: !editingTariff }]}><InputNumber min={0} style={{ width: "100%" }} /></Form.Item>
          <Form.Item name="active_from" label="Действует с" rules={[{ required: !editingTariff }]}><DatePicker style={{ width: "100%" }} /></Form.Item>
          <Form.Item name="active_until" label="Действует до" rules={[{ required: !editingTariff }]}><DatePicker style={{ width: "100%" }} /></Form.Item>
        </Form>
      </Modal>
    </Space>
  );
};

export default AdminPage;
