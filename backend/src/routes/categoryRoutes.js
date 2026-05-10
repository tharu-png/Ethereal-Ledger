import { Router } from 'express';
import { body, query, validationResult } from 'express-validator';
import { FileStorage } from '../services/FileStorage.js';
import { Category, DEFAULT_CATEGORIES } from '../models/Category.js';

const router = Router();
const storage = new FileStorage('categories');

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
    handleValidationErrors
  ],
  async (req, res) => {
    try {
      const filter = {};
      if (req.query.userId) filter.userId = req.query.userId;

      let categories = await storage.findAll(filter);
      
      categories.sort((a, b) => (a.sortOrder || 0) - (b.sortOrder || 0));
      
      res.json(categories);
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  }
);

router.get('/defaults', (req, res) => {
  res.json(DEFAULT_CATEGORIES);
});

router.get('/:id', async (req, res) => {
  try {
    const category = await storage.findById(req.params.id);
    if (!category) {
      return res.status(404).json({ error: 'Category not found' });
    }
    res.json(category);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.post('/',
  [
    body('userId').notEmpty().trim(),
    body('name').trim().notEmpty(),
    body('icon').optional().trim(),
    handleValidationErrors
  ],
  async (req, res) => {
    try {
      const userCategories = await storage.findAll({ userId: req.body.userId });
      if (userCategories.length >= 10) {
        return res.status(400).json({ 
          error: 'Category limit reached',
          message: 'You have reached the maximum of 10 categories for your current tier'
        });
      }

      const category = new Category({
        ...req.body,
        sortOrder: userCategories.length
      });
      
      await storage.create(category.toJSON());
      res.status(201).json(category);
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  }
);

router.post('/:userId/seed-defaults', async (req, res) => {
  try {
    const { userId } = req.params;
    const existing = await storage.findAll({ userId });
    
    if (existing.length > 0) {
      return res.status(409).json({ 
        error: 'Categories already exist for this user',
        categories: existing
      });
    }

    const categories = DEFAULT_CATEGORIES.map((cat, index) => 
      new Category({ ...cat, userId, sortOrder: index }).toJSON()
    );

    for (const category of categories) {
      await storage.create(category);
    }

    res.status(201).json(categories);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.put('/:id', async (req, res) => {
  try {
    const existing = await storage.findById(req.params.id);
    if (!existing) {
      return res.status(404).json({ error: 'Category not found' });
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

router.patch('/:id/reorder', 
  [
    body('sortOrder').isInt({ min: 0 }),
    handleValidationErrors
  ],
  async (req, res) => {
    try {
      const updated = await storage.update(req.params.id, {
        sortOrder: req.body.sortOrder
      });
      if (!updated) {
        return res.status(404).json({ error: 'Category not found' });
      }
      res.json(updated);
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  }
);

router.delete('/:id', async (req, res) => {
  try {
    const subscriptions = new FileStorage('subscriptions');
    const subsInCategory = await subscriptions.findAll({ categoryId: req.params.id });
    
    if (subsInCategory.length > 0) {
      return res.status(400).json({
        error: 'Category in use',
        message: `Cannot delete category with ${subsInCategory.length} subscription(s). Reassign or delete subscriptions first.`
      });
    }

    const deleted = await storage.delete(req.params.id);
    if (!deleted) {
      return res.status(404).json({ error: 'Category not found' });
    }
    res.status(204).send();
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

export default router;
