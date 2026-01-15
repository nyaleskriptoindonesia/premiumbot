import { config, logger } from '../config/index.js';
import { tokenRepository } from '../db/repository.js';
import { fetchTokenData } from '../solana/dexscreener.js';
import { isLiquidityRemoved } from '../solana/filters.js';
import { alerter } from './alerter.js';
import type { TrackedTokenDoc, TokenUpdate } from '../types/index.js';

/**
 * Token Tracker
 * Monitors tracked tokens for significant changes and triggers updates
 */
export class TokenTracker {
  private isRunning = false;
  private intervalId: NodeJS.Timeout | null = null;

  /**
   * Start tracking tokens for updates
   */
  start(): void {
    if (this.isRunning) {
      logger.warn('Token tracker is already running');
      return;
    }

    this.isRunning = true;
    logger.info('📊 Starting token tracker...');

    // Initial check
    this.checkTokensForUpdates();

    // Set interval for periodic checks
    this.intervalId = setInterval(
      () => this.checkTokensForUpdates(),
      config.updates.intervalMs
    );

    logger.info(`✅ Token tracker started (interval: ${config.updates.intervalMs / 1000}s)`);
  }

  /**
   * Check all tracked tokens for significant changes
   */
  private async checkTokensForUpdates(): Promise<void> {
    try {
      // Get tokens ready for update (past cooldown)
      const tokens = await tokenRepository.getTokensReadyForUpdate(
        config.updates.cooldownSeconds
      );

      if (tokens.length === 0) {
        logger.debug('No tokens ready for update check');
        return;
      }

      logger.debug({ count: tokens.length }, 'Checking tokens for updates');

      for (const token of tokens) {
        await this.checkToken(token);
        
        // Small delay to avoid rate limits
        await this.sleep(1000);
      }
    } catch (error) {
      logger.error({ error }, 'Error checking tokens for updates');
    }
  }

  /**
   * Check single token for updates
   */
  private async checkToken(token: TrackedTokenDoc): Promise<void> {
    try {
      // Fetch current metrics
      const metrics = await fetchTokenData(token.tokenAddress);
      if (!metrics) {
        logger.debug({ tokenAddress: token.tokenAddress }, 'Could not fetch metrics for update');
        return;
      }

      // Check for rug (liquidity removed)
      if (isLiquidityRemoved(token.initialLiquidity, metrics.liquidity)) {
        await alerter.sendRugAlert(token, 'Liquidity has been removed');
        return;
      }

      // Calculate changes
      const update = this.calculateUpdate(token, metrics);

      // Update metrics in database
      await tokenRepository.updateMetrics(
        token.tokenAddress,
        metrics.price,
        metrics.marketCap,
        metrics.liquidity,
        metrics.volume24h
      );

      // Send alert if significant change detected
      if (update.shouldAlert) {
        logger.info(
          { 
            token: token.symbol, 
            reason: update.alertReason,
            priceChange: update.priceChangePercent,
          },
          '📈 Significant change detected'
        );

        await alerter.sendUpdateAlert(
          token,
          update.priceChangePercent,
          update.mcChangePercent,
          update.volumeMultiplier
        );
      }
    } catch (error) {
      logger.error({ error, tokenAddress: token.tokenAddress }, 'Error checking token');
    }
  }

  /**
   * Calculate update metrics and determine if alert should fire
   */
  private calculateUpdate(
    token: TrackedTokenDoc,
    currentMetrics: { price: number; marketCap: number; liquidity: number; volume24h: number }
  ): TokenUpdate {
    // Calculate percentage changes from INITIAL values
    const priceChangePercent = token.initialPrice > 0
      ? ((currentMetrics.price - token.initialPrice) / token.initialPrice) * 100
      : 0;

    const mcChangePercent = token.initialMarketCap > 0
      ? ((currentMetrics.marketCap - token.initialMarketCap) / token.initialMarketCap) * 100
      : 0;

    const liquidityChangePercent = token.initialLiquidity > 0
      ? ((currentMetrics.liquidity - token.initialLiquidity) / token.initialLiquidity) * 100
      : 0;

    const volumeMultiplier = token.initialVolume > 0
      ? currentMetrics.volume24h / token.initialVolume
      : 1;

    // Determine if we should alert
    let shouldAlert = false;
    let alertReason = '';

    // Check price threshold
    if (priceChangePercent >= config.updates.priceChangeThreshold) {
      shouldAlert = true;
      alertReason = `Price +${priceChangePercent.toFixed(1)}%`;
    }

    // Check market cap threshold
    if (mcChangePercent >= config.updates.mcChangeThreshold) {
      shouldAlert = true;
      alertReason = alertReason 
        ? `${alertReason}, MC +${mcChangePercent.toFixed(1)}%`
        : `MC +${mcChangePercent.toFixed(1)}%`;
    }

    // Check volume spike
    if (volumeMultiplier >= config.updates.volumeSpikeMultiplier) {
      shouldAlert = true;
      alertReason = alertReason
        ? `${alertReason}, Volume ${volumeMultiplier.toFixed(1)}×`
        : `Volume ${volumeMultiplier.toFixed(1)}×`;
    }

    // Check liquidity added
    if (liquidityChangePercent >= config.updates.liquidityChangeThreshold) {
      shouldAlert = true;
      alertReason = alertReason
        ? `${alertReason}, Liq +${liquidityChangePercent.toFixed(0)}%`
        : `Liq +${liquidityChangePercent.toFixed(0)}%`;
    }

    return {
      token,
      priceChangePercent,
      mcChangePercent,
      volumeMultiplier,
      liquidityChangePercent,
      shouldAlert,
      alertReason,
    };
  }

  /**
   * Stop tracking
   */
  stop(): void {
    this.isRunning = false;
    if (this.intervalId) {
      clearInterval(this.intervalId);
      this.intervalId = null;
    }
    logger.info('🛑 Token tracker stopped');
  }

  /**
   * Check if running
   */
  isActive(): boolean {
    return this.isRunning;
  }

  /**
   * Sleep helper
   */
  private sleep(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
}

// Export singleton
export const tokenTracker = new TokenTracker();
