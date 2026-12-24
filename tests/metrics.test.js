import test from 'node:test';
import assert from 'node:assert/strict';
import { calculateMetrics, mapProductRow } from '../src/modules/analytics/metrics.js';
import { parseAnalyticsFilters } from '../src/modules/analytics/filters.js';

test('calculates net revenue and profit from included cost components', () => {
  const result = calculateMetrics({
    orders_count: '10',
    units_sold: '12',
    units_returned: '2',
    gross_revenue: '24000.00',
    return_amount: '4000.00',
    cost_of_goods: '5000.00',
    marketplace_commission: '3000.00',
    logistics_cost: '800.00',
    advertising_cost: '1200.00'
  });

  assert.equal(result.revenue, 20000);
  assert.equal(result.netUnits, 10);
  assert.equal(result.profit, 10000);
  assert.equal(result.marginPercent, 50);
  assert.equal(result.averageOrderValue, 2000);
});

test('returns zero margin and average order value for empty totals', () => {
  const result = calculateMetrics({});
  assert.equal(result.revenue, 0);
  assert.equal(result.profit, 0);
  assert.equal(result.marginPercent, 0);
  assert.equal(result.averageOrderValue, 0);
});

test('preserves negative net units when returns exceed period sales', () => {
  const result = calculateMetrics({
    units_sold: 2, units_returned: 3, gross_revenue: 1000, return_amount: 1500
  });
  assert.equal(result.netUnits, -1);
  assert.equal(result.revenue, -500);
});

test('maps product identifiers to strings for JSON-safe API output', () => {
  const result = mapProductRow({
    id: 42, sku: 'SKU-042', title: 'Тестовый товар', category: 'Тест',
    unit_cost: '100.00', sale_price: '250.00'
  });
  assert.equal(result.id, '42');
  assert.equal(result.sku, 'SKU-042');
  assert.equal(result.unitCost, 100);
});

test('builds a default period and validates marketplace filters', () => {
  const filters = parseAnalyticsFilters({ marketplace: 'ozon' });
  assert.equal(filters.marketplace, 'ozon');
  assert.match(filters.from, /^\d{4}-\d{2}-\d{2}$/);
  assert.match(filters.to, /^\d{4}-\d{2}-\d{2}$/);
});

test('rejects invalid date order and unsupported marketplaces', () => {
  assert.throws(
    () => parseAnalyticsFilters({ from: '2026-12-20', to: '2026-12-10' }),
    /Начало периода/
  );
  assert.throws(
    () => parseAnalyticsFilters({ marketplace: 'unknown' }),
    /Неизвестный маркетплейс/
  );
});

test('rejects malformed dates and periods longer than one year', () => {
  assert.throws(
    () => parseAnalyticsFilters({ from: '2026-02-31', to: '2026-03-01' }),
    /формате YYYY-MM-DD/
  );
  assert.throws(
    () => parseAnalyticsFilters({ from: '2024-01-01', to: '2026-01-01' }),
    /366 дней/
  );
});
