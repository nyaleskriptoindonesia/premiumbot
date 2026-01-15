import { logger } from '../config/index.js';
import { tokenDetector } from '../core/detector.js';
import { tokenTracker } from '../core/tracker.js';

/**
 * Scheduler
 * Manages the background jobs for token detection and tracking
 */
export class Scheduler {
  private isRunning = false;

  /**
   * Start all background jobs
   */
  async start(): Promise<void> {
    if (this.isRunning) {
      logger.warn('Scheduler is already running');
      return;
    }

    this.isRunning = true;
    logger.info('⏰ Starting scheduler...');

    // Start token detection
    await tokenDetector.start();

    // Start token tracking for updates
    tokenTracker.start();

    logger.info('✅ Scheduler started - Bot is now fully autonomous!');
    logger.info('═══════════════════════════════════════════');
    logger.info('🤖 Bot is running 24/7');
    logger.info('📡 Detecting tokens from Pump.fun & Raydium');
    logger.info('📤 Auto-posting alerts to Telegram channel');
    logger.info('🔄 Auto-replying with updates');
    logger.info('═══════════════════════════════════════════');
  }

  /**
   * Stop all background jobs
   */
  async stop(): Promise<void> {
    this.isRunning = false;

    await tokenDetector.stop();
    tokenTracker.stop();

    logger.info('🛑 Scheduler stopped');
  }

  /**
   * Check if running
   */
  isActive(): boolean {
    return this.isRunning;
  }

  /**
   * Get status
   */
  getStatus(): {
    running: boolean;
    detecting: boolean;
    tracking: boolean;
  } {
    return {
      running: this.isRunning,
      detecting: tokenDetector.isActive(),
      tracking: tokenTracker.isActive(),
    };
  }
}

// Export singleton
export const scheduler = new Scheduler();
