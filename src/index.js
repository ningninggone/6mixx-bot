import { Client, GatewayIntentBits, Collection } from 'discord.js';
import dotenv from 'dotenv';
import { connectDatabase } from './database/connection.js';
import { loadCommands } from './commands/index.js';
import { loadEvents } from './events/index.js';

// Load environment variables
dotenv.config();

// Kiểm tra biến môi trường
if (!process.env.DISCORD_TOKEN) {
  console.error('❌ Thiếu DISCORD_TOKEN trong file .env');
  process.exit(1);
}

if (!process.env.CLIENT_ID) {
  console.error('❌ Thiếu CLIENT_ID trong file .env');
  process.exit(1);
}

if (!process.env.MONGO_URI) {
  console.error('❌ Thiếu MONGO_URI trong file .env');
  process.exit(1);
}

// Tạo Discord client
const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.MessageContent,
    GatewayIntentBits.GuildMembers,
  ],
});

// Khởi tạo Collections
client.commands = new Collection();
client.slashCommands = new Collection();
client.games = {
  wordchain: new Map(), // Lưu các game đang chạy
};

// Main function
async function main() {
  try {
    console.log('🚀 Đang khởi động bot...');

    // 1. Kết nối MongoDB
    await connectDatabase();

    // 2. Load commands
    await loadCommands(client);

    // 3. Load events
    await loadEvents(client);

    // 4. Login Discord bot
    await client.login(process.env.DISCORD_TOKEN);
  } catch (error) {
    console.error('❌ Lỗi khi khởi động bot:', error);
    process.exit(1);
  }
}

// Bắt đầu bot
main();

// Error handling
process.on('unhandledRejection', (error) => {
  console.error('❌ Unhandled promise rejection:', error);
});

process.on('uncaughtException', (error) => {
  console.error('❌ Uncaught exception:', error);
  process.exit(1);
});
