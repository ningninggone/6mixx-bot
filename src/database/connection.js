import mongoose from 'mongoose';
import { logger } from '../utils/logger.js';

let isConnected = false;

/**
 * Kết nối đến MongoDB
 */
export async function connectDatabase() {
  // Nếu đã kết nối rồi thì skip
  if (isConnected) {
    logger.info('Đã kết nối MongoDB từ trước đó!', {
      module: 'Database',
      function: 'connectDatabase'
    });
    return;
  }

  try {
    // Kết nối MongoDB
    await mongoose.connect(process.env.MONGO_URI);

    isConnected = true;
    logger.info('Kết nối MongoDB thành công!', {
      module: 'Database',
      function: 'connectDatabase'
    });
    logger.info(`Cơ sở dữ liệu: ${mongoose.connection.name}`, {
      module: 'Database',
      function: 'connectDatabase'
    });
    logger.info(`Máy chủ: ${mongoose.connection.host}`, {
      module: 'Database',
      function: 'connectDatabase'
    });
  } catch (error) {
    logger.error('Lỗi kết nối MongoDB', error, {
      module: 'Database',
      function: 'connectDatabase'
    });
    process.exit(1); // Thoát nếu không kết nối được
  }
}

/**
 * Ngắt kết nối MongoDB
 */
export async function disconnectDatabase() {
  if (!isConnected) {
    return;
  }

  try {
    await mongoose.disconnect();
    isConnected = false;
    logger.info('Đã ngắt kết nối MongoDB', {
      module: 'Database',
      function: 'disconnectDatabase'
    });
  } catch (error) {
    logger.error('Lỗi khi ngắt kết nối', error, {
      module: 'Database',
      function: 'disconnectDatabase'
    });
  }
}

// Event listeners
mongoose.connection.on('connected', () => {
  logger.info('Đã kết nối Mongoose tới MongoDB', {
    module: 'Database',
    function: 'mongooseConnected'
  });
});

mongoose.connection.on('error', error => {
  logger.error('Lỗi kết nối Mongoose', error, {
    module: 'Database',
    function: 'mongooseError'
  });
});

mongoose.connection.on('disconnected', () => {
  logger.warn('Mongoose đã ngắt kết nối', {
    module: 'Database',
    function: 'mongooseDisconnected'
  });
  isConnected = false;
});

// Graceful shutdown
process.on('SIGINT', async () => {
  await disconnectDatabase();
  process.exit(0);
});
