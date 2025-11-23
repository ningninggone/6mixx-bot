import { Client, GatewayIntentBits, Collection } from 'discord.js';
import dotenv from 'dotenv';
import express from 'express';
import { connectDatabase } from './database/connection.js';
import { loadCommands } from './commands/index.js';
import { loadFeatureCommands } from './feature/index.js';
import { loadEvents } from './events/index.js';
import { logger } from './utils/logger.js';

// Load environment variables
dotenv.config();

// Kiểm tra biến môi trường
if (!process.env.DISCORD_TOKEN) {
  logger.error('Thiếu DISCORD_TOKEN trong file .env', null, {
    module: 'Main',
    function: 'EnvironmentCheck'
  });
  process.exit(1);
}

if (!process.env.MONGO_URI) {
  logger.error('Thiếu MONGO_URI trong file .env', null, {
    module: 'Main',
    function: 'EnvironmentCheck'
  });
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
  logger.info(`Health check server đang chạy trên port ${PORT}`, {
    module: 'Main',
    function: 'HTTP Server'
  });
});

// Main function
async function main() {
  try {
    logger.info('Đang khởi động bot...', {
      module: 'Main',
      function: 'main'
    });

    // 1. Kết nối MongoDB
    await connectDatabase();

    // TẠM THỜI TẮT CÁI NÀY (KHÔNG ĐƯỢC THAY ĐỔI HAY ÁP DỤNG ESLINT VÀO ĐÂY VÀ CẢ VÀO IMPORT CỦA NÓ)
    // 2. Load commands
    // await loadCommands(client);

    // 2.1. Load feature commands
    await loadFeatureCommands(client);

    // 3. Load events
    await loadEvents(client);

    // 4. Login Discord bot
    await client.login(process.env.DISCORD_TOKEN);

    // Initialize logger with client after login
    // Check if client is already ready (in case event was emitted before listener)
    if (client.isReady()) {
      logger.init(client);
      logger.info('Logger initialized with Discord client', {
        module: 'Main',
        function: 'main'
      });
    } else {
      client.once('clientReady', () => {
        logger.init(client);
        logger.info('Logger initialized with Discord client', {
          module: 'Main',
          function: 'main'
        });
      });
    }
  } catch (error) {
    logger.error('Lỗi khi khởi động bot', error, {
      module: 'Main',
      function: 'main'
    });
    process.exit(1);
  }
}

// Bắt đầu bot
main();

// Error handling
process.on('unhandledRejection', error => {
  logger.error('Unhandled promise rejection', error, {
    module: 'Main',
    function: 'unhandledRejection'
  });
});

process.on('uncaughtException', error => {
  logger.error('Uncaught exception', error, {
    module: 'Main',
    function: 'uncaughtException'
  });
  process.exit(1);
});

// Graceful shutdown - flush pending updates trước khi exit
process.on('SIGINT', async () => {
  logger.info('Nhận tín hiệu SIGINT, đang tắt bot...', {
    module: 'Main',
    function: 'SIGINT'
  });

  try {
    // Flush tất cả pending DB updates
    const { gameRepository } = await import('./commands/wordchain/repositories/index.js');
    await gameRepository.flushAllPendingUpdates();

    // Đóng kết nối Discord
    await client.destroy();
    logger.info('Bot đã tắt an toàn', {
      module: 'Main',
      function: 'SIGINT'
    });
    process.exit(0);
  } catch (error) {
    logger.error('Lỗi khi tắt bot', error, {
      module: 'Main',
      function: 'SIGINT'
    });
    process.exit(1);
  }
});
