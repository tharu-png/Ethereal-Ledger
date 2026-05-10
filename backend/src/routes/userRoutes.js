import { Router } from 'express';
import { body, validationResult } from 'express-validator';
import { SupabaseStorage } from '../services/SupabaseStorage.js';
import { User } from '../models/User.js';

const router = Router();
const storage = new SupabaseStorage('users');

const handleValidationErrors = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }
  next();
};

router.get('/', async (req, res) => {
  try {
    const users = await storage.findAll();
    res.json(users);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.get('/:id', async (req, res) => {
  try {
    let user = await storage.findById(req.params.id);
    if (!user) {
      // Create user if not found (for new Supabase users)
      user = await storage.create({
        id: req.params.id,
        email: '', // Will be updated later
        name: 'User',
        avatar: 'person',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      });
    }
    res.json(user);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.post('/',
  [
    body('email').trim().notEmpty(),
    body('name').trim().notEmpty(),
    handleValidationErrors
  ],
  async (req, res) => {
    try {
      const existing = await storage.findOne({ email: req.body.email });
      if (existing) {
        return res.status(409).json({ error: 'User with this email already exists' });
      }

      const user = new User(req.body);
      await storage.create(user.toJSON());
      res.status(201).json(user);
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  }
);

router.put('/:id', async (req, res) => {
  try {
    const existing = await storage.findById(req.params.id);
    if (!existing) {
      return res.status(404).json({ error: 'User not found' });
    }

    const updates = { ...req.body };
    delete updates.id;
    delete updates.createdAt;

    const updated = await storage.update(req.params.id, updates);
    res.json(updated);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.patch('/:id/preferences', async (req, res) => {
  try {
    const user = await storage.findById(req.params.id);
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    const updated = await storage.update(req.params.id, {
      preferences: {
        ...user.preferences,
        ...req.body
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
      return res.status(404).json({ error: 'User not found' });
    }
    res.status(204).send();
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

export default router;
