import { Telegraf } from 'telegraf';
import { config, logger } from '../config/index.js';
import { formatTokenAlert, formatUpdateReply } from './formatter.js';
import { getInlineKeyboard } from './keyboards.js';
import type { TokenMetrics, TrackedTokenDoc } from '../types/index.js';

let bot: Telegraf | null = null;

/**
 * Initialize Telegram bot
 */
export function initializeBot(): Telegraf {
  if (bot) return bot;
  
  bot = new Telegraf(config.telegram.botToken);
  
  // Error handling
  bot.catch((err, ctx) => {
    logger.error({ err, updateType: ctx.updateType }, 'Telegram bot error');
  });
  
  // Health check command (optional)
  bot.command('status', async (ctx) => {
    await ctx.reply('✅ Bot is running and detecting tokens!');
  });
  
  logger.info('🤖 Telegram bot initialized');
  return bot;
}

/**
 * Launch bot (for receiving commands if needed)
 */
export async function launchBot(): Promise<void> {
  const b = initializeBot();
  
  // Use webhook in production, polling in dev
  if (process.env.NODE_ENV === 'production') {
    // For Railway, we don't need to receive commands
    // The bot only posts to channel, doesn't need updates
    logger.info('📡 Bot running in production mode (channel posting only)');
  } else {
    // Launch polling for dev/testing
    await b.launch();
    logger.info('🚀 Bot launched with polling');
  }
}

/**
 * Stop bot
 */
export function stopBot(): void {
  if (bot) {
    bot.stop('SIGTERM');
    bot = null;
  }
}

/**
 * Get bot instance
 */
export function getBot(): Telegraf {
  if (!bot) {
    return initializeBot();
  }
  return bot;
}

// ═══════════════════════════════════════════
// Channel Posting Functions
// ═══════════════════════════════════════════

/**
 * Post initial token alert to channel
 * Returns message ID for tracking
 */
export async function postTokenAlert(metrics: TokenMetrics): Promise<number> {
  const b = getBot();
  const channelId = config.telegram.channelId;
  
  try {
    const message = formatTokenAlert(metrics);
    const keyboard = getInlineKeyboard(metrics.token.address);
    
    const sent = await b.telegram.sendMessage(channelId, message, {
      parse_mode: 'Markdown',
      reply_markup: keyboard,
      link_preview_options: { is_disabled: true },
    });
    
    logger.info(
      { tokenAddress: metrics.token.address, messageId: sent.message_id },
      '📤 Posted token alert to channel'
    );
    
    return sent.message_id;
  } catch (error) {
    logger.error({ error, tokenAddress: metrics.token.address }, 'Failed to post token alert');
    throw error;
  }
}

/**
 * Reply to original message with update
 */
export async function replyWithUpdate(
  originalMessageId: number,
  token: TrackedTokenDoc,
  priceChangePercent: number,
  mcChangePercent: number,
  volumeMultiplier: number
): Promise<number> {
  const b = getBot();
  const channelId = config.telegram.channelId;
  
  try {
    const message = formatUpdateReply(
      token.name,
      token.symbol,
      priceChangePercent,
      mcChangePercent,
      volumeMultiplier
    );
    
    const sent = await b.telegram.sendMessage(channelId, message, {
      parse_mode: 'Markdown',
      reply_parameters: { message_id: originalMessageId },
      link_preview_options: { is_disabled: true },
    });
    
    logger.info(
      { tokenAddress: token.tokenAddress, messageId: sent.message_id },
      '🔄 Posted update reply'
    );
    
    return sent.message_id;
  } catch (error) {
    logger.error({ error, tokenAddress: token.tokenAddress }, 'Failed to post update reply');
    throw error;
  }
}

/**
 * Edit existing message (for corrections or updates)
 */
export async function editMessage(
  messageId: number,
  newText: string
): Promise<void> {
  const b = getBot();
  const channelId = config.telegram.channelId;
  
  try {
    await b.telegram.editMessageText(channelId, messageId, undefined, newText, {
      parse_mode: 'Markdown',
      link_preview_options: { is_disabled: true },
    });
    
    logger.debug({ messageId }, 'Message edited');
  } catch (error) {
    logger.error({ error, messageId }, 'Failed to edit message');
  }
}

/**
 * Send rug warning as reply
 */
export async function sendRugWarning(
  originalMessageId: number,
  tokenName: string,
  reason: string
): Promise<void> {
  const b = getBot();
  const channelId = config.telegram.channelId;
  
  try {
    const message = `⚠️ *RUG WARNING* — ${tokenName}\n\n${reason}\n\n🛑 Exercise extreme caution!`;
    
    await b.telegram.sendMessage(channelId, message, {
      parse_mode: 'Markdown',
      reply_parameters: { message_id: originalMessageId },
    });
    
    logger.warn({ tokenName, reason }, '🚨 Rug warning sent');
  } catch (error) {
    logger.error({ error }, 'Failed to send rug warning');
  }
}
