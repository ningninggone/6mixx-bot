import { REST, Routes } from 'discord.js';
import { readdirSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

/**
 * Register slash commands với Discord API
 * @param {Client} client - Discord client instance
 */
export async function registerSlashCommands(client) {
  try {
    console.log('🔄 Đang đăng ký slash commands...');

    const commands = [];

    // Load slash commands từ src/commands/interactions/
    const interactionFiles = readdirSync(
      join(__dirname, '../commands/interactions')
    ).filter((file) => file.endsWith('.js'));

    for (const file of interactionFiles) {
      try {
        const commandModule = await import(
          `file:///${join(__dirname, '../commands/interactions', file)}`
        );

        if (commandModule.data) {
          commands.push(commandModule.data.toJSON());
          console.log(`  ✅ Đã load slash command: ${commandModule.data.name}`);
        }
      } catch (error) {
        console.error(
          `  ❌ Lỗi khi load slash command ${file}:`,
          error.message
        );
      }
    }

    if (commands.length === 0) {
      console.log('⚠️ Không có slash command nào để đăng ký');
      return;
    }

    // Register commands với Discord API
    const rest = new REST({ version: '10' }).setToken(
      process.env.DISCORD_TOKEN
    );

    console.log(
      `📤 Đang gửi ${commands.length} slash command(s) đến Discord...`
    );

    // Register globally (có thể mất đến 1 giờ để update)
    // Để test nhanh, có thể register cho 1 guild cụ thể:
    // Routes.applicationGuildCommands(client.user.id, 'GUILD_ID')

    const data = await rest.put(Routes.applicationCommands(client.user.id), {
      body: commands,
    });

    console.log(`✅ Đã đăng ký ${data.length} slash command(s) thành công!`);
  } catch (error) {
    console.error('❌ Lỗi khi đăng ký slash commands:', error);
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
  },
};
