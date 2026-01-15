import 'dotenv/config';

// Simple console logger (avoid pino type issues)
export const logger = {
  info: (obj: any, msg?: string) => {
    if (typeof obj === 'string') {
      console.log(`[INFO] ${obj}`);
    } else {
      console.log(`[INFO] ${msg || ''}`, obj);
    }
  },
  warn: (obj: any, msg?: string) => {
    if (typeof obj === 'string') {
      console.warn(`[WARN] ${obj}`);
    } else {
      console.warn(`[WARN] ${msg || ''}`, obj);
    }
  },
  error: (obj: any, msg?: string) => {
    if (typeof obj === 'string') {
      console.error(`[ERROR] ${obj}`);
    } else {
      console.error(`[ERROR] ${msg || ''}`, obj);
    }
  },
  fatal: (obj: any, msg?: string) => {
    if (typeof obj === 'string') {
      console.error(`[FATAL] ${obj}`);
    } else {
      console.error(`[FATAL] ${msg || ''}`, obj);
    }
  },
  debug: (obj: any, msg?: string) => {
    if (process.env.DEBUG) {
      if (typeof obj === 'string') {
        console.log(`[DEBUG] ${obj}`);
      } else {
        console.log(`[DEBUG] ${msg || ''}`, obj);
      }
    }
  },
};

// Required environment variables - fail startup if missing
const requiredEnvVars = [
  'MONGODB_URI',
  'TELEGRAM_BOT_TOKEN',
  'TELEGRAM_CHANNEL_ID',
] as const;

function validateEnv(): void {
  const missing: string[] = [];
  
  for (const envVar of requiredEnvVars) {
    if (!process.env[envVar]) {
      missing.push(envVar);
    }
  }
  
  if (missing.length > 0) {
    logger.fatal(
      `❌ Missing required environment variables: ${missing.join(', ')}`
    );
    logger.fatal('Please check your .env file or Railway environment settings.');
    process.exit(1);
  }
}

// Validate on import
validateEnv();

export const config = {
  // MongoDB
  mongodb: {
    uri: process.env.MONGODB_URI!,
    dbName: 'token_alert_bot',
  },

  // Telegram
  telegram: {
    botToken: process.env.TELEGRAM_BOT_TOKEN!,
    channelId: process.env.TELEGRAM_CHANNEL_ID!,
  },

  // Solana
  solana: {
    rpcUrl: process.env.SOLANA_RPC_URL || 'https://api.mainnet-beta.solana.com',
    heliusApiKey: process.env.HELIUS_API_KEY,
  },

  // Detection Settings
  detection: {
    minLiquiditySol: Number(process.env.MIN_LIQUIDITY_SOL) || 3,
    maxDevSoldPercent: Number(process.env.MAX_DEV_SOLD_PERCENT) || 40,
    maxFakeLiquidityPercent: Number(process.env.MAX_FAKE_LIQUIDITY_PERCENT) || 30,
    intervalMs: Number(process.env.DETECTION_INTERVAL_MS) || 30000,
  },

  // Update Settings
  updates: {
    intervalMs: Number(process.env.UPDATE_INTERVAL_MS) || 60000,
    priceChangeThreshold: Number(process.env.PRICE_CHANGE_THRESHOLD) || 10,
    mcChangeThreshold: Number(process.env.MC_CHANGE_THRESHOLD) || 15,
    volumeSpikeMultiplier: Number(process.env.VOLUME_SPIKE_MULTIPLIER) || 2,
    liquidityChangeThreshold: Number(process.env.LIQUIDITY_CHANGE_THRESHOLD) || 20,
    cooldownSeconds: Number(process.env.UPDATE_COOLDOWN_SECONDS) || 180,
  },
} as const;

export type Config = typeof config;
