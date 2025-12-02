INSERT INTO user_roles (name) VALUES
  ('admin'),       -- администратор
  ('customer'),    -- заказчик
  ('manager'),     -- менеджер по работе с клиентами
  ('dispatcher'),  -- логист-диспетчер
  ('accountant'),  -- бухгалтер
  ('driver');      -- водитель

INSERT INTO request_statuses (name) VALUES
  ('draft'),        -- черновик
  ('submitted'),    -- отправлена менеджеру
  ('approved'),     -- одобрена
  ('rejected'),     -- отклонена
  ('cancelled');    -- отменена

INSERT INTO order_statuses (name) VALUES
  ('created'),      -- заказ создан
  ('assigned'),     -- назначены водитель и ТС
  ('at_pickup'),    -- ТС прибыло на погрузку
  ('loaded'),       -- груз погружен
  ('in_transit'),   -- в пути
  ('at_delivery'),  -- прибыло на выгрузку
  ('unloaded'),     -- груз выгружен
  ('completed'),    -- заказ выполнен
  ('cancelled');    -- заказ отменён

INSERT INTO vehicle_types (name, base_tariff) VALUES
  ('van_small',           0.50),   -- малотоннажный фургон
  ('truck_tent',          0.80),   -- тентовый/бортовой
  ('truck_refrigerator',  1.00),   -- рефрижератор
  ('truck_container',     0.90);   -- контейнеровоз

INSERT INTO cargo_types (name, tariff_coef) VALUES
  ('general',      1.00),  -- обычный/general cargo
  ('fragile',      1.20),  -- хрупкий
  ('perishable',   1.30),  -- скоропортящийся
  ('dangerous',    1.50),  -- опасный
  ('oversized',    1.40);  -- негабарит

INSERT INTO document_types (name) VALUES
  ('contract'),          -- договор перевозки
  ('consignment_note'),  -- ТТН
  ('acceptance_act'),    -- акт сдачи-приёмки
  ('invoice');           -- счёт/счёт-фактура

INSERT INTO signature_types (name) VALUES
  ('handwritten_scan'),    -- скан подписи
  ('simple_electronic'),   -- простая ЭП
  ('qualified_digital');   -- квалифицированная ЭЦП

INSERT INTO event_types (name) VALUES
  ('status_change'),       -- изменение статуса
  ('checkpoint_reached'),  -- достигнута контрольная точка
  ('location_update'),     -- значимое обновление местоположения
  ('incident'),            -- инцидент/исключительная ситуация
  ('document_signed'),     -- подписан документ
  ('fuel_warning'),        -- мало топлива
  ('speed_warning'),       -- превышение скорости
  ('custom_note');         -- произвольная служебная заметка

INSERT INTO notification_types (name) VALUES
  ('task'),          -- задание
  ('warning'),       -- предупреждение
  ('info'),          -- информационное
  ('system'),        -- системное
  ('chat_message');  -- новое сообщение в «чате»

INSERT INTO driver_task_statuses (name) VALUES
  ('new'),          -- новая
  ('in_progress'),  -- в процессе выполнения
  ('done'),         -- выполнена
  ('cancelled');    -- отменена
