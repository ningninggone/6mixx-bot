/**
 * Gửi DM cho user với error handling nếu bị blocked
 * @param {Object} user - Discord User object
 * @param {string|Object} content - Nội dung tin nhắn hoặc embed object
 * @returns {Promise<boolean>} True nếu gửi thành công, false nếu không
 */
export async function sendDMNotification(user, content) {
  try {
    // Validate user
    if (!user) {
      console.error('❌ Không thể gửi DM: User không tồn tại');
      return false;
    }

    // Gửi DM
    await user.send(content);
    return true;
  } catch (error) {
    // User có thể đã block bot hoặc disable DMs
    if (error.code === 50007) {
      // Cannot send messages to this user
      console.error(
        `⚠️ Không thể gửi DM cho ${user.username}: User đã block bot hoặc tắt DMs`
      );
    } else {
      console.error(`❌ Lỗi khi gửi DM cho ${user.username}:`, error);
    }
    return false;
  }
}

