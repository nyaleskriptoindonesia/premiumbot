import { InlineKeyboardMarkup, InlineKeyboardButton } from 'telegraf/types';
import { TRADING_LINKS } from '../config/constants.js';

/**
 * Get inline keyboard for token alert
 */
export function getInlineKeyboard(tokenAddress: string): InlineKeyboardMarkup {
  return {
    inline_keyboard: [
      // Row 1: Fast Buy options
      [
        {
          text: '⚡ FAST BUY',
          url: TRADING_LINKS.trojan(tokenAddress),
        },
        {
          text: '📊 DexScreener',
          url: TRADING_LINKS.dexscreener(tokenAddress),
        },
      ],
      // Row 2: Premium & AI
      [
        {
          text: '🚀 PREMIUM CHANNEL',
          url: 'https://t.me/YourPremiumChannel', // Replace with actual
        },
        {
          text: '🤖 AI INSIGHTS',
          callback_data: `ai_${tokenAddress.slice(0, 40)}`,
        },
      ],
      // Row 3: More trading links
      [
        {
          text: '👻 Phantom',
          url: TRADING_LINKS.phantom(tokenAddress),
        },
        {
          text: '🌐 GMGN',
          url: TRADING_LINKS.gmgn(tokenAddress),
        },
        {
          text: '🔷 Photon',
          url: TRADING_LINKS.photon(tokenAddress),
        },
      ],
      // Row 4: Pump your token
      [
        {
          text: '📈 PUMP YOUR TOKEN',
          url: 'https://t.me/YourPumpBot', // Replace with actual
        },
      ],
    ],
  };
}

/**
 * Get keyboard for leaderboard
 */
export function getLeaderboardKeyboard(): InlineKeyboardMarkup {
  return {
    inline_keyboard: [
      [
        {
          text: '⚡ FAST BUY',
          callback_data: 'fast_buy',
        },
        {
          text: '📊 FULL LEADERBOARD',
          callback_data: 'full_leaderboard',
        },
      ],
      [
        {
          text: '🚀 PREMIUM ACCESS',
          url: 'https://t.me/YourPremiumChannel',
        },
        {
          text: '🤖 AI INSIGHTS',
          callback_data: 'ai_leaderboard',
        },
      ],
    ],
  };
}

/**
 * Get keyboard for update message
 */
export function getUpdateKeyboard(tokenAddress: string): InlineKeyboardMarkup {
  return {
    inline_keyboard: [
      [
        {
          text: '⚡ BUY NOW',
          url: TRADING_LINKS.trojan(tokenAddress),
        },
        {
          text: '📊 Chart',
          url: TRADING_LINKS.dexscreener(tokenAddress),
        },
      ],
    ],
  };
}

/**
 * Get keyboard for rug warning
 */
export function getRugWarningKeyboard(): InlineKeyboardMarkup {
  return {
    inline_keyboard: [
      [
        {
          text: '⚠️ Learn More About Rug Pulls',
          url: 'https://www.coingecko.com/learn/what-is-a-rug-pull',
        },
      ],
    ],
  };
}

/**
 * Create simple URL button
 */
export function createUrlButton(text: string, url: string): InlineKeyboardButton {
  return { text, url };
}

/**
 * Create callback button
 */
export function createCallbackButton(text: string, callbackData: string): InlineKeyboardButton {
  return { text, callback_data: callbackData };
}
