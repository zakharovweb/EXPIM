import { pool } from '../../db/pool.js';

function filterClause(filters, marketplaceAlias = 'm') {
  const values = [filters.from, filters.to];
  let clause = 's.sale_date >= $1::date AND s.sale_date <= $2::date';
  if (filters.marketplace !== 'all') {
    values.push(filters.marketplace);
    clause += ` AND ${marketplaceAlias}.code = $3`;
  }
  return { clause, values };
}

const joins = `
  FROM sales_daily s
  JOIN marketplace_listings ml ON ml.id = s.listing_id
  JOIN products p ON p.id = ml.product_id
  JOIN marketplaces m ON m.id = ml.marketplace_id
`;

const aggregateColumns = `
  COALESCE(SUM(s.orders_count), 0)::bigint AS orders_count,
  COALESCE(SUM(s.units_sold), 0)::bigint AS units_sold,
  COALESCE(SUM(s.units_returned), 0)::bigint AS units_returned,
  COALESCE(SUM(s.gross_revenue), 0)::numeric AS gross_revenue,
  COALESCE(SUM(s.return_amount), 0)::numeric AS return_amount,
  COALESCE(SUM(GREATEST(s.units_sold - s.units_returned, 0) * p.unit_cost), 0)::numeric AS cost_of_goods,
  COALESCE(SUM(s.marketplace_commission), 0)::numeric AS marketplace_commission,
  COALESCE(SUM(s.logistics_cost), 0)::numeric AS logistics_cost,
  COALESCE(SUM(s.advertising_cost), 0)::numeric AS advertising_cost
`;

export async function getSummary(filters) {
  const { clause, values } = filterClause(filters);
  const result = await pool.query(`SELECT ${aggregateColumns} ${joins} WHERE ${clause}`, values);
  return result.rows[0];
}

export async function getTrend(filters) {
  const { clause, values } = filterClause(filters);
  const result = await pool.query(`
    SELECT s.sale_date::text AS date, ${aggregateColumns}
    ${joins}
    WHERE ${clause}
    GROUP BY s.sale_date
    ORDER BY s.sale_date ASC
  `, values);
  return result.rows;
}

export async function getMarketplaceBreakdown(filters) {
  const { clause, values } = filterClause(filters);
  const result = await pool.query(`
    SELECT m.code, m.name, ${aggregateColumns}
    ${joins}
    WHERE ${clause}
    GROUP BY m.id, m.code, m.name
    ORDER BY SUM(s.gross_revenue - s.return_amount) DESC
  `, values);
  return result.rows;
}

export async function getTopProducts(filters, limit = 8) {
  const { clause, values } = filterClause(filters);
  values.push(limit);
  const result = await pool.query(`
    SELECT p.id, p.sku, p.title, p.category, p.unit_cost, p.sale_price, ${aggregateColumns}
    ${joins}
    WHERE ${clause}
    GROUP BY p.id, p.sku, p.title, p.category, p.unit_cost, p.sale_price
    ORDER BY (
      SUM(s.gross_revenue - s.return_amount)
      - SUM(GREATEST(s.units_sold - s.units_returned, 0) * p.unit_cost)
      - SUM(s.marketplace_commission)
      - SUM(s.logistics_cost)
      - SUM(s.advertising_cost)
    ) DESC
    LIMIT $${values.length}
  `, values);
  return result.rows;
}

const sortExpressions = {
  profit: `(
    SUM(s.gross_revenue - s.return_amount)
    - SUM(GREATEST(s.units_sold - s.units_returned, 0) * p.unit_cost)
    - SUM(s.marketplace_commission)
    - SUM(s.logistics_cost)
    - SUM(s.advertising_cost)
  )`,
  revenue: 'SUM(s.gross_revenue - s.return_amount)',
  units: 'SUM(s.units_sold - s.units_returned)',
  margin: `(
    SUM(s.gross_revenue - s.return_amount)
    - SUM(GREATEST(s.units_sold - s.units_returned, 0) * p.unit_cost)
    - SUM(s.marketplace_commission)
    - SUM(s.logistics_cost)
    - SUM(s.advertising_cost)
  ) / NULLIF(SUM(s.gross_revenue - s.return_amount), 0)`,
  sku: 'p.sku',
  title: 'p.title'
};

export async function getProducts(filters) {
  const { clause, values } = filterClause(filters);
  let where = clause;
  if (filters.search) {
    values.push(`%${filters.search}%`);
    where += ` AND (p.sku ILIKE $${values.length} OR p.title ILIKE $${values.length})`;
  }

  const countResult = await pool.query(
    `SELECT COUNT(DISTINCT p.id)::integer AS total ${joins} WHERE ${where}`,
    values
  );

  const sortExpression = sortExpressions[filters.sort] ?? sortExpressions.profit;
  const direction = ['sku', 'title'].includes(filters.sort) ? 'ASC' : 'DESC';
  const limitPosition = values.length + 1;
  const offsetPosition = values.length + 2;
  const pageValues = [...values, filters.pageSize, (filters.page - 1) * filters.pageSize];

  const result = await pool.query(`
    SELECT p.id, p.sku, p.title, p.category, p.unit_cost, p.sale_price, ${aggregateColumns}
    ${joins}
    WHERE ${where}
    GROUP BY p.id, p.sku, p.title, p.category, p.unit_cost, p.sale_price
    ORDER BY ${sortExpression} ${direction} NULLS LAST, p.sku ASC
    LIMIT $${limitPosition} OFFSET $${offsetPosition}
  `, pageValues);

  return { rows: result.rows, total: countResult.rows[0]?.total ?? 0 };
}

export async function getMarketplaceList() {
  const result = await pool.query('SELECT code, name FROM marketplaces ORDER BY name ASC');
  return result.rows;
}
