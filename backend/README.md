# Ethereal Ledger Backend

File-based REST API for the Ethereal Ledger subscription tracking application.

## Quick Start

```bash
# Install dependencies
npm install

# Start development server
npm run dev

# Or start production server
npm start
```

Server runs on `http://localhost:3000` by default.

## API Overview

### Health Check
```
GET /api/health
```

### Users

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/users` | List all users |
| GET | `/api/users/:id` | Get user by ID |
| POST | `/api/users` | Create new user |
| PUT | `/api/users/:id` | Update user |
| PATCH | `/api/users/:id/preferences` | Update preferences |
| DELETE | `/api/users/:id` | Delete user |

**Create User:**
```json
POST /api/users
{
  "email": "user@example.com",
  "name": "Aurelius",
  "avatarUrl": "https://..."
}
```

### Subscriptions

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/subscriptions` | List subscriptions (filter by `?userId=&status=&categoryId=`) |
| GET | `/api/subscriptions/:id` | Get subscription |
| POST | `/api/subscriptions` | Create subscription |
| PUT | `/api/subscriptions/:id` | Update subscription |
| PATCH | `/api/subscriptions/:id/status` | Update status (active/paused/cancelled) |
| PATCH | `/api/subscriptions/:id/last-used` | Mark as used today |
| DELETE | `/api/subscriptions/:id` | Delete subscription |
| GET | `/api/subscriptions/:id/costs` | Get monthly/yearly costs |

**Create Subscription:**
```json
POST /api/subscriptions
{
  "userId": "uuid",
  "name": "Netflix",
  "planName": "Premium Ultra HD",
  "icon": "movie",
  "amount": 19.99,
  "currency": "USD",
  "billingCycle": "monthly",
  "nextBillingDate": "2024-05-24",
  "categoryId": "uuid",
  "notificationSettings": {
    "enabled": true,
    "daysBefore": 3
  }
}
```

### Categories

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/categories` | List categories (`?userId=`) |
| GET | `/api/categories/defaults` | Get default category templates |
| GET | `/api/categories/:id` | Get category |
| POST | `/api/categories` | Create category |
| POST | `/api/categories/:userId/seed-defaults` | Create default categories for user |
| PUT | `/api/categories/:id` | Update category |
| PATCH | `/api/categories/:id/reorder` | Change sort order |
| DELETE | `/api/categories/:id` | Delete category (if not in use) |

### Dashboard

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/dashboard?userId=` | Full dashboard data |
| GET | `/api/dashboard/summary?userId=` | Quick summary |
| GET | `/api/dashboard/upcoming?userId=&days=30` | Upcoming renewals |
| GET | `/api/dashboard/zombies?userId=&days=60` | Unused subscriptions |
| GET | `/api/dashboard/distribution?userId=` | Spend by category |
| GET | `/api/dashboard/calendar/:year/:month?userId=` | Calendar view |
| GET | `/api/dashboard/health?userId=` | Health score |

**Dashboard Response:**
```json
{
  "totalMonthlyBurn": 145.50,
  "totalYearlyCommitment": 1746.00,
  "activeSubscriptionsCount": 12,
  "upcomingRenewals": [
    {
      "id": "uuid",
      "name": "Netflix",
      "daysUntilRenewal": 2,
      "isUrgent": true,
      "formattedDate": "May 24, 2024"
    }
  ],
  "categoryDistribution": [
    {
      "id": "uuid",
      "name": "Entertainment",
      "icon": "movie",
      "count": 5,
      "monthlyTotal": 85.99,
      "percentage": 42
    }
  ],
  "pulseTrend": {
    "percentage": 4,
    "direction": "up"
  },
  "zombies": [
    {
      "id": "uuid",
      "name": "Unused Service",
      "daysSinceUsed": 74,
      "yearlyWaste": 239.88
    }
  ],
  "healthScore": {
    "score": 82,
    "improvementSuggestion": "You have 3 unused subscriptions..."
  }
}
```

## Data Storage

All data is stored in JSON files under the `/data` directory:
- `users.json`
- `subscriptions.json`
- `categories.json`

The data directory is auto-created on first run.

## Default Categories

- **Entertainment** (movie) - Digital Streaming & Recreation
- **Work** (work) - Professional Tools & Logistics
- **Software** (developer_board) - SaaS & Development Licenses
- **Utility** (bolt) - Core Infrastructure & Power
- **Life** (favorite) - Wellness, Health & Vitality

## Environment Variables

Copy `.env.example` to `.env` and configure:

| Variable | Default | Description |
|----------|---------|-------------|
| PORT | 3000 | Server port |
| NODE_ENV | development | Environment mode |
| CORS_ORIGIN | * | Allowed CORS origins |

## File Structure

```
backend/
├── server.js              # Entry point
├── package.json
├── README.md
├── .env.example
├── src/
│   ├── models/
│   │   ├── User.js
│   │   ├── Subscription.js
│   │   └── Category.js
│   ├── services/
│   │   ├── FileStorage.js
│   │   └── DashboardService.js
│   └── routes/
│       ├── index.js
│       ├── userRoutes.js
│       ├── subscriptionRoutes.js
│       ├── categoryRoutes.js
│       └── dashboardRoutes.js
└── data/                  # Auto-created JSON storage
    ├── users.json
    ├── subscriptions.json
    └── categories.json
```

## License

MIT
