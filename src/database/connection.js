import mongoose from 'mongoose';

let isConnected = false;

/**
 * Kết nối đến MongoDB
 */
export async function connectDatabase() {
  // Nếu đã kết nối rồi thì skip
  if (isConnected) {
    console.log('✅ Đã kết nối MongoDB từ trước đó!');
    return;
  }

  try {
    // Kết nối MongoDB
    await mongoose.connect(process.env.MONGO_URI);

    isConnected = true;
    console.log('✅ Kết nối MongoDB thành công!');
    console.log(`📦 Cơ sở dữ liệu: ${mongoose.connection.name}`);
    console.log(`🔗 Máy chủ: ${mongoose.connection.host}`);
  } catch (error) {
    console.error('❌ Lỗi kết nối MongoDB:', error.message);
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
    console.log('✅ Đã ngắt kết nối MongoDB');
  } catch (error) {
    console.error('❌ Lỗi khi ngắt kết nối:', error.message);
  }
}

// Event listeners
mongoose.connection.on('connected', () => {
  console.log('🔗 Đã kết nối Mongoose tới MongoDB');
});

mongoose.connection.on('error', (error) => {
  console.error('❌ Lỗi kết nối Mongoose:', error);
});

mongoose.connection.on('disconnected', () => {
  console.log('⚠️ Mongoose đã ngắt kết nối');
  isConnected = false;
});

// Graceful shutdown
process.on('SIGINT', async () => {
  await disconnectDatabase();
  process.exit(0);
});
