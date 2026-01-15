import { config, logger } from '../config/index.js';
import { tokenRepository, alertRepository } from '../db/repository.js';
import { postTokenAlert, replyWithUpdate, sendRugWarning } from '../bot/index.js';
import type { TokenMetrics, TrackedTokenDoc } from '../types/index.js';

/**
 * Alerter
 * Handles sending initial alerts and update replies to Telegram
 */
export class Alerter {
  /**
   * Send initial token alert to channel
   */
  async sendInitialAlert(metrics: TokenMetrics): Promise<void> {
    const tokenAddress = metrics.token.address;

    try {
      // Double-check token doesn't exist (race condition prevention)
      const exists = await tokenRepository.exists(tokenAddress);
      if (exists) {
        logger.debug({ tokenAddress }, 'Token already alerted, skipping duplicate');
        return;
      }

      // Post to Telegram channel
      const messageId = await postTokenAlert(metrics);

      // Save to database
      await tokenRepository.create(
        metrics,
        messageId,
        config.telegram.channelId
      );

      // Save alert record
      await alertRepository.createInitialAlert(
        tokenAddress,
        messageId,
        config.telegram.channelId,
        metrics.price,
        metrics.marketCap,
        metrics.liquidity
      );

      logger.info(
        { token: metrics.token.symbol, messageId },
        '🎯 Initial alert sent and saved'
      );
    } catch (error) {
      logger.error({ error, tokenAddress }, 'Failed to send initial alert');
    }
  }

  /**
   * Send update reply for tracked token
   */
  async sendUpdateAlert(
    token: TrackedTokenDoc,
    priceChangePercent: number,
    mcChangePercent: number,
    volumeMultiplier: number
  ): Promise<void> {
    try {
      // Check cooldown
      const cooldownMs = config.updates.cooldownSeconds * 1000;
      const timeSinceLastAlert = Date.now() - token.lastAlertAt.getTime();

      if (timeSinceLastAlert < cooldownMs) {
        logger.debug(
          { tokenAddress: token.tokenAddress, timeSinceLastAlert },
          'Update skipped due to cooldown'
        );
        return;
      }

      // Send reply
      const messageId = await replyWithUpdate(
        token.messageId,
        token,
        priceChangePercent,
        mcChangePercent,
        volumeMultiplier
      );

      // Update last alert timestamp
      await tokenRepository.updateLastAlert(token.tokenAddress);

      // Save alert record
      await alertRepository.createUpdateAlert(
        token.tokenAddress,
        messageId,
        config.telegram.channelId,
        token.currentPrice,
        token.currentMarketCap,
        token.currentLiquidity,
        priceChangePercent,
        token.messageId
      );

      logger.info(
        { token: token.symbol, priceChange: priceChangePercent },
        '📤 Update alert sent'
      );
    } catch (error) {
      logger.error({ error, tokenAddress: token.tokenAddress }, 'Failed to send update alert');
    }
  }

  /**
   * Send rug warning for a token
   */
  async sendRugAlert(token: TrackedTokenDoc, reason: string): Promise<void> {
    try {
      await sendRugWarning(token.messageId, token.name, reason);
      await tokenRepository.markAsRugged(token.tokenAddress);
      
      logger.warn(
        { token: token.symbol, reason },
        '🚨 Rug alert sent'
      );
    } catch (error) {
      logger.error({ error, tokenAddress: token.tokenAddress }, 'Failed to send rug alert');
    }
  }
}

// Export singleton
export const alerter = new Alerter();
