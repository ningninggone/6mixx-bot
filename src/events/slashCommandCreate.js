import { REST } from '@discordjs/rest';
import { Routes } from 'discord-api-types/v9';
import { readdirSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

/**
 * Load và register slash commands
 */
async function loadSlashCommands(client) {
  const slashCommands = [];
  const commandFiles = [];

  // Scan tất cả files trong commands/interactions
  const interactionsPath = join(__dirname, '../commands/interactions');
  const commandFilesList = readdirSync(interactionsPath).filter((file) =>
    file.endsWith('.js')
  );

  for (const file of commandFilesList) {
    const filePath = join(interactionsPath, file);
    commandFiles.push(filePath);
  }

  // Load từng command
  for (const file of commandFiles) {
    try {
      const command = await import(file);
      if (command.default?.data) {
        client.slashCommands.set(command.default.data.name, command.default);
        slashCommands.push(command.default.data.toJSON());
        console.log(`✅ Loaded slash command: ${command.default.data.name}`);
      }
    } catch (error) {
      console.error(`❌ Error loading slash command ${file}:`, error);
    }
  }

  // Register commands với Discord API
  const rest = new REST({ version: '9' }).setToken(process.env.DISCORD_TOKEN);

  try {
    console.log('🔄 Started refreshing application (/) commands.');

    // Register globally (có thể mất 1 giờ để update)
    await rest.put(Routes.applicationCommands(process.env.CLIENT_ID), {
      body: slashCommands,
    });

    console.log('✅ Successfully reloaded application (/) commands.');
  } catch (error) {
    console.error('❌ Error registering slash commands:', error);
  }
}

/**
 * Event: ready
 * Register slash commands khi bot ready
 */
export default {
  name: 'ready',

  async execute(client) {
    try {
      // Load và register slash commands
      await loadSlashCommands(client);
    } catch (error) {
      console.error('❌ Error in slash command registration:', error);
    }
  },
};
