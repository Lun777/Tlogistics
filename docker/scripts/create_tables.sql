CREATE TABLE IF NOT EXISTS user_roles (
    id   SERIAL PRIMARY KEY,
    name VARCHAR(50) NOT NULL UNIQUE
);

CREATE TABLE IF NOT EXISTS users (
    id            SERIAL PRIMARY KEY,
    email         VARCHAR(255) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    role_id       INT NOT NULL REFERENCES user_roles(id) ON UPDATE CASCADE,
    is_active     BOOLEAN NOT NULL DEFAULT TRUE
);

CREATE TABLE IF NOT EXISTS user_data (
    id            SERIAL PRIMARY KEY,
    user_id       INT NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE ON UPDATE CASCADE,
    full_name     VARCHAR(255) NOT NULL,
    phone         VARCHAR(50) NOT NULL,
    gender        VARCHAR(20),
    date_of_birth DATE,
    avatar_url    VARCHAR(255)
);

CREATE TABLE IF NOT EXISTS request_statuses (
    id   SERIAL PRIMARY KEY,
    name VARCHAR(50) NOT NULL UNIQUE
);

CREATE TABLE IF NOT EXISTS order_statuses (
    id   SERIAL PRIMARY KEY,
    name VARCHAR(50) NOT NULL UNIQUE
);

CREATE TABLE IF NOT EXISTS vehicle_types (
    id                SERIAL PRIMARY KEY,
    name              VARCHAR(100) NOT NULL UNIQUE,
    base_tariff NUMERIC(10,2) NOT NULL,
    CHECK (base_tariff > 0)
);

CREATE TABLE IF NOT EXISTS cargo_types (
    id                  SERIAL PRIMARY KEY,
    name                VARCHAR(100) NOT NULL UNIQUE,
    tariff_coef  NUMERIC(10,2) NOT NULL,
    CHECK (tariff_coef > 0)
);

CREATE TABLE IF NOT EXISTS document_types (
    id          SERIAL PRIMARY KEY,
    name        VARCHAR(100) NOT NULL UNIQUE
);

CREATE TABLE IF NOT EXISTS signature_types (
    id   SERIAL PRIMARY KEY,
    name VARCHAR(50) NOT NULL UNIQUE
);

CREATE TABLE IF NOT EXISTS event_types (
    id   SERIAL PRIMARY KEY,
    name VARCHAR(50) NOT NULL UNIQUE
);

CREATE TABLE IF NOT EXISTS notification_types (
    id   SERIAL PRIMARY KEY,
    name VARCHAR(50) NOT NULL UNIQUE
);

CREATE TABLE IF NOT EXISTS driver_task_statuses (
    id   SERIAL PRIMARY KEY,
    name VARCHAR(50) NOT NULL UNIQUE
);

CREATE TABLE IF NOT EXISTS addresses (
    id           SERIAL PRIMARY KEY,
    full_address TEXT NOT NULL,
    city         VARCHAR(100) NOT NULL,
    region       VARCHAR(100),
    country      VARCHAR(100) NOT NULL,
    postal_code  VARCHAR(20),
    latitude     DOUBLE PRECISION,
    longitude    DOUBLE PRECISION,
    CHECK (latitude IS NULL OR (latitude >= -90 AND latitude <= 90)),
    CHECK (longitude IS NULL OR (longitude >= -180 AND longitude <= 180))
);

CREATE TABLE IF NOT EXISTS cargos (
    id                  SERIAL PRIMARY KEY,
    cargo_type_id       INT NOT NULL REFERENCES cargo_types(id) ON UPDATE CASCADE,
    weight           NUMERIC(10,3) NOT NULL,
    volume           NUMERIC(10,6) NOT NULL,
    description         TEXT,
    special_requirements TEXT,
    CHECK (weight > 0),
    CHECK (volume > 0)
);

CREATE TABLE IF NOT EXISTS vehicles (
    id                   SERIAL PRIMARY KEY,
    license_plate        VARCHAR(20) NOT NULL UNIQUE,
    vehicle_type_id      INT NOT NULL REFERENCES vehicle_types(id) ON UPDATE CASCADE,
    capacity_weight          NUMERIC(10,3) NOT NULL,
    capacity_volume   NUMERIC(10,6) NOT NULL,
    current_driver_id    INT REFERENCES users(id) ON UPDATE CASCADE,
    is_available         BOOLEAN NOT NULL DEFAULT TRUE,
    year_of_manufacture  INT NOT NULL,
    CHECK (capacity_weight > 0),
    CHECK (capacity_volume >= 0),
    CHECK (year_of_manufacture >= 1970 AND year_of_manufacture <= EXTRACT(YEAR FROM NOW())::INT)
);

CREATE TABLE IF NOT EXISTS tariffs (
    id             SERIAL PRIMARY KEY,
    vehicle_type_id INT NOT NULL REFERENCES vehicle_types(id) ON UPDATE CASCADE,
    cargo_type_id   INT NOT NULL REFERENCES cargo_types(id) ON UPDATE CASCADE,
    price    NUMERIC(10,2) NOT NULL,
    min_cost    NUMERIC(10,2) NOT NULL,
    active_from     DATE NOT NULL,
    active_until    DATE NOT NULL,
    UNIQUE (vehicle_type_id, cargo_type_id, active_from),
    CHECK (price > 0),
    CHECK (min_cost >= 0),
    CHECK (active_until >= active_from)
);

CREATE TABLE IF NOT EXISTS routes (
    id                        SERIAL PRIMARY KEY,
    start_address_id          INT NOT NULL REFERENCES addresses(id) ON UPDATE CASCADE,
    end_address_id            INT NOT NULL REFERENCES addresses(id) ON UPDATE CASCADE,
    distance               NUMERIC(10,2),
    estimated_duration_minutes INT,
    polyline_path             TEXT,
    waypoints                 JSONB,
    CHECK (distance IS NULL OR distance >= 0),
    CHECK (estimated_duration_minutes IS NULL OR estimated_duration_minutes >= 0)
);

CREATE TABLE IF NOT EXISTS requests (
    id                  SERIAL PRIMARY KEY,
    customer_id         INT NOT NULL REFERENCES users(id) ON UPDATE CASCADE,
    pickup_address_id   INT NOT NULL REFERENCES addresses(id) ON UPDATE CASCADE,
    delivery_address_id INT NOT NULL REFERENCES addresses(id) ON UPDATE CASCADE,
    cargo_id            INT NOT NULL REFERENCES cargos(id) ON UPDATE CASCADE,
    delivery_date TIMESTAMP,
    status_id             INT NOT NULL REFERENCES request_statuses(id) ON UPDATE CASCADE,
    calc_cost       NUMERIC(10,2),
    manager_id            INT REFERENCES users(id) ON UPDATE CASCADE,
    is_paid               BOOLEAN NOT NULL DEFAULT FALSE,
    created_at            TIMESTAMP NOT NULL DEFAULT NOW(),
    CHECK (calc_cost IS NULL OR calc_cost >= 0)
);

CREATE TABLE IF NOT EXISTS orders (
    id              SERIAL PRIMARY KEY,
    request_id      INT NOT NULL REFERENCES requests(id) ON DELETE RESTRICT ON UPDATE CASCADE,
    manager_id      INT REFERENCES users(id) ON UPDATE CASCADE,
    driver_id       INT REFERENCES users(id) ON UPDATE CASCADE,
    vehicle_id      INT REFERENCES vehicles(id) ON UPDATE CASCADE,
    route_id        INT REFERENCES routes(id) ON UPDATE CASCADE,
    cargo_id        INT NOT NULL REFERENCES cargos(id) ON UPDATE CASCADE,
    final_cost      NUMERIC(10,2),
    status_id       INT NOT NULL REFERENCES order_statuses(id) ON UPDATE CASCADE,
    completion_date TIMESTAMP,
    created_at      TIMESTAMP NOT NULL DEFAULT NOW(),
    CHECK (final_cost IS NULL OR final_cost >= 0),
    CHECK (completion_date IS NULL OR completion_date >= created_at)
);

CREATE TABLE IF NOT EXISTS vehicle_locations (
    id         SERIAL PRIMARY KEY,
    vehicle_id INT NOT NULL REFERENCES vehicles(id) ON DELETE CASCADE ON UPDATE CASCADE,
    order_id   INT REFERENCES orders(id) ON DELETE SET NULL ON UPDATE CASCADE,
    latitude   DOUBLE PRECISION NOT NULL,
    longitude  DOUBLE PRECISION NOT NULL,
    speed  NUMERIC(6,2),
    fuel_level NUMERIC(5,2),
    timestamp  TIMESTAMP NOT NULL DEFAULT NOW(),
    CHECK (latitude >= -90 AND latitude <= 90),
    CHECK (longitude >= -180 AND longitude <= 180),
    CHECK (speed IS NULL OR speed >= 0),
    CHECK (fuel_level IS NULL OR (fuel_level >= 0 AND fuel_level <= 100))
);

CREATE TABLE IF NOT EXISTS documents (
    id               SERIAL PRIMARY KEY,
    order_id         INT NOT NULL REFERENCES orders(id) ON DELETE CASCADE ON UPDATE CASCADE,
    document_type_id INT NOT NULL REFERENCES document_types(id) ON UPDATE CASCADE,
    file_data        BYTEA NOT NULL,
    created_at       TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS document_signatures (
    id                SERIAL PRIMARY KEY,
    document_id       INT NOT NULL REFERENCES documents(id) ON DELETE CASCADE ON UPDATE CASCADE,
    user_id           INT NOT NULL REFERENCES users(id) ON UPDATE CASCADE,
    role_at_signing   VARCHAR(50),
    signature_type_id INT NOT NULL REFERENCES signature_types(id) ON UPDATE CASCADE,
    signed_at         TIMESTAMP NOT NULL DEFAULT NOW(),
    UNIQUE (document_id, user_id)
);

CREATE TABLE IF NOT EXISTS order_events (
    id            SERIAL PRIMARY KEY,
    order_id      INT NOT NULL REFERENCES orders(id) ON DELETE CASCADE ON UPDATE CASCADE,
    user_id       INT NOT NULL REFERENCES users(id) ON UPDATE CASCADE,
    event_type_id INT NOT NULL REFERENCES event_types(id) ON UPDATE CASCADE,
    latitude      DOUBLE PRECISION,
    longitude     DOUBLE PRECISION,
    severity      INT,
    description   JSONB,
    created_at    TIMESTAMP NOT NULL DEFAULT NOW(),
    CHECK (severity IS NULL OR (severity >= 1 AND severity <= 5)),
    CHECK (latitude IS NULL OR (latitude >= -90 AND latitude <= 90)),
    CHECK (longitude IS NULL OR (longitude >= -180 AND longitude <= 180))
);

CREATE TABLE IF NOT EXISTS notifications (
    id                    SERIAL PRIMARY KEY,
    user_id               INT NOT NULL REFERENCES users(id) ON DELETE CASCADE ON UPDATE CASCADE,
    order_id              INT REFERENCES orders(id) ON DELETE SET NULL ON UPDATE CASCADE,
    notification_type_id  INT NOT NULL REFERENCES notification_types(id) ON UPDATE CASCADE,
    title                 VARCHAR(255) NOT NULL,
    message               TEXT NOT NULL,
    is_read               BOOLEAN NOT NULL DEFAULT FALSE,
    created_at            TIMESTAMP NOT NULL DEFAULT NOW(),
    read_at               TIMESTAMP,
    CHECK (read_at IS NULL OR read_at >= created_at)
);

CREATE TABLE IF NOT EXISTS driver_tasks (
    id          SERIAL PRIMARY KEY,
    order_id    INT NOT NULL REFERENCES orders(id) ON DELETE CASCADE ON UPDATE CASCADE,
    driver_id   INT NOT NULL REFERENCES users(id) ON UPDATE CASCADE,
    title       VARCHAR(255) NOT NULL,
    description TEXT,
    status_id   INT NOT NULL REFERENCES driver_task_statuses(id) ON UPDATE CASCADE,
    created_at  TIMESTAMP NOT NULL DEFAULT NOW(),
    updated_at  TIMESTAMP NOT NULL DEFAULT NOW(),
    completed_at TIMESTAMP,
    CHECK (completed_at IS NULL OR completed_at >= created_at)
);
