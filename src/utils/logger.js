/**
 * Centralized Logging Service
 * Provides consistent logging format and automatic error reporting to Discord
 */

import { EmbedBuilder } from 'discord.js';
import { EMBED_COLORS } from '../shared/utils/embed.js';

const ERROR_CHANNEL_ID = '1440422037352087695';

class Logger {
  constructor() {
    this.client = null;
  }

  /**
   * Initialize logger with Discord client
   * @param {Client} client - Discord client instance
   */
  init(client) {
    this.client = client;
  }

  /**
   * Format timestamp
   * @returns {string} Formatted timestamp
   */
  getTimestamp() {
    const now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, '0');
    const day = String(now.getDate()).padStart(2, '0');
    const hours = String(now.getHours()).padStart(2, '0');
    const minutes = String(now.getMinutes()).padStart(2, '0');
    const seconds = String(now.getSeconds()).padStart(2, '0');
    return `${year}-${month}-${day} ${hours}:${minutes}:${seconds}`;
  }

  /**
   * Format log message
   * @param {string} level - Log level (INFO, WARN, ERROR)
   * @param {string} message - Log message
   * @param {Object} context - Context object with module, function, etc.
   * @returns {string} Formatted log message
   */
  formatMessage(level, message, context = {}) {
    const timestamp = this.getTimestamp();
    const module = context.module || 'Unknown';
    const func = context.function || 'Unknown';

    // Add icons based on log level
    let icon = '';
    switch (level) {
      case 'INFO':
        icon = 'ℹ️';
        break;
      case 'WARN':
        icon = '⚠️';
        break;
      case 'ERROR':
        icon = '❌';
        break;
      default:
        icon = '📝';
    }

    return `${icon} [${timestamp}] [${level}] [${module}] [${func}] ${message}`;
  }

  /**
   * Log info message
   * @param {string} message - Log message
   * @param {Object} context - Context object { module, function, user, guild }
   */
  info(message, context = {}) {
    const formatted = this.formatMessage('INFO', message, context);
    console.log(formatted);
  }

  /**
   * Log warning message
   * @param {string} message - Log message
   * @param {Object} context - Context object { module, function, user, guild }
   */
  warn(message, context = {}) {
    const formatted = this.formatMessage('WARN', message, context);
    console.warn(formatted);
  }

  /**
   * Log error message and send to Discord channel
   * @param {string} message - Error message
   * @param {Error|any} error - Error object (optional)
   * @param {Object} context - Context object { module, function, user, guild, command }
   */
  async error(message, error = null, context = {}) {
    const formatted = this.formatMessage('ERROR', message, context);
    console.error(formatted);
    if (error) {
      console.error('Error details:', error);
    }

    // Send to Discord channel if client is available
    if (this.client) {
      try {
        await this.sendErrorToDiscord(message, error, context);
      } catch (discordError) {
        // Fallback: log Discord send error but don't throw
        console.error('[Logger] Failed to send error to Discord:', discordError);
      }
    }
  }

  /**
   * Send error embed to Discord channel
   * @param {string} message - Error message
   * @param {Error|any} error - Error object
   * @param {Object} context - Context object
   */
  async sendErrorToDiscord(message, error, context) {
    if (!this.client) return;

    const channel = this.client.channels.cache.get(ERROR_CHANNEL_ID);
    if (!channel) {
      console.error(`[Logger] Error channel ${ERROR_CHANNEL_ID} not found`);
      return;
    }

    const fields = [];

    // Module field
    if (context.module) {
      fields.push({
        name: 'Module',
        value: context.module,
        inline: true
      });
    }

    // Function field
    if (context.function) {
      fields.push({
        name: 'Function',
        value: context.function,
        inline: true
      });
    }

    // Error message field
    fields.push({
      name: 'Error',
      value: message.length > 1024 ? message.substring(0, 1021) + '...' : message,
      inline: false
    });

    // Stack trace field
    if (error) {
      let stackTrace = '';
      if (error instanceof Error) {
        stackTrace = error.stack || error.message || String(error);
      } else {
        stackTrace = String(error);
      }

      // Truncate stack trace if too long
      if (stackTrace.length > 1000) {
        stackTrace = stackTrace.substring(0, 997) + '...';
      }

      fields.push({
        name: 'Stack Trace',
        value: stackTrace || 'No stack trace available',
        inline: false
      });
    }

    // Context field (user, guild, command)
    const contextParts = [];
    if (context.user) {
      contextParts.push(`User: ${context.user}`);
    }
    if (context.guild) {
      contextParts.push(`Guild: ${context.guild}`);
    }
    if (context.command) {
      contextParts.push(`Command: ${context.command}`);
    }
    if (context.channel) {
      contextParts.push(`Channel: ${context.channel}`);
    }

    if (contextParts.length > 0) {
      fields.push({
        name: 'Context',
        value: contextParts.join('\n'),
        inline: false
      });
    }

    const embed = new EmbedBuilder()
      .setTitle('❌ Error Report')
      .setColor(EMBED_COLORS.ERROR)
      .addFields(fields)
      .setTimestamp();

    await channel.send({ embeds: [embed] });
  }
}

// Export singleton instance
export const logger = new Logger();
