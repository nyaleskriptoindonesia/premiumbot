import { Connection, PublicKey } from '@solana/web3.js';
import WebSocket from 'ws';
import { config, logger } from '../config/index.js';
import { DEX_PROGRAMS } from '../config/constants.js';
import { fetchTokenData } from './dexscreener.js';
import type { PoolInfo, TokenMetrics } from '../types/index.js';

type PoolCallback = (pool: PoolInfo) => void;

/**
 * Solana Adapter for real-time token detection
 * Uses Helius WebSocket or falls back to DexScreener polling
 */
export class SolanaAdapter {
  private connection: Connection;
  private ws: WebSocket | null = null;
  private isSubscribed = false;
  private callback: PoolCallback | null = null;
  private seenTokens = new Set<string>();
  private pollInterval: NodeJS.Timeout | null = null;

  constructor() {
    this.connection = new Connection(config.solana.rpcUrl, 'confirmed');
  }

  /**
   * Subscribe to new pool creation events
   */
  async subscribeToNewPools(callback: PoolCallback): Promise<void> {
    this.callback = callback;
    this.isSubscribed = true;

    if (config.solana.heliusApiKey) {
      logger.info('🔌 Using Helius WebSocket for real-time detection');
      await this.subscribeHelius();
    } else {
      logger.info('📡 Using DexScreener polling for detection');
      this.startPolling();
    }
  }

  /**
   * Subscribe via Helius WebSocket
   */
  private async subscribeHelius(): Promise<void> {
    const wsUrl = `wss://mainnet.helius-rpc.com/?api-key=${config.solana.heliusApiKey}`;
    
    this.ws = new WebSocket(wsUrl);

    this.ws.on('open', () => {
      logger.info('✅ Connected to Helius WebSocket');
      
      // Subscribe to DEX program logs
      const subscribeMsg = {
        jsonrpc: '2.0',
        id: 1,
        method: 'logsSubscribe',
        params: [
          {
            mentions: [
              DEX_PROGRAMS.RAYDIUM_V4,
              DEX_PROGRAMS.RAYDIUM_LEGACY,
              DEX_PROGRAMS.PUMP_FUN,
              DEX_PROGRAMS.METEORA,
            ],
          },
          { commitment: 'confirmed' },
        ],
      };
      
      this.ws?.send(JSON.stringify(subscribeMsg));
    });

    this.ws.on('message', async (data: Buffer) => {
      try {
        const message = JSON.parse(data.toString());
        if (message.method === 'logsNotification') {
          await this.handleLogNotification(message.params);
        }
      } catch (error) {
        // Ignore parsing errors for non-relevant messages
      }
    });

    this.ws.on('error', (error) => {
      logger.error({ error }, 'WebSocket error');
    });

    this.ws.on('close', () => {
      logger.warn('WebSocket closed');
      if (this.isSubscribed) {
        logger.info('Reconnecting in 5 seconds...');
        setTimeout(() => this.subscribeHelius(), 5000);
      }
    });
  }

  /**
   * Handle WebSocket log notification
   */
  private async handleLogNotification(params: any): Promise<void> {
    try {
      const logs = params.result?.value?.logs || [];
      const signature = params.result?.value?.signature;

      // Check for pool creation indicators
      const isPoolCreation = logs.some((log: string) => 
        log.includes('Initialize') || 
        log.includes('Create') ||
        log.includes('init_pool')
      );

      if (!isPoolCreation) return;

      // Get transaction details
      const tx = await this.connection.getParsedTransaction(signature, {
        maxSupportedTransactionVersion: 0,
      });

      if (!tx) return;

      // Extract token mint from transaction
      const postTokenBalances = tx.meta?.postTokenBalances || [];
      
      for (const balance of postTokenBalances) {
        const mint = balance.mint;
        
        // Skip if already seen
        if (this.seenTokens.has(mint)) continue;
        
        // Skip SOL and common tokens
        if (this.isCommonToken(mint)) continue;

        // Fetch token data from DexScreener
        const metrics = await fetchTokenData(mint);
        if (!metrics) continue;

        // Add to seen set
        this.seenTokens.add(mint);

        // Create pool info
        const pool: PoolInfo = {
          address: mint,
          token: metrics.token,
          createdAt: new Date(tx.blockTime! * 1000),
          dex: this.detectDex(logs),
          initialLiquidity: metrics.liquidity,
          initialLiquiditySol: metrics.liquiditySol,
        };

        // Trigger callback
        if (this.callback) {
          this.callback(pool);
        }
      }
    } catch (error) {
      // Ignore errors for non-pool transactions
    }
  }

  /**
   * Detect which DEX from transaction logs
   */
  private detectDex(logs: string[]): string {
    for (const log of logs) {
      if (log.includes('Raydium') || log.includes('CAMMCzo5')) return 'Raydium';
      if (log.includes('675kPX9')) return 'Raydium';
      if (log.includes('pump') || log.includes('6EF8rr')) return 'Pump.fun';
      if (log.includes('Meteora') || log.includes('LBUZ')) return 'Meteora';
    }
    return 'Unknown';
  }

  /**
   * Check if token is a common/known token
   */
  private isCommonToken(mint: string): boolean {
    const commonTokens = new Set([
      'So11111111111111111111111111111111111111112', // Wrapped SOL
      'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v', // USDC
      'Es9vMFrzaCERmJfrF4H2FYD4KCoNkY11McCe8BenwNYB', // USDT
    ]);
    return commonTokens.has(mint);
  }

  /**
   * Fallback polling using DexScreener
   */
  private startPolling(): void {
    const poll = async () => {
      if (!this.isSubscribed) return;

      try {
        // Import here to avoid circular dependency
        const { fetchNewPairs } = await import('./dexscreener.js');
        const newTokens = await fetchNewPairs();

        for (const metrics of newTokens) {
          const address = metrics.token.address;
          
          // Skip if already seen
          if (this.seenTokens.has(address)) continue;
          
          this.seenTokens.add(address);

          const pool: PoolInfo = {
            address,
            token: metrics.token,
            createdAt: metrics.detectedAt,
            dex: 'Unknown',
            initialLiquidity: metrics.liquidity,
            initialLiquiditySol: metrics.liquiditySol,
          };

          if (this.callback) {
            this.callback(pool);
          }
        }
      } catch (error) {
        logger.error({ error }, 'Polling error');
      }
    };

    // Initial poll
    poll();

    // Set interval
    this.pollInterval = setInterval(poll, config.detection.intervalMs);
  }

  /**
   * Unsubscribe from events
   */
  async unsubscribe(): Promise<void> {
    this.isSubscribed = false;
    
    if (this.ws) {
      this.ws.close();
      this.ws = null;
    }

    if (this.pollInterval) {
      clearInterval(this.pollInterval);
      this.pollInterval = null;
    }

    logger.info('🔌 Unsubscribed from token detection');
  }

  /**
   * Get token metrics
   */
  async getTokenMetrics(tokenAddress: string): Promise<TokenMetrics | null> {
    return await fetchTokenData(tokenAddress);
  }

  /**
   * Clear seen tokens (for testing)
   */
  clearSeenTokens(): void {
    this.seenTokens.clear();
  }
}

// Export singleton
export const solanaAdapter = new SolanaAdapter();
