import { readdirSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath, pathToFileURL } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

/**
 * Load slash commands vào client collection
 */
async function loadSlashCommands(client) {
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
      // Convert absolute path to file:// URL for Windows compatibility
      const fileUrl = pathToFileURL(file).href;
      const command = await import(fileUrl);
      if (command.default?.data) {
        client.slashCommands.set(command.default.data.name, command.default);
        console.log(`✅ Loaded slash command: ${command.default.data.name}`);
      }
    } catch (error) {
      console.error(`❌ Error loading slash command ${file}:`, error);
    }
  }
}

/**
 * Register slash commands với Discord (Discord.js v14+)
 */
async function registerSlashCommands(client) {
  try {
    console.log('🔄 Started registering application (/) commands.');

    // Lấy tất cả slash commands từ collection
    const commands = client.slashCommands.map((cmd) => cmd.data);

    // Register commands globally
    await client.application.commands.set(commands);

    console.log('✅ Successfully registered application (/) commands.');
    console.log(`📝 Registered ${commands.length} slash command(s)`);
  } catch (error) {
    console.error('❌ Error registering slash commands:', error);
  }
}

/**
 * Event: clientReady
 * Register slash commands khi bot ready
 */
export default {
  name: 'clientReady',

  async execute(client) {
    try {
      // Load slash commands vào collection
      await loadSlashCommands(client);

      // Register commands với Discord
      await registerSlashCommands(client);
    } catch (error) {
      console.error('❌ Error in slash command registration:', error);
    }
  },
};
