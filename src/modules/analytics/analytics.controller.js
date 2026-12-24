import { parseAnalyticsFilters } from './filters.js';
import * as service from './analytics.service.js';

export async function dashboard(req, res, next) {
  try {
    const filters = parseAnalyticsFilters(req.query);
    res.json({ success: true, data: await service.getDashboard(filters) });
  } catch (error) {
    next(error);
  }
}

export async function products(req, res, next) {
  try {
    const filters = parseAnalyticsFilters(req.query);
    res.json({ success: true, data: await service.getProducts(filters) });
  } catch (error) {
    next(error);
  }
}

export async function marketplaces(req, res, next) {
  try {
    res.json({ success: true, data: await service.getMarketplaces() });
  } catch (error) {
    next(error);
  }
}
