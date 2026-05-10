import { Router } from 'express';
import { body, query, validationResult } from 'express-validator';
import { SupabaseStorage } from '../services/SupabaseStorage.js';
import { Subscription } from '../models/Subscription.js';

const router = Router();
const storage = new SupabaseStorage('subscriptions');

const handleValidationErrors = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }
  next();
};

router.get('/', 
  [
    query('userId').optional().trim(),
    query('status').optional().isIn(['active', 'paused', 'cancelled']),
    query('categoryId').optional().isUUID(),
    handleValidationErrors
  ],
  async (req, res) => {
    try {
      const filter = {};
      if (req.query.userId) filter.userId = req.query.userId;
      if (req.query.status) filter.status = req.query.status;
      if (req.query.categoryId) filter.categoryId = req.query.categoryId;

      const subscriptions = await storage.findAll(filter);
      res.json(subscriptions);
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  }
);

router.get('/:id', async (req, res) => {
  try {
    const subscription = await storage.findById(req.params.id);
    if (!subscription) {
      return res.status(404).json({ error: 'Subscription not found' });
    }
    res.json(subscription);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.post('/',
  [
    body('userId').notEmpty().trim(),
    body('name').trim().notEmpty(),
    body('amount').isFloat({ min: 0 }),
    body('billingCycle').optional().isIn(['monthly', 'yearly']),
    body('nextBillingDate').optional().isISO8601(),
    handleValidationErrors
  ],
  async (req, res) => {
    try {
      const subscription = new Subscription(req.body);
      await storage.create(subscription.toJSON());
      res.status(201).json(subscription);
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  }
);

router.put('/:id', async (req, res) => {
  try {
    const existing = await storage.findById(req.params.id);
    if (!existing) {
      return res.status(404).json({ error: 'Subscription not found' });
    }

    const updates = { ...req.body };
    delete updates.id;
    delete updates.createdAt;
    delete updates.userId;

    const updated = await storage.update(req.params.id, updates);
    res.json(updated);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.patch('/:id/status', 
  [
    body('status').isIn(['active', 'paused', 'cancelled']),
    handleValidationErrors
  ],
  async (req, res) => {
    try {
      const updated = await storage.update(req.params.id, {
        status: req.body.status
      });
      if (!updated) {
        return res.status(404).json({ error: 'Subscription not found' });
      }
      res.json(updated);
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  }
);

router.patch('/:id/last-used', async (req, res) => {
  try {
    const subscription = await storage.findById(req.params.id);
    if (!subscription) {
      return res.status(404).json({ error: 'Subscription not found' });
    }

    const updated = await storage.update(req.params.id, {
      metadata: {
        ...subscription.metadata,
        lastUsedAt: new Date().toISOString()
      }
    });
    res.json(updated);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.delete('/:id', async (req, res) => {
  try {
    const deleted = await storage.delete(req.params.id);
    if (!deleted) {
      return res.status(404).json({ error: 'Subscription not found' });
    }
    res.status(204).send();
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.get('/:id/costs', async (req, res) => {
  try {
    const subscription = await storage.findById(req.params.id);
    if (!subscription) {
      return res.status(404).json({ error: 'Subscription not found' });
    }

    const sub = Subscription.fromJSON(subscription);
    res.json({
      monthly: sub.getMonthlyCost(),
      yearly: sub.getYearlyCost(),
      currency: sub.currency
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

export default router;
