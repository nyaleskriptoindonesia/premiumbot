import { config, logger } from './config/index.js';
import { connectToDatabase, disconnectFromDatabase } from './db/index.js';
import { initializeBot, stopBot } from './bot/index.js';
import { scheduler } from './scheduler/index.js';

/**
 * Main entry point
 * Fully automated Telegram bot for Solana token alerts
 */
async function main(): Promise<void> {
  logger.info('═══════════════════════════════════════════');
  logger.info('🚀 SOLANA TOKEN ALERT BOT');
  logger.info('═══════════════════════════════════════════');
  logger.info('Initializing...');

  try {
    // Connect to MongoDB
    await connectToDatabase();

    // Initialize Telegram bot
    initializeBot();

    // Start scheduler (detection + tracking)
    await scheduler.start();

    // Log success
    logger.info('═══════════════════════════════════════════');
    logger.info('✅ BOT IS NOW RUNNING');
    logger.info(`📢 Posting to channel: ${config.telegram.channelId}`);
    logger.info(`🔍 Min liquidity: ${config.detection.minLiquiditySol} SOL`);
    logger.info(`⏰ Detection interval: ${config.detection.intervalMs / 1000}s`);
    logger.info(`🔄 Update interval: ${config.updates.intervalMs / 1000}s`);
    logger.info('═══════════════════════════════════════════');

  } catch (error) {
    logger.fatal({ error }, '❌ Failed to start bot');
    process.exit(1);
  }
}

/**
 * Graceful shutdown
 */
async function shutdown(signal: string): Promise<void> {
  logger.info(`\n${signal} received. Shutting down gracefully...`);

  try {
    // Stop scheduler
    await scheduler.stop();

    // Stop bot
    stopBot();

    // Disconnect from database
    await disconnectFromDatabase();

    logger.info('👋 Goodbye!');
    process.exit(0);
  } catch (error) {
    logger.error({ error }, 'Error during shutdown');
    process.exit(1);
  }
}

// Handle shutdown signals
process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));

// Handle uncaught exceptions
process.on('uncaughtException', (error) => {
  logger.fatal({ error }, 'Uncaught exception');
  shutdown('uncaughtException');
});

process.on('unhandledRejection', (reason, promise) => {
  logger.error({ reason, promise }, 'Unhandled rejection');
});

// Start the bot
main();
