# Solana Token Alert Bot

Fully automated Telegram bot that detects new tokens on Pump.fun and Raydium,
then posts alerts to a Telegram channel with auto-update replies.

## Features

- 🔥 **Fully Automated** - No manual commands needed
- 📡 **Real-time Detection** - Helius WebSocket or DexScreener polling
- 📮 **Auto-posts** to Telegram channel
- 🔁 **Auto-replies** with updates (+10% price, +15% MC, 2× volume)
- 🛡️ **Anti-rug Filters** - Liquidity, dev sold, fake LP checks
- 💾 **MongoDB Storage** - Tracks tokens and messages

## Quick Start

### 1. Install Dependencies

```bash
npm install
```

### 2. Configure Environment

Copy `.env.example` to `.env` and fill in your values:

```bash
cp .env.example .env
```

Required:

- `MONGODB_URI` - MongoDB connection string
- `TELEGRAM_BOT_TOKEN` - Bot token from @BotFather
- `TELEGRAM_CHANNEL_ID` - Channel ID (format: -100XXXXXXXXXX)

Optional for real-time detection:

- `HELIUS_API_KEY` - Get from https://helius.dev

### 3. Build

```bash
npm run build
```

### 4. Run

```bash
npm start
```

Or for development:

```bash
npm run dev
```

## Environment Variables

| Variable                | Required | Description                         |
| ----------------------- | -------- | ----------------------------------- |
| `MONGODB_URI`           | ✅       | MongoDB connection string           |
| `TELEGRAM_BOT_TOKEN`    | ✅       | Telegram bot token                  |
| `TELEGRAM_CHANNEL_ID`   | ✅       | Target channel ID                   |
| `HELIUS_API_KEY`        | ❌       | Helius API key for WebSocket        |
| `MIN_LIQUIDITY_SOL`     | ❌       | Minimum liquidity (default: 3)      |
| `MAX_DEV_SOLD_PERCENT`  | ❌       | Max dev sold % (default: 40)        |
| `DETECTION_INTERVAL_MS` | ❌       | Detection interval (default: 30000) |

## Railway Deployment

1. Create new Railway project
2. Connect your repo
3. Add environment variables
4. Deploy!

The bot will automatically start and begin posting alerts.

## Message Format

### Initial Alert

```
🔥 DOGE2025 — $DOGE25

⚡ Pool Age: 2m
💰 Market Cap: $42.5K
💧 Liquidity: $8.2K (82 SOL)
📉 Fake Liquidity: 4%

🐦 Dex: ❌
📢 Ads: ❌
👥 Holders: 47
🏆 Top 10: 68.5%

📦 Bundles: 5 | 22%
🎯 Snipers: 12 | 31%

👨‍💻 Dev Wallet: 15 SOL
🔴 Sold: 8%

📜 Contract Address:
`DogE25xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx`

⏱ 5m Volume: $1.2K
📊 24h Volume: $5.8K

🟢 Solana | 2026-01-15 12:35:00
```

### Update Reply

```
🚀 UPDATE — DOGE2025
📈 Price: +18.5%
💰 MC: +22%
🔥 Volume: 2.4×
```

## Architecture

```
src/
├── index.ts          # Entry point
├── config/           # Environment & constants
├── types/            # TypeScript interfaces
├── db/               # MongoDB connection & repositories
├── solana/           # Token detection & filters
├── bot/              # Telegram bot & formatters
├── core/             # Detector, tracker, alerter
└── scheduler/        # Background jobs
```

## License

MIT
