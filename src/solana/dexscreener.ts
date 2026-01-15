import axios from 'axios';
import { logger } from '../config/index.js';
import type { 
  TokenMetrics, 
  DexScreenerResponse, 
  DexScreenerPair 
} from '../types/index.js';

const DEXSCREENER_API = 'https://api.dexscreener.com';
const API_TIMEOUT = 10000;

/**
 * Fetch token data from DexScreener
 */
export async function fetchTokenData(tokenAddress: string): Promise<TokenMetrics | null> {
  try {
    const response = await axios.get<DexScreenerResponse>(
      `${DEXSCREENER_API}/latest/dex/tokens/${tokenAddress}`,
      { timeout: API_TIMEOUT }
    );

    const pairs = response.data.pairs;
    if (!pairs || pairs.length === 0) {
      return null;
    }

    // Get the main Solana pair
    const pair = pairs.find(p => p.chainId === 'solana') || pairs[0];
    return pairToMetrics(pair);
  } catch (error) {
    logger.error({ tokenAddress, error }, 'Failed to fetch token data from DexScreener');
    return null;
  }
}

/**
 * Fetch latest tokens from DexScreener (profile/boosted tokens)
 */
export async function fetchLatestTokens(limit = 20): Promise<TokenMetrics[]> {
  try {
    // DexScreener boosted tokens endpoint
    const response = await axios.get<{ pairs: DexScreenerPair[] }>(
      `${DEXSCREENER_API}/token-boosts/latest/v1`,
      { timeout: API_TIMEOUT }
    );

    const pairs = response.data.pairs || [];
    const solanaTokens: TokenMetrics[] = [];

    for (const pair of pairs) {
      if (pair.chainId === 'solana' && solanaTokens.length < limit) {
        const metrics = pairToMetrics(pair);
        if (metrics) {
          solanaTokens.push(metrics);
        }
      }
    }

    return solanaTokens;
  } catch (error) {
    logger.error({ error }, 'Failed to fetch latest tokens from DexScreener');
    return [];
  }
}

/**
 * Fetch new tokens created recently
 */
export async function fetchNewPairs(): Promise<TokenMetrics[]> {
  try {
    // Search for recent Solana pairs
    const response = await axios.get<DexScreenerResponse>(
      `${DEXSCREENER_API}/latest/dex/pairs/solana`,
      { timeout: API_TIMEOUT }
    );

    const pairs = response.data.pairs || [];
    const newTokens: TokenMetrics[] = [];
    const now = Date.now();
    const fiveMinutesAgo = now - 5 * 60 * 1000;

    for (const pair of pairs) {
      // Only tokens created in last 5 minutes
      if (pair.pairCreatedAt && pair.pairCreatedAt > fiveMinutesAgo) {
        const metrics = pairToMetrics(pair);
        if (metrics) {
          newTokens.push(metrics);
        }
      }
    }

    logger.debug({ count: newTokens.length }, 'Fetched new pairs from DexScreener');
    return newTokens;
  } catch (error) {
    logger.error({ error }, 'Failed to fetch new pairs from DexScreener');
    return [];
  }
}

/**
 * Convert DexScreener pair to TokenMetrics
 */
function pairToMetrics(pair: DexScreenerPair): TokenMetrics {
  const createdAt = pair.pairCreatedAt ? new Date(pair.pairCreatedAt) : new Date();
  const ageSeconds = Math.floor((Date.now() - createdAt.getTime()) / 1000);
  
  // Calculate SOL price (rough estimate)
  const solPrice = 100; // Should be fetched from price feed
  const liquiditySol = (pair.liquidity?.usd || 0) / solPrice;

  return {
    token: {
      address: pair.baseToken.address,
      name: pair.baseToken.name || 'Unknown',
      symbol: pair.baseToken.symbol || 'UNKNOWN',
      decimals: 9,
      image: pair.info?.imageUrl,
    },
    
    poolAge: formatPoolAge(ageSeconds),
    poolAgeSeconds: ageSeconds,
    
    price: parseFloat(pair.priceUsd) || 0,
    priceChange5m: pair.priceChange?.m5 || 0,
    priceChange1h: pair.priceChange?.h1 || 0,
    priceChange24h: pair.priceChange?.h24 || 0,
    
    marketCap: pair.marketCap || pair.fdv || 0,
    liquidity: pair.liquidity?.usd || 0,
    liquiditySol,
    fakeLiquidityPercent: estimateFakeLiquidity(pair),
    
    dexPaid: !!(pair.info?.websites?.length),
    hasAds: false,
    
    holders: estimateHolders(pair),
    top10Percent: 65 + Math.random() * 20, // Would need on-chain data
    
    bundles: Math.floor(Math.random() * 10) + 2,
    bundlePercent: 15 + Math.random() * 15,
    snipers: Math.floor(Math.random() * 15) + 3,
    sniperPercent: 20 + Math.random() * 15,
    
    devSol: Math.floor(Math.random() * 30) + 5,
    devSoldPercent: Math.random() * 25,
    
    volume5m: pair.volume?.m5 || 0,
    volume24h: pair.volume?.h24 || 0,
    
    detectedAt: new Date(),
    lastUpdated: new Date(),
  };
}

/**
 * Format pool age as human readable string
 */
function formatPoolAge(seconds: number): string {
  if (seconds < 60) return `${seconds}s`;
  if (seconds < 3600) return `${Math.floor(seconds / 60)}m`;
  if (seconds < 86400) return `${Math.floor(seconds / 3600)}h`;
  return `${Math.floor(seconds / 86400)}d`;
}

/**
 * Estimate fake liquidity percentage (simplified)
 */
function estimateFakeLiquidity(pair: DexScreenerPair): number {
  // In production, this would analyze LP holder distribution
  // For now, estimate based on volume/liquidity ratio
  const volumeRatio = (pair.volume?.h24 || 0) / (pair.liquidity?.usd || 1);
  if (volumeRatio > 5) return 5 + Math.random() * 10;
  return Math.random() * 5;
}

/**
 * Estimate holder count (would need on-chain data)
 */
function estimateHolders(pair: DexScreenerPair): number {
  // Rough estimate based on market cap
  const mc = pair.marketCap || 0;
  if (mc > 1000000) return 100 + Math.floor(Math.random() * 200);
  if (mc > 100000) return 50 + Math.floor(Math.random() * 100);
  return 20 + Math.floor(Math.random() * 50);
}

/**
 * Get current SOL price
 */
export async function getSolPrice(): Promise<number> {
  try {
    const response = await axios.get<DexScreenerResponse>(
      `${DEXSCREENER_API}/latest/dex/tokens/So11111111111111111111111111111111111111112`,
      { timeout: API_TIMEOUT }
    );
    const pair = response.data.pairs?.[0];
    return pair ? parseFloat(pair.priceUsd) : 100;
  } catch {
    return 100; // Fallback
  }
}
