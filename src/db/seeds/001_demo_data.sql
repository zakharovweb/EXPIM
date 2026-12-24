INSERT INTO marketplaces (code, name)
VALUES ('ozon', 'Ozon'), ('wildberries', 'Wildberries')
ON CONFLICT (code) DO NOTHING;

INSERT INTO products (sku, title, category, unit_cost, sale_price)
VALUES
  ('SKU-001', 'Органайзер модульный', 'Хранение', 420.00, 1190.00),
  ('SKU-002', 'Термокружка стальная', 'Посуда', 610.00, 1690.00),
  ('SKU-003', 'Лампа настольная LED', 'Освещение', 780.00, 2190.00),
  ('SKU-004', 'Рюкзак городской', 'Аксессуары', 1250.00, 3290.00),
  ('SKU-005', 'Набор контейнеров', 'Кухня', 510.00, 1490.00),
  ('SKU-006', 'Подставка для ноутбука', 'Электроника', 890.00, 2490.00),
  ('SKU-007', 'Коврик для рабочего стола', 'Аксессуары', 260.00, 890.00),
  ('SKU-008', 'Беспроводная мышь', 'Электроника', 540.00, 1590.00),
  ('SKU-009', 'Дорожный несессер', 'Аксессуары', 370.00, 1090.00),
  ('SKU-010', 'Набор кухонных аксессуаров', 'Кухня', 690.00, 1890.00)
ON CONFLICT (sku) DO NOTHING;

INSERT INTO marketplace_listings (product_id, marketplace_id, external_sku, listing_title)
SELECT p.id, m.id, UPPER(m.code) || '-' || p.sku, p.title
FROM products p CROSS JOIN marketplaces m
ON CONFLICT (product_id, marketplace_id) DO NOTHING;

WITH generated AS (
  SELECT
    gs.day::date AS sale_date,
    ml.id AS listing_id,
    p.id AS product_id,
    m.code AS marketplace_code,
    p.sale_price,
    (5 + (EXTRACT(DOY FROM gs.day)::integer + p.id * 3 +
      CASE WHEN m.code = 'ozon' THEN 2 ELSE 5 END) % 13)::integer AS units_sold,
    ((EXTRACT(DOY FROM gs.day)::integer + p.id +
      CASE WHEN m.code = 'ozon' THEN 1 ELSE 2 END) % 3)::integer AS units_returned
  FROM generate_series(CURRENT_DATE - 29, CURRENT_DATE, INTERVAL '1 day') AS gs(day)
  CROSS JOIN marketplace_listings ml
  JOIN products p ON p.id = ml.product_id
  JOIN marketplaces m ON m.id = ml.marketplace_id
),
calculated AS (
  SELECT *, GREATEST(1, CEIL(units_sold / 1.2)::integer) AS orders_count
  FROM generated
)
INSERT INTO sales_daily (
  sale_date, listing_id, orders_count, units_sold, units_returned,
  gross_revenue, return_amount, marketplace_commission, logistics_cost, advertising_cost
)
SELECT
  sale_date, listing_id, orders_count, units_sold, units_returned,
  ROUND(units_sold * sale_price, 2),
  ROUND(units_returned * sale_price, 2),
  ROUND(units_sold * sale_price *
    CASE marketplace_code WHEN 'ozon' THEN 0.16 ELSE 0.18 END, 2),
  ROUND(units_sold * (40 + product_id * 2) + units_returned * 18, 2),
  ROUND(units_sold * sale_price * (0.025 + (product_id % 4) * 0.005), 2)
FROM calculated
ON CONFLICT (sale_date, listing_id) DO NOTHING;
