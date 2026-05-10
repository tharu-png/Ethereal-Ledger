import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import routes from './src/routes/index.js';
import notificationService from './src/services/NotificationService.js';

const app = express();
const PORT = process.env.PORT || 3000;

app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      styleSrc: ["'self'", "'unsafe-inline'"],
      scriptSrc: ["'self'"],
      imgSrc: ["'self'", "data:", "https:"],
    },
  },
}));

app.use(cors({
  origin: process.env.CORS_ORIGIN || '*',
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));

app.use(morgan('dev'));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

app.use('/api', routes);

app.get('/', (req, res) => {
  res.json({
    name: 'Ethereal Ledger API',
    version: '1.0.0',
    description: 'File-based backend for subscription tracking',
    endpoints: {
      users: '/api/users',
      subscriptions: '/api/subscriptions',
      categories: '/api/categories',
      dashboard: '/api/dashboard'
    },
    documentation: 'See README.md for full API documentation'
  });
});

app.use((req, res) => {
  res.status(404).json({
    error: 'Not Found',
    message: `Cannot ${req.method} ${req.path}`
  });
});

app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(err.status || 500).json({
    error: err.message || 'Internal Server Error',
    ...(process.env.NODE_ENV === 'development' && { stack: err.stack })
  });
});

app.listen(PORT, '0.0.0.0', () => {
  console.log(`
╔═══════════════════════════════════════════════════════════╗
║                                                           ║
║           ETHREAL LEDGER API SERVER                       ║
║                                                           ║
╠═══════════════════════════════════════════════════════════╣
║  Server running on port: ${PORT.toString().padEnd(38)}║
║  Environment: ${(process.env.NODE_ENV || 'development').padEnd(44)}║
║  File Storage: Local JSON files                           ║
╚═══════════════════════════════════════════════════════════╝

API Endpoints:
  • Users:        http://localhost:${PORT}/api/users
  • Subscriptions: http://localhost:${PORT}/api/subscriptions
  • Categories:    http://localhost:${PORT}/api/categories
  • Dashboard:     http://localhost:${PORT}/api/dashboard
  • Notifications: http://localhost:${PORT}/api/notifications

Health Check: http://localhost:${PORT}/api/health
Notifications: Cron job scheduled for 9:00 AM daily
  `);
});

export default app;
