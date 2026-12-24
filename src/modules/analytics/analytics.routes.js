import { Router } from 'express';
import * as controller from './analytics.controller.js';

export const analyticsRouter = Router();
analyticsRouter.get('/dashboard', controller.dashboard);
analyticsRouter.get('/products', controller.products);
analyticsRouter.get('/marketplaces', controller.marketplaces);
