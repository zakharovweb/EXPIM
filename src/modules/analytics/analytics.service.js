import * as repository from './analytics.repository.js';
import { calculateMetrics, mapProductRow } from './metrics.js';

export async function getDashboard(filters) {
  const [summaryRow, trendRows, marketplaceRows, topProductRows] = await Promise.all([
    repository.getSummary(filters),
    repository.getTrend(filters),
    repository.getMarketplaceBreakdown(filters),
    repository.getTopProducts(filters)
  ]);

  return {
    range: { from: filters.from, to: filters.to },
    generatedAt: new Date().toISOString(),
    totals: calculateMetrics(summaryRow),
    trend: trendRows.map((row) => ({ date: row.date, ...calculateMetrics(row) })),
    marketplaces: marketplaceRows.map((row) => ({
      code: row.code,
      name: row.name,
      ...calculateMetrics(row)
    })),
    topProducts: topProductRows.map(mapProductRow)
  };
}

export async function getProducts(filters) {
  const result = await repository.getProducts(filters);
  return {
    items: result.rows.map(mapProductRow),
    pagination: {
      page: filters.page,
      pageSize: filters.pageSize,
      total: result.total,
      pages: Math.max(1, Math.ceil(result.total / filters.pageSize))
    }
  };
}

export async function getMarketplaces() {
  return repository.getMarketplaceList();
}
