// ═══════════════════════════════════════════
// Core Token Types
// ═══════════════════════════════════════════

export interface TokenInfo {
  address: string;
  name: string;
  symbol: string;
  decimals: number;
  image?: string;
}

export interface PoolInfo {
  address: string;
  token: TokenInfo;
  createdAt: Date;
  dex: string;
  initialLiquidity: number;
  initialLiquiditySol: number;
}

// ═══════════════════════════════════════════
// Token Metrics (from DexScreener/On-chain)
// ═══════════════════════════════════════════

export interface TokenMetrics {
  // Basic Info
  token: TokenInfo;
  poolAge: string;
  poolAgeSeconds: number;
  
  // Price Data
  price: number;
  priceChange5m: number;
  priceChange1h: number;
  priceChange24h: number;
  
  // Market Data
  marketCap: number;
  liquidity: number;
  liquiditySol: number;
  fakeLiquidityPercent: number;
  
  // DEX Info
  dexPaid: boolean;
  hasAds: boolean;
  
  // Holder Analysis
  holders: number;
  top10Percent: number;
  
  // Bundle/Sniper Analysis
  bundles: number;
  bundlePercent: number;
  snipers: number;
  sniperPercent: number;
  
  // Developer Info
  devSol: number;
  devSoldPercent: number;
  
  // Volume
  volume5m: number;
  volume24h: number;
  
  // Timestamps
  detectedAt: Date;
  lastUpdated: Date;
}

// ═══════════════════════════════════════════
// MongoDB Document Types
// ═══════════════════════════════════════════

export interface TrackedTokenDoc {
  _id?: string;
  tokenAddress: string;
  
  // Token Info
  name: string;
  symbol: string;
  dex: string;
  
  // Initial Metrics (at detection)
  initialPrice: number;
  initialMarketCap: number;
  initialLiquidity: number;
  initialVolume: number;
  
  // Current Metrics
  currentPrice: number;
  currentMarketCap: number;
  currentLiquidity: number;
  currentVolume: number;
  
  // Holder Data
  holders: number;
  
  // Developer Data
  devSoldPercent: number;
  
  // Telegram Message
  messageId: number;
  chatId: string;
  
  // Timestamps
  detectedAt: Date;
  lastUpdated: Date;
  lastAlertAt: Date;
  
  // Flags
  isActive: boolean;
  isRugged: boolean;
}

export interface AlertMessageDoc {
  _id?: string;
  tokenAddress: string;
  messageId: number;
  chatId: string;
  
  // Alert Type
  type: 'INITIAL' | 'UPDATE' | 'RUG_WARNING';
  
  // Content at time of alert
  price: number;
  marketCap: number;
  liquidity: number;
  priceChangePercent?: number;
  
  // Timestamps
  createdAt: Date;
  
  // Parent message (for replies)
  replyToMessageId?: number;
}

// ═══════════════════════════════════════════
// Anti-Rug Filter Result
// ═══════════════════════════════════════════

export interface FilterResult {
  passed: boolean;
  reason?: string;
  details: {
    liquiditySol: number;
    devSoldPercent: number;
    fakeLiquidityPercent: number;
    lpRemoved: boolean;
    mintEnabled: boolean;
  };
}

// ═══════════════════════════════════════════
// Update Detection
// ═══════════════════════════════════════════

export interface TokenUpdate {
  token: TrackedTokenDoc;
  
  // Changes
  priceChangePercent: number;
  mcChangePercent: number;
  volumeMultiplier: number;
  liquidityChangePercent: number;
  
  // Should alert?
  shouldAlert: boolean;
  alertReason?: string;
}

// ═══════════════════════════════════════════
// DexScreener API Types
// ═══════════════════════════════════════════

export interface DexScreenerPair {
  chainId: string;
  dexId: string;
  url: string;
  pairAddress: string;
  baseToken: {
    address: string;
    name: string;
    symbol: string;
  };
  quoteToken: {
    address: string;
    name: string;
    symbol: string;
  };
  priceNative: string;
  priceUsd: string;
  txns: {
    m5: { buys: number; sells: number };
    h1: { buys: number; sells: number };
    h24: { buys: number; sells: number };
  };
  volume: {
    m5: number;
    h1: number;
    h24: number;
  };
  priceChange: {
    m5: number;
    h1: number;
    h24: number;
  };
  liquidity: {
    usd: number;
    base: number;
    quote: number;
  };
  fdv: number;
  marketCap: number;
  pairCreatedAt: number;
  info?: {
    imageUrl?: string;
    websites?: { label: string; url: string }[];
    socials?: { type: string; url: string }[];
  };
}

export interface DexScreenerResponse {
  schemaVersion: string;
  pairs: DexScreenerPair[] | null;
}
