import { logger } from '../config/index.js';
import { solanaAdapter } from '../solana/adapter.js';
import { fetchTokenData } from '../solana/dexscreener.js';
import { check15kMarketcap } from '../solana/filters.js';
import { tokenRepository } from '../db/repository.js';
import { alerter } from './alerter.js';
import type { PoolInfo, TokenMetrics } from '../types/index.js';

/**
 * Token Detector
 * Subscribes to new pool events and triggers alerts for valid tokens
 */
export class TokenDetector {
  private isRunning = false;

  /**
   * Start detecting new tokens
   */
  async start(): Promise<void> {
    if (this.isRunning) {
      logger.warn('Token detector is already running');
      return;
    }

    this.isRunning = true;
    logger.info('🔍 Starting token detector...');

    // Subscribe to new pool events
    await solanaAdapter.subscribeToNewPools(this.handleNewPool.bind(this));

    logger.info('✅ Token detector started');
  }

  /**
   * Handle new pool detection
   */
  private async handleNewPool(pool: PoolInfo): Promise<void> {
    const tokenAddress = pool.token.address;

    try {
      logger.info(
        { 
          token: pool.token.symbol, 
          address: tokenAddress,
          dex: pool.dex,
          liquidity: pool.initialLiquiditySol,
        },
        '🆕 New pool detected'
      );

      // Check if token already exists in database
      const exists = await tokenRepository.exists(tokenAddress);
      if (exists) {
        logger.debug({ tokenAddress }, 'Token already tracked, skipping');
        return;
      }

      // Fetch full metrics from DexScreener
      const metrics = await fetchTokenData(tokenAddress);
      if (!metrics) {
        logger.warn({ tokenAddress }, 'Could not fetch token metrics');
        return;
      }

      // Check 15k marketcap threshold (Pump.fun tokens)
      const marketcapCheck = check15kMarketcap(metrics);
      if (!marketcapCheck.passed) {
        logger.info(
          { tokenAddress, marketCap: metrics.marketCap, reason: marketcapCheck.reason },
          '⏳ Token below 15k marketcap, waiting...'
        );
        return;
      }

      // Token passed all checks - send alert!
      logger.info(
        {
          token: metrics.token.name,
          symbol: metrics.token.symbol,
          mc: metrics.marketCap,
          liq: metrics.liquiditySol,
        },
        '✅ Token passed filters, sending alert'
      );

      await alerter.sendInitialAlert(metrics);

    } catch (error) {
      logger.error({ error, tokenAddress }, 'Error processing new pool');
    }
  }

  /**
   * Stop detecting
   */
  async stop(): Promise<void> {
    this.isRunning = false;
    await solanaAdapter.unsubscribe();
    logger.info('🛑 Token detector stopped');
  }

  /**
   * Check if running
   */
  isActive(): boolean {
    return this.isRunning;
  }
}

// Export singleton
export const tokenDetector = new TokenDetector();
