const MARKETPLACES = new Set(['all', 'ozon', 'wildberries']);
const SORTS = new Set(['profit', 'revenue', 'units', 'margin', 'sku', 'title']);

function isIsoDate(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

function shiftDate(value, days) {
  const date = new Date(`${value}T00:00:00.000Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

export function parseAnalyticsFilters(query = {}) {
  const today = new Date().toISOString().slice(0, 10);
  const to = query.to ? String(query.to) : today;
  const from = query.from ? String(query.from) : shiftDate(to, -29);
  const marketplace = query.marketplace ? String(query.marketplace) : 'all';

  if (!isIsoDate(from) || !isIsoDate(to)) {
    throw new Error('Даты должны быть в формате YYYY-MM-DD.');
  }
  if (from > to) {
    throw new Error('Начало периода не может быть позже его окончания.');
  }

  const dayCount = Math.floor(
    (new Date(`${to}T00:00:00.000Z`) - new Date(`${from}T00:00:00.000Z`)) / 86_400_000
  ) + 1;

  if (dayCount > 366) throw new Error('Максимальный период в прототипе — 366 дней.');
  if (!MARKETPLACES.has(marketplace)) throw new Error('Неизвестный маркетплейс.');

  const search = query.search ? String(query.search).trim().slice(0, 100) : '';
  const requestedSort = String(query.sort ?? 'profit');
  const sort = SORTS.has(requestedSort) ? requestedSort : 'profit';
  const page = Math.max(1, Math.min(10_000, Number.parseInt(query.page ?? '1', 10) || 1));
  const pageSize = Math.max(1, Math.min(100, Number.parseInt(query.pageSize ?? '50', 10) || 50));

  return { from, to, marketplace, search, sort, page, pageSize };
}
