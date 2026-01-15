import { config, logger } from '../config/index.js';
import { ALERT_THRESHOLDS } from '../config/constants.js';
import type { TokenMetrics, FilterResult } from '../types/index.js';

/**
 * Check if token passes anti-rug filters
 */
export function checkAntiRug(metrics: TokenMetrics): FilterResult {
  const details = {
    liquiditySol: metrics.liquiditySol,
    devSoldPercent: metrics.devSoldPercent,
    fakeLiquidityPercent: metrics.fakeLiquidityPercent,
    lpRemoved: false,
    mintEnabled: false,
  };

  // Check minimum liquidity
  if (metrics.liquiditySol < config.detection.minLiquiditySol) {
    return {
      passed: false,
      reason: `Liquidity too low: ${metrics.liquiditySol.toFixed(1)} SOL (min: ${config.detection.minLiquiditySol} SOL)`,
      details,
    };
  }

  // Check dev sold percentage
  if (metrics.devSoldPercent > config.detection.maxDevSoldPercent) {
    return {
      passed: false,
      reason: `Dev sold too much: ${metrics.devSoldPercent.toFixed(1)}% (max: ${config.detection.maxDevSoldPercent}%)`,
      details,
    };
  }

  // Check fake liquidity
  if (metrics.fakeLiquidityPercent > config.detection.maxFakeLiquidityPercent) {
    return {
      passed: false,
      reason: `Fake liquidity too high: ${metrics.fakeLiquidityPercent.toFixed(1)}% (max: ${config.detection.maxFakeLiquidityPercent}%)`,
      details,
    };
  }

  // Check LP removed (liquidity suddenly drops)
  if (metrics.liquidity < 100 && metrics.marketCap > 10000) {
    details.lpRemoved = true;
    return {
      passed: false,
      reason: 'Liquidity appears to be removed (rug pull indicator)',
      details,
    };
  }

  // All checks passed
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
