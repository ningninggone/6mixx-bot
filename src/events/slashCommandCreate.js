import { REST, Routes } from 'discord.js';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';
import { logger } from '../utils/logger.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

/**
 * Register slash commands với Discord API
 * @param {Client} client - Discord client instance
 */
export async function registerSlashCommands(client) {
  try {
    // Skip slash command registration in dev environment
    const isDev = process.env.NODE_ENV === 'dev';

    if (isDev) {
      logger.info('Skipping slash command registration in dev environment', {
        module: 'SlashCommandCreate',
        function: 'registerSlashCommands'
      });
      return;
    }

    logger.info('Đang đăng ký slash commands...', {
      module: 'SlashCommandCreate',
      function: 'registerSlashCommands'
    });

    const commands = [];

    // Load whsend slash command from webhook module
    try {
      const whsendPath = join(__dirname, '../commands/webhook/commands/whsend.js');
      const commandModule = await import(`file:///${whsendPath}`);

      if (commandModule.data) {
        commands.push(commandModule.data.toJSON());
        logger.info(`Đã load slash command: ${commandModule.data.name}`, {
          module: 'SlashCommandCreate',
          function: 'registerSlashCommands',
          commandName: commandModule.data.name
        });
      }
    } catch (error) {
      logger.error('Lỗi khi load slash command whsend', error, {
        module: 'SlashCommandCreate',
        function: 'registerSlashCommands'
      });
    }

    if (commands.length === 0) {
      logger.warn('Không có slash command nào để đăng ký', {
        module: 'SlashCommandCreate',
        function: 'registerSlashCommands'
      });
      return;
    }

    // Register commands với Discord API
    const rest = new REST({ version: '10' }).setToken(process.env.DISCORD_TOKEN);

    logger.info(`Đang gửi ${commands.length} slash command(s) đến Discord...`, {
      module: 'SlashCommandCreate',
      function: 'registerSlashCommands',
      commandCount: commands.length
    });

    // Register globally (có thể mất đến 1 giờ để update)
    // Để test nhanh, có thể register cho 1 guild cụ thể:
    // Routes.applicationGuildCommands(client.user.id, 'GUILD_ID')

    const data = await rest.put(Routes.applicationCommands(client.user.id), {
      body: commands
    });

    logger.info(`Đã đăng ký ${data.length} slash command(s) thành công!`, {
      module: 'SlashCommandCreate',
      function: 'registerSlashCommands',
      commandCount: data.length
    });
  } catch (error) {
    logger.error('Lỗi khi đăng ký slash commands', error, {
      module: 'SlashCommandCreate',
      function: 'registerSlashCommands'
    });
  }
}

/**
 * Event: Khi bot ready, register slash commands
 */
export default {
  name: 'clientReady',

  async execute(client) {
    // Đợi 5 giây sau khi bot ready để đảm bảo Discord API sẵn sàng
    setTimeout(() => {
      registerSlashCommands(client);
    }, 5000);
  }
};
