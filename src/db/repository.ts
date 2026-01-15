import { getCollections } from './index.js';
import { logger } from '../config/index.js';
import type { TrackedTokenDoc, AlertMessageDoc, TokenMetrics } from '../types/index.js';

// ═══════════════════════════════════════════
// Token Repository
// ═══════════════════════════════════════════

export class TokenRepository {
  /**
   * Check if token already exists
   */
  async exists(tokenAddress: string): Promise<boolean> {
    const { tokens } = getCollections();
    const count = await tokens.countDocuments({ tokenAddress });
    return count > 0;
  }

  /**
   * Get token by address
   */
  async getByAddress(tokenAddress: string): Promise<TrackedTokenDoc | null> {
    const { tokens } = getCollections();
    return await tokens.findOne({ tokenAddress });
  }

  /**
   * Create new tracked token
   */
  async create(
    metrics: TokenMetrics,
    messageId: number,
    chatId: string
  ): Promise<TrackedTokenDoc> {
    const { tokens } = getCollections();
    
    const doc: TrackedTokenDoc = {
      tokenAddress: metrics.token.address,
      name: metrics.token.name,
      symbol: metrics.token.symbol,
      dex: 'Unknown',
      
      // Initial metrics
      initialPrice: metrics.price,
      initialMarketCap: metrics.marketCap,
      initialLiquidity: metrics.liquidity,
      initialVolume: metrics.volume24h,
      
      // Current metrics (same as initial at creation)
      currentPrice: metrics.price,
      currentMarketCap: metrics.marketCap,
      currentLiquidity: metrics.liquidity,
      currentVolume: metrics.volume24h,
      
      // Holder data
      holders: metrics.holders,
      
      // Developer data
      devSoldPercent: metrics.devSoldPercent,
      
      // Telegram
      messageId,
      chatId,
      
      // Timestamps
      detectedAt: new Date(),
      lastUpdated: new Date(),
      lastAlertAt: new Date(),
      
      // Flags
      isActive: true,
      isRugged: false,
    };
    
    await tokens.insertOne(doc);
    logger.info({ tokenAddress: metrics.token.address }, '💾 Token saved to database');
    
    return doc;
  }

  /**
   * Update token metrics
   */
  async updateMetrics(
    tokenAddress: string,
    price: number,
    marketCap: number,
    liquidity: number,
    volume: number
  ): Promise<void> {
    const { tokens } = getCollections();
    
    await tokens.updateOne(
      { tokenAddress },
      {
        $set: {
          currentPrice: price,
          currentMarketCap: marketCap,
          currentLiquidity: liquidity,
          currentVolume: volume,
          lastUpdated: new Date(),
        },
      }
    );
  }

  /**
   * Update last alert timestamp
   */
  async updateLastAlert(tokenAddress: string): Promise<void> {
    const { tokens } = getCollections();
    
    await tokens.updateOne(
      { tokenAddress },
      { $set: { lastAlertAt: new Date() } }
    );
  }

  /**
   * Mark token as rugged
   */
  async markAsRugged(tokenAddress: string): Promise<void> {
    const { tokens } = getCollections();
    
    await tokens.updateOne(
      { tokenAddress },
      { $set: { isRugged: true, isActive: false } }
    );
    
    logger.warn({ tokenAddress }, '🚨 Token marked as rugged');
  }

  /**
   * Deactivate token (stop tracking)
   */
  async deactivate(tokenAddress: string): Promise<void> {
    const { tokens } = getCollections();
    
    await tokens.updateOne(
      { tokenAddress },
      { $set: { isActive: false } }
    );
  }

  /**
   * Get all active tokens for update checking
   */
  async getActiveTokens(): Promise<TrackedTokenDoc[]> {
    const { tokens } = getCollections();
    return await tokens.find({ isActive: true }).toArray();
  }

  /**
   * Get tokens that can receive updates (cooldown check)
   */
  async getTokensReadyForUpdate(cooldownSeconds: number): Promise<TrackedTokenDoc[]> {
    const { tokens } = getCollections();
    const cutoffTime = new Date(Date.now() - cooldownSeconds * 1000);
    
    return await tokens.find({
      isActive: true,
      lastAlertAt: { $lt: cutoffTime },
    }).toArray();
  }

  /**
   * Get recent tokens (last 24 hours)
   */
  async getRecentTokens(hours = 24): Promise<TrackedTokenDoc[]> {
    const { tokens } = getCollections();
    const cutoffTime = new Date(Date.now() - hours * 60 * 60 * 1000);
    
    return await tokens.find({
      detectedAt: { $gte: cutoffTime },
    }).sort({ detectedAt: -1 }).toArray();
  }
}

// ═══════════════════════════════════════════
// Alert Repository
// ═══════════════════════════════════════════

export class AlertRepository {
  /**
   * Save initial alert
   */
  async createInitialAlert(
    tokenAddress: string,
    messageId: number,
    chatId: string,
    price: number,
    marketCap: number,
    liquidity: number
  ): Promise<void> {
    const { alerts } = getCollections();
    
    await alerts.insertOne({
      tokenAddress,
      messageId,
      chatId,
      type: 'INITIAL',
      price,
      marketCap,
      liquidity,
      createdAt: new Date(),
    });
  }

  /**
   * Save update alert (reply)
   */
  async createUpdateAlert(
    tokenAddress: string,
    messageId: number,
    chatId: string,
    price: number,
    marketCap: number,
    liquidity: number,
    priceChangePercent: number,
    replyToMessageId: number
  ): Promise<void> {
    const { alerts } = getCollections();
    
    await alerts.insertOne({
      tokenAddress,
      messageId,
      chatId,
      type: 'UPDATE',
      price,
      marketCap,
      liquidity,
      priceChangePercent,
      replyToMessageId,
      createdAt: new Date(),
    });
  }

  /**
   * Get all alerts for a token
   */
  async getByToken(tokenAddress: string): Promise<AlertMessageDoc[]> {
    const { alerts } = getCollections();
    return await alerts.find({ tokenAddress }).sort({ createdAt: -1 }).toArray();
  }

  /**
   * Get initial alert for a token
   */
  async getInitialAlert(tokenAddress: string): Promise<AlertMessageDoc | null> {
    const { alerts } = getCollections();
    return await alerts.findOne({ tokenAddress, type: 'INITIAL' });
  }

  /**
   * Count updates for a token
   */
  async countUpdates(tokenAddress: string): Promise<number> {
    const { alerts } = getCollections();
    return await alerts.countDocuments({ tokenAddress, type: 'UPDATE' });
  }
}

// Export singleton instances
export const tokenRepository = new TokenRepository();
export const alertRepository = new AlertRepository();
