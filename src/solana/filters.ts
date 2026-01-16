import { logger } from '../config/index.js';
import { ALERT_THRESHOLDS } from '../config/constants.js';
import type { TokenMetrics, FilterResult } from '../types/index.js';

/**
 * Minimum marketcap threshold for auto-posting to channel
 * Token harus mencapai 15k USD marketcap untuk di-post
 */
const MIN_MARKETCAP_FOR_ALERT = 15000; // 15k USD

/**
 * Check if token has reached 15k marketcap threshold
 * Token dari Pump.fun akan di-post otomatis ketika mencapai 15k MC
 */
export function check15kMarketcap(metrics: TokenMetrics): FilterResult {
  const details = {
    liquiditySol: metrics.liquiditySol,
    devSoldPercent: metrics.devSoldPercent,
    fakeLiquidityPercent: metrics.fakeLiquidityPercent,
    lpRemoved: false,
    mintEnabled: false,
  };

  // Check if marketcap has reached 15k threshold
  if (metrics.marketCap < MIN_MARKETCAP_FOR_ALERT) {
    return {
      passed: false,
      reason: `Marketcap below 15k: $${metrics.marketCap.toLocaleString()} (min: $${MIN_MARKETCAP_FOR_ALERT.toLocaleString()})`,
      details,
    };
  }

  // Marketcap has reached 15k - ready for alert!
  return {
    passed: true,
    details,
  };
}

/**
 * Check if token is likely a honeypot or scam
 */
export function isLikelyScam(metrics: TokenMetrics): boolean {
  // Check for common scam indicators
  const name = metrics.token.name.toLowerCase();
  const symbol = metrics.token.symbol.toLowerCase();
  
  // Common scam patterns
  const scamPatterns = [
    'airdrop', 'reward', 'claim', 'free',
    'x100', 'x1000', '10000x',
    'elon', 'musk', 'trump', // Unless verified
  ];
  
  for (const pattern of scamPatterns) {
    if (name.includes(pattern) || symbol.includes(pattern)) {
      // Not a definitive indicator, but flag for review
      logger.debug({ name, symbol }, 'Token name/symbol contains potential scam pattern');
    }
  }
  
  // High holder concentration + low liquidity = likely scam
  if (metrics.top10Percent > 90 && metrics.liquiditySol < 5) {
    return true;
  }
  
  // Dev holds majority + new token = risky
  if (metrics.devSoldPercent === 0 && metrics.liquiditySol < 3) {
    // Could be dev hasn't sold but pool is small
    return false;
  }
  
  return false;
}

/**
 * Check if liquidity has been removed since detection
 */
export function isLiquidityRemoved(
  initialLiquidity: number,
  currentLiquidity: number
): boolean {
  if (initialLiquidity === 0) return false;
  
  const dropPercent = ((initialLiquidity - currentLiquidity) / initialLiquidity) * 100;
  
  // More than 80% liquidity removed is a rug
  return dropPercent > 80;
}

/**
 * Calculate risk score (0-100, higher = more risky)
 */
export function calculateRiskScore(metrics: TokenMetrics): number {
  let score = 0;
  
  // Low liquidity increases risk
  if (metrics.liquiditySol < 3) score += 30;
  else if (metrics.liquiditySol < 10) score += 15;
  else if (metrics.liquiditySol < 25) score += 5;
  
  // High dev sold increases risk
  if (metrics.devSoldPercent > 30) score += 25;
  else if (metrics.devSoldPercent > 20) score += 15;
  else if (metrics.devSoldPercent > 10) score += 5;
  
  // High fake liquidity increases risk
  if (metrics.fakeLiquidityPercent > 20) score += 20;
  else if (metrics.fakeLiquidityPercent > 10) score += 10;
  
  // High bundle/sniper percentage increases risk
  if (metrics.bundlePercent > 30) score += 15;
  if (metrics.sniperPercent > 40) score += 10;
  
  // High top 10 holder concentration
  if (metrics.top10Percent > 80) score += 15;
  else if (metrics.top10Percent > 70) score += 5;
  
  // Very new tokens are riskier
  if (metrics.poolAgeSeconds < 300) score += 10; // < 5 min
  
  return Math.min(100, score);
}

/**
 * Get risk level label
 */
export function getRiskLevel(score: number): 'LOW' | 'MEDIUM' | 'HIGH' | 'EXTREME' {
  if (score < 25) return 'LOW';
  if (score < 50) return 'MEDIUM';
  if (score < 75) return 'HIGH';
  return 'EXTREME';
}
