function number(value) {
  const parsed = Number(value ?? 0);
  return Number.isFinite(parsed) ? parsed : 0;
}

function money(value) {
  return Math.round((number(value) + Number.EPSILON) * 100) / 100;
}

/**
 * Converts aggregated PostgreSQL values into API metrics.
 * The demo assumes returned units are associated with the selected sales period.
 */
export function calculateMetrics(row = {}) {
  const orders = number(row.orders_count);
  const unitsSold = number(row.units_sold);
  const unitsReturned = number(row.units_returned);
  const grossRevenue = money(row.gross_revenue);
  const returnAmount = money(row.return_amount);
  const revenue = money(grossRevenue - returnAmount);
  const costOfGoods = money(row.cost_of_goods);
  const commission = money(row.marketplace_commission);
  const logistics = money(row.logistics_cost);
  const advertising = money(row.advertising_cost);
  const profit = money(revenue - costOfGoods - commission - logistics - advertising);

  return {
    orders,
    unitsSold,
    unitsReturned,
    netUnits: unitsSold - unitsReturned,
    grossRevenue,
    returnAmount,
    revenue,
    costOfGoods,
    commission,
    logistics,
    advertising,
    profit,
    marginPercent: revenue > 0 ? money((profit / revenue) * 100) : 0,
    averageOrderValue: orders > 0 ? money(revenue / orders) : 0
  };
}

export function mapProductRow(row) {
  return {
    id: String(row.id),
    sku: row.sku,
    title: row.title,
    category: row.category,
    unitCost: number(row.unit_cost),
    salePrice: number(row.sale_price),
    ...calculateMetrics(row)
  };
}
