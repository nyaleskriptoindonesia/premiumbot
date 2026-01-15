import { EMOJI } from '../config/constants.js';
import type { TokenMetrics } from '../types/index.js';

/**
 * Format token alert message for Telegram channel
 * Matches the exact format specified in requirements
 */
export function formatTokenAlert(metrics: TokenMetrics): string {
  const lines: string[] = [];
  
  // Header
  lines.push(`🔥 *${escapeMarkdown(metrics.token.name)}* — \`$${escapeMarkdown(metrics.token.symbol)}\``);
  lines.push('');
  
  // Pool Age
  lines.push(`⚡ Pool Age: ${metrics.poolAge}`);
  
  // Market Data
  lines.push(`💰 Market Cap: ${formatUSD(metrics.marketCap)}`);
  lines.push(`💧 Liquidity: ${formatUSD(metrics.liquidity)} (${metrics.liquiditySol.toFixed(1)} SOL)`);
  lines.push(`📉 Fake Liquidity: ${metrics.fakeLiquidityPercent.toFixed(0)}%`);
  
  lines.push('');
  
  // DEX Info
  const dexPaid = metrics.dexPaid ? '✅' : '❌';
  const hasAds = metrics.hasAds ? '✅' : '❌';
  lines.push(`🐦 Dex: ${dexPaid}`);
  lines.push(`📢 Ads: ${hasAds}`);
  
  // Holder Info
  lines.push(`👥 Holders: ${metrics.holders}`);
  lines.push(`🏆 Top 10: ${metrics.top10Percent.toFixed(1)}%`);
  
  lines.push('');
  
  // Bundle/Sniper Analysis
  lines.push(`📦 Bundles: ${metrics.bundles} | ${metrics.bundlePercent.toFixed(0)}%`);
  lines.push(`🎯 Snipers: ${metrics.snipers} | ${metrics.sniperPercent.toFixed(0)}%`);
  
  lines.push('');
  
  // Developer Info
  const devSoldEmoji = metrics.devSoldPercent > 30 ? '🔴' : '✅';
  lines.push(`👨‍💻 Dev Wallet: ${metrics.devSol} SOL`);
  lines.push(`🔴 Sold: ${metrics.devSoldPercent.toFixed(0)}% ${devSoldEmoji}`);
  
  lines.push('');
  
  // Contract Address
  lines.push(`📜 Contract Address:`);
  lines.push(`\`${metrics.token.address}\``);
  
  lines.push('');
  
  // Volume Stats
  lines.push(`⏱ 5m Volume: ${formatUSD(metrics.volume5m)}`);
  lines.push(`📊 24h Volume: ${formatUSD(metrics.volume24h)}`);
  
  lines.push('');
  
  // Footer
  const timestamp = new Date().toLocaleString('en-US', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  });
  lines.push(`🟢 Solana | ${timestamp}`);
  
  return lines.join('\n');
}

/**
 * Format update reply message (short format)
 */
export function formatUpdateReply(
  tokenName: string,
  tokenSymbol: string,
  priceChangePercent: number,
  mcChangePercent: number,
  volumeMultiplier: number
): string {
  const lines: string[] = [];
  
  // Header with emoji based on magnitude
  let headerEmoji = '📈';
  if (priceChangePercent >= 100) headerEmoji = '🚀';
  else if (priceChangePercent >= 50) headerEmoji = '🔥';
  else if (priceChangePercent >= 20) headerEmoji = '💥';
  
  lines.push(`${headerEmoji} *UPDATE* — ${escapeMarkdown(tokenName)}`);
  lines.push(`📈 Price: +${priceChangePercent.toFixed(1)}%`);
  lines.push(`💰 MC: +${mcChangePercent.toFixed(1)}%`);
  
  if (volumeMultiplier >= 1.5) {
    lines.push(`🔥 Volume: ${volumeMultiplier.toFixed(1)}×`);
  }
  
  return lines.join('\n');
}

/**
 * Format leader change alert (for leaderboard)
 */
export function formatLeaderChange(
  newLeader: { name: string; symbol: string; score: number },
  oldLeader: { name: string; symbol: string }
): string {
  return [
    `🚨 *LEADER CHANGE*`,
    `🥇 ${escapeMarkdown(newLeader.name)} overtakes ${escapeMarkdown(oldLeader.name)}`,
    `🔥 Score: ${newLeader.score}`,
  ].join('\n');
}

/**
 * Format USD amount with appropriate suffix
 */
export function formatUSD(amount: number): string {
  if (amount >= 1_000_000) {
    return `$${(amount / 1_000_000).toFixed(2)}M`;
  } else if (amount >= 1_000) {
    return `$${(amount / 1_000).toFixed(1)}K`;
  } else if (amount >= 1) {
    return `$${amount.toFixed(2)}`;
  } else {
    return `$${amount.toFixed(6)}`;
  }
}

/**
 * Format number with commas
 */
export function formatNumber(num: number): string {
  return num.toLocaleString('en-US');
}

/**
 * Format percentage with sign
 */
export function formatPercent(value: number, showPlus = true): string {
  const sign = value >= 0 && showPlus ? '+' : '';
  return `${sign}${value.toFixed(1)}%`;
}

/**
 * Format time ago
 */
export function formatTimeAgo(date: Date): string {
  const seconds = Math.floor((Date.now() - date.getTime()) / 1000);
  
  if (seconds < 60) return `${seconds}s ago`;
  if (seconds < 3600) return `${Math.floor(seconds / 60)}m ago`;
  if (seconds < 86400) return `${Math.floor(seconds / 3600)}h ago`;
  return `${Math.floor(seconds / 86400)}d ago`;
}

/**
 * Escape Markdown special characters
 */
export function escapeMarkdown(text: string): string {
  return text.replace(/([_*\[\]()~`>#+=|{}.!-])/g, '\\$1');
}

/**
 * Truncate text with ellipsis
 */
export function truncate(text: string, maxLength: number): string {
  if (text.length <= maxLength) return text;
  return text.slice(0, maxLength - 3) + '...';
}
