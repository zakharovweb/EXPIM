CREATE TABLE IF NOT EXISTS marketplaces (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  code VARCHAR(32) NOT NULL UNIQUE,
  name VARCHAR(80) NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS products (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  sku VARCHAR(64) NOT NULL UNIQUE,
  title VARCHAR(240) NOT NULL,
  category VARCHAR(120) NOT NULL,
  unit_cost NUMERIC(14, 2) NOT NULL CHECK (unit_cost >= 0),
  sale_price NUMERIC(14, 2) NOT NULL CHECK (sale_price >= 0),
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS marketplace_listings (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  product_id BIGINT NOT NULL REFERENCES products(id) ON DELETE RESTRICT,
  marketplace_id BIGINT NOT NULL REFERENCES marketplaces(id) ON DELETE RESTRICT,
  external_sku VARCHAR(100) NOT NULL,
  listing_title VARCHAR(240),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT marketplace_listings_external_sku_unique UNIQUE (marketplace_id, external_sku),
  CONSTRAINT marketplace_listings_product_marketplace_unique UNIQUE (product_id, marketplace_id)
);

CREATE TABLE IF NOT EXISTS sales_daily (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  sale_date DATE NOT NULL,
  listing_id BIGINT NOT NULL REFERENCES marketplace_listings(id) ON DELETE RESTRICT,
  orders_count INTEGER NOT NULL DEFAULT 0 CHECK (orders_count >= 0),
  units_sold INTEGER NOT NULL DEFAULT 0 CHECK (units_sold >= 0),
  units_returned INTEGER NOT NULL DEFAULT 0 CHECK (units_returned >= 0),
  gross_revenue NUMERIC(14, 2) NOT NULL DEFAULT 0 CHECK (gross_revenue >= 0),
  return_amount NUMERIC(14, 2) NOT NULL DEFAULT 0 CHECK (return_amount >= 0),
  marketplace_commission NUMERIC(14, 2) NOT NULL DEFAULT 0 CHECK (marketplace_commission >= 0),
  logistics_cost NUMERIC(14, 2) NOT NULL DEFAULT 0 CHECK (logistics_cost >= 0),
  advertising_cost NUMERIC(14, 2) NOT NULL DEFAULT 0 CHECK (advertising_cost >= 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT sales_daily_listing_date_unique UNIQUE (sale_date, listing_id)
);

CREATE INDEX IF NOT EXISTS sales_daily_date_idx ON sales_daily (sale_date);
CREATE INDEX IF NOT EXISTS sales_daily_listing_date_idx ON sales_daily (listing_id, sale_date);
CREATE INDEX IF NOT EXISTS marketplace_listings_product_idx ON marketplace_listings (product_id);
CREATE INDEX IF NOT EXISTS marketplace_listings_marketplace_idx ON marketplace_listings (marketplace_id);
CREATE INDEX IF NOT EXISTS products_title_search_idx ON products (LOWER(title));
