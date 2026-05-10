import { Router } from 'express';
import { body, validationResult } from 'express-validator';
import { FileStorage } from '../services/FileStorage.js';
import notificationService from '../services/NotificationService.js';

const router = Router();
const usersStorage = new FileStorage('users');

const handleValidationErrors = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }
  next();
};

// Register push token for user
router.post('/register-token',
  [
    body('userId').trim().notEmpty(),
    body('pushToken').trim().notEmpty(),
    handleValidationErrors
  ],
  async (req, res) => {
    try {
      const { userId, pushToken } = req.body;
      
      let user = await usersStorage.findById(userId);
      if (!user) {
        // Create user with push token
        user = { id: userId, pushToken, createdAt: new Date().toISOString() };
        await usersStorage.create(user);
      } else {
        // Update existing user
        user.pushToken = pushToken;
        await usersStorage.update(userId, user);
      }

      res.json({ success: true, message: 'Push token registered' });
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  }
);

// Send test notification
router.post('/test',
  [
    body('userId').trim().notEmpty(),
    handleValidationErrors
  ],
  async (req, res) => {
    try {
      const { userId } = req.body;
      const user = await usersStorage.findById(userId);
      
      if (!user?.pushToken) {
        return res.status(400).json({ error: 'No push token registered for user' });
      }

      await notificationService.sendTestNotification(
        user.pushToken,
        'Test Notification',
        'Your notification system is working!'
      );

      res.json({ success: true, message: 'Test notification sent' });
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  }
);

// Manually trigger notification check (for testing)
router.post('/check', async (req, res) => {
  try {
    await notificationService.checkAndSendNotifications();
    res.json({ success: true, message: 'Notification check triggered' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

export default router;
