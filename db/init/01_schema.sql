-- AskDB - Esquema base
-- Base de demostración "Tienda Andina" (retail) + base de la aplicación (app).

CREATE SCHEMA IF NOT EXISTS retail;
CREATE SCHEMA IF NOT EXISTS app;

-- ---------------------------------------------------------------------------
-- Datos de demostración (solo lectura para la aplicación)
-- ---------------------------------------------------------------------------

CREATE TABLE retail.categories (
  id   SERIAL PRIMARY KEY,
  name TEXT NOT NULL UNIQUE
);

CREATE TABLE retail.products (
  id          SERIAL PRIMARY KEY,
  category_id INT NOT NULL REFERENCES retail.categories (id),
  name        TEXT NOT NULL,
  price       NUMERIC(10, 2) NOT NULL CHECK (price >= 0),
  cost        NUMERIC(10, 2) NOT NULL CHECK (cost >= 0),
  active      BOOLEAN NOT NULL DEFAULT TRUE
);

CREATE TABLE retail.customers (
  id         SERIAL PRIMARY KEY,
  full_name  TEXT NOT NULL,
  region     TEXT NOT NULL,
  district   TEXT,
  created_at DATE NOT NULL
);

CREATE TABLE retail.stores (
  id     SERIAL PRIMARY KEY,
  name   TEXT NOT NULL,
  region TEXT NOT NULL
);

CREATE TABLE retail.orders (
  id          SERIAL PRIMARY KEY,
  customer_id INT NOT NULL REFERENCES retail.customers (id),
  store_id    INT REFERENCES retail.stores (id),
  channel     TEXT NOT NULL CHECK (channel IN ('tienda', 'web', 'app')),
  status      TEXT NOT NULL CHECK (status IN ('pagado', 'pendiente', 'cancelado')),
  ordered_at  TIMESTAMP NOT NULL
);

CREATE TABLE retail.order_items (
  id         SERIAL PRIMARY KEY,
  order_id   INT NOT NULL REFERENCES retail.orders (id),
  product_id INT NOT NULL REFERENCES retail.products (id),
  quantity   INT NOT NULL CHECK (quantity > 0),
  unit_price NUMERIC(10, 2) NOT NULL
);

CREATE INDEX idx_orders_ordered_at ON retail.orders (ordered_at);
CREATE INDEX idx_order_items_order ON retail.order_items (order_id);
CREATE INDEX idx_order_items_product ON retail.order_items (product_id);

-- ---------------------------------------------------------------------------
-- Base de la aplicación (historial y favoritos)
-- ---------------------------------------------------------------------------

CREATE TABLE app.query_history (
  id            BIGSERIAL PRIMARY KEY,
  session_id    TEXT NOT NULL,
  question      TEXT NOT NULL,
  generated_sql TEXT,
  explanation   TEXT,
  status        TEXT NOT NULL CHECK (status IN ('ok', 'rejected', 'error')),
  reject_reason TEXT,
  rows_returned INT,
  duration_ms   INT,
  retried       BOOLEAN NOT NULL DEFAULT FALSE,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE app.favorites (
  id         BIGSERIAL PRIMARY KEY,
  session_id TEXT NOT NULL,
  history_id BIGINT NOT NULL REFERENCES app.query_history (id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (session_id, history_id)
);

CREATE INDEX idx_history_session ON app.query_history (session_id, created_at DESC);
