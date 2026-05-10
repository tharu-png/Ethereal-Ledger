import { Router } from 'express';
import { query, validationResult } from 'express-validator';
import { DashboardService } from '../services/DashboardService.js';

const router = Router();
const dashboardService = new DashboardService();

const handleValidationErrors = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }
  next();
};

router.get('/',
  [
    query('userId').notEmpty().trim(),
    handleValidationErrors
  ],
  async (req, res) => {
    try {
      const data = await dashboardService.getDashboardData(req.query.userId);
      res.json(data);
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  }
);

router.get('/summary',
  [
    query('userId').notEmpty().trim(),
    handleValidationErrors
  ],
  async (req, res) => {
    try {
      const data = await dashboardService.getDashboardData(req.query.userId);
      res.json({
        totalMonthlyBurn: data.totalMonthlyBurn,
        totalYearlyCommitment: data.totalYearlyCommitment,
        activeSubscriptionsCount: data.activeSubscriptionsCount,
        healthScore: data.healthScore,
        pulseTrend: data.pulseTrend
      });
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  }
);

router.get('/upcoming',
  [
    query('userId').notEmpty().trim(),
    query('days').optional().isInt({ min: 1, max: 365 }),
    handleValidationErrors
  ],
  async (req, res) => {
    try {
      const days = parseInt(req.query.days) || 30;
      const data = await dashboardService.getDashboardData(req.query.userId);
      res.json({
        daysThreshold: days,
        count: data.upcomingRenewals.length,
        renewals: data.upcomingRenewals
      });
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  }
);

router.get('/zombies',
  [
    query('userId').notEmpty().trim(),
    query('days').optional().isInt({ min: 1 }),
    handleValidationErrors
  ],
  async (req, res) => {
    try {
      const days = parseInt(req.query.days) || 60;
      const data = await dashboardService.getDashboardData(req.query.userId);
      const zombies = data.zombies.filter(z => z.daysSinceUsed > days);
      
      const totalWaste = zombies.reduce((sum, z) => sum + z.yearlyWaste, 0);
      
      res.json({
        daysThreshold: days,
        count: zombies.length,
        totalYearlyWaste: totalWaste,
        potentialSavings: totalWaste,
        zombies
      });
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  }
);

router.get('/distribution',
  [
    query('userId').notEmpty().trim(),
    handleValidationErrors
  ],
  async (req, res) => {
    try {
      const data = await dashboardService.getDashboardData(req.query.userId);
      res.json({
        totalMonthly: data.totalMonthlyBurn,
        categories: data.categoryDistribution
      });
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  }
);

router.get('/calendar/:year/:month',
  [
    query('userId').notEmpty().trim(),
    handleValidationErrors
  ],
  async (req, res) => {
    try {
      const { year, month } = req.params;
      const data = await dashboardService.getCalendarData(
        req.query.userId,
        parseInt(year),
        parseInt(month)
      );
      res.json(data);
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  }
);

router.get('/health',
  [
    query('userId').notEmpty().trim(),
    handleValidationErrors
  ],
  async (req, res) => {
    try {
      const data = await dashboardService.getDashboardData(req.query.userId);
      res.json(data.healthScore);
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  }
);

export default router;
