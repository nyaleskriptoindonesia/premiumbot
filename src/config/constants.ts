// ═══════════════════════════════════════════
// DEX Program IDs on Solana
// ═══════════════════════════════════════════

export const DEX_PROGRAMS = {
  RAYDIUM_V4: 'CAMMCzo5YL8w4VFF8KVHrK22GGUsp5VTaW7grrKgrWqK',
  RAYDIUM_LEGACY: '675kPX9MHTjS2zt1qfr1NYHuzeLXfQM9H24wFSUt1Mp8',
  METEORA: 'LBUZKhRxPF3XUpBCjp4YzTKgLccjZhTSDM9YuVaPwxo',
  PUMP_FUN: '6EF8rrecthR5Dkzon8Nwu78hRvfCKubJ14M5uBEwF6P',
} as const;

// ═══════════════════════════════════════════
// Supported DEX Names
// ═══════════════════════════════════════════

export const DEX_NAMES = {
  [DEX_PROGRAMS.RAYDIUM_V4]: 'Raydium',
  [DEX_PROGRAMS.RAYDIUM_LEGACY]: 'Raydium',
  [DEX_PROGRAMS.METEORA]: 'Meteora',
  [DEX_PROGRAMS.PUMP_FUN]: 'Pump.fun',
} as const;

// ═══════════════════════════════════════════
// Trading Links Templates
// ═══════════════════════════════════════════

export const TRADING_LINKS = {
  phantom: (address: string) => `https://phantom.app/ul/swap/${address}`,
  trojan: (address: string) => `https://t.me/SolTradingBot?start=${address}`,
  gmgn: (address: string) => `https://gmgn.ai/sol/token/${address}`,
  photon: (address: string) => `https://photon-sol.tinyastro.io/en/lp/${address}`,
  dexscreener: (address: string) => `https://dexscreener.com/solana/${address}`,
  birdeye: (address: string) => `https://birdeye.so/token/${address}?chain=solana`,
} as const;

// ═══════════════════════════════════════════
// Alert Thresholds
// ═══════════════════════════════════════════

export const ALERT_THRESHOLDS = {
  // Price change for update alerts
  MINOR_PUMP: 10,      // +10%
  MAJOR_PUMP: 50,      // +50%
  MOONSHOT: 100,       // +100%
  
  // Marketcap threshold for auto-post (Pump.fun tokens)
  MIN_MARKETCAP_FOR_ALERT: 15000, // 15k USD - token harus mencapai ini untuk di-post
  
  // Optional safety thresholds (kept for reference)
  MIN_LIQUIDITY_SOL: 3,
  MIN_HOLDERS: 10,
} as const;

// ═══════════════════════════════════════════
// Timing Constants
// ═══════════════════════════════════════════

export const TIMING = {
  // How often to check for new tokens (ms)
  DETECTION_INTERVAL: 30_000,  // 30 seconds
  
  // How often to check tracked tokens for updates (ms)
  UPDATE_INTERVAL: 60_000,     // 60 seconds
  
  // Minimum time between update alerts per token (ms)
  UPDATE_COOLDOWN: 180_000,    // 3 minutes
  
  // DexScreener API rate limit delay (ms)
  API_DELAY: 1_000,            // 1 second
  
  // WebSocket reconnect delay (ms)
  WS_RECONNECT_DELAY: 5_000,   // 5 seconds
} as const;

// ═══════════════════════════════════════════
// Emojis for Messages
// ═══════════════════════════════════════════

export const EMOJI = {
  fire: '🔥',
  rocket: '🚀',
  chart: '📈',
  money: '💰',
  water: '💧',
  warning: '⚠️',
  check: '✅',
  cross: '❌',
  red: '🔴',
  green: '🟢',
  users: '👥',
  trophy: '🏆',
  package: '📦',
  target: '🎯',
  dev: '👨‍💻',
  contract: '📜',
  clock: '⏱',
  volume: '📊',
  lightning: '⚡',
  bird: '🐦',
  ads: '📢',
  solana: '🟢',
} as const;
