# Ethereal Ledger Mobile

React Native app for Ethereal Ledger - runs on **Expo Go**.

## Quick Start

### 1. Install Dependencies

```bash
cd mobile
npm install
```

### 2. Update API URL

Edit `app.json` and replace the IP with your computer's local IP:

```json
"extra": {
  "apiUrl": "http://YOUR_IP:3000"
}
```

Find your IP:
- **Windows:** `ipconfig` → look for IPv4 address
- **Mac:** `ifconfig | grep inet` → look for `192.168.x.x`

### 3. Start the Backend

```bash
cd ../backend
npm start
```

### 4. Launch on Your Phone

```bash
cd mobile
npx expo start
```

Then:
1. Install **Expo Go** app from App Store / Play Store
2. Scan the QR code that appears in your terminal
3. App opens on your phone!

## Project Structure

```
mobile/
├── App.js                 # Navigation setup
├── app.json               # Expo config (update API URL here)
├── package.json
├── babel.config.js
├── api/
│   ├── client.js          # Axios config
│   ├── dashboard.js       # Dashboard API calls
│   └── subscriptions.js   # Subscription API calls
└── screens/
    ├── DashboardScreen.js       # Main dashboard
    ├── PulseScreen.js           # Analytics & zombies
    ├── EntryScreen.js           # Add subscription
    ├── VaultScreen.js           # Profile & settings
    ├── SubscriptionDetailScreen.js  # Subscription details
    └── CategoriesScreen.js      # Category management
```

## Screens

| Screen | Description |
|--------|-------------|
| **Dashboard** | Monthly burn, upcoming renewals, quick stats |
| **Pulse** | Yearly commitment, spend distribution, zombie list |
| **Entry** | Add new subscription with categories |
| **Vault** | Profile, notifications, security settings |

## Troubleshooting

### "Network Error" on phone
1. Make sure phone and computer are on **same WiFi**
2. Check firewall isn't blocking port 3000
3. Verify `apiUrl` in `app.json` matches your computer's IP

### QR code won't scan
- Press `w` in terminal to open in browser instead
- Or use **Expo Go** → "Enter URL manually"

### Backend not connecting
```bash
# Test backend is running
curl http://YOUR_IP:3000/api/health
```

## Build for Production

```bash
# Create native builds (requires Expo account)
npx expo build:android
npx expo build:ios
```

## Tech Stack

- React Native 0.73
- Expo SDK 50
- React Navigation (Bottom Tabs + Native Stack)
- Axios for API calls
- Material Icons
