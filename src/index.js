import { Client, GatewayIntentBits, Collection } from 'discord.js';
import dotenv from 'dotenv';
import express from 'express';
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
    GatewayIntentBits.GuildVoiceStates
  ]
});

// Khởi tạo Collections
client.commands = new Collection();
client.slashCommands = new Collection(); // Slash commands
client.games = {
  wordchain: new Map() // Lưu các game đang chạy
};

// Khởi tạo Express server cho health check
const app = express();
const PORT = process.env.PORT || 3000;

// Health check endpoint
app.get('/', (req, res) => {
  const status = {
    status: 'ok',
    bot: {
      ready: client.isReady(),
      username: client.user?.tag || 'Not connected',
      guilds: client.guilds.cache.size
    },
    timestamp: new Date().toISOString()
  };

  res.json(status);
});

// Start HTTP server
app.listen(PORT, () => {
  console.log(`🌐 Health check server đang chạy trên port ${PORT}`);
});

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
process.on('unhandledRejection', error => {
  console.error('❌ Unhandled promise rejection:', error);
});

process.on('uncaughtException', error => {
  console.error('❌ Uncaught exception:', error);
  process.exit(1);
});

// Graceful shutdown - flush pending updates trước khi exit
process.on('SIGINT', async () => {
  console.log('\n🛑 Nhận tín hiệu SIGINT, đang tắt bot...');

  try {
    // Flush tất cả pending DB updates
    const { flushAllPendingUpdates } = await import(
      './commands/wordchain/utils/gameStateManager.js'
    );
    await flushAllPendingUpdates();

    // Đóng kết nối Discord
    await client.destroy();
    console.log('✅ Bot đã tắt an toàn');
    process.exit(0);
  } catch (error) {
    console.error('❌ Lỗi khi tắt bot:', error);
    process.exit(1);
  }
});
