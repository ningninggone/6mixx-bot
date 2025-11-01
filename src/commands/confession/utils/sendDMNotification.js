/**
 * Gửi DM cho user với error handling nếu bị blocked
 * @param {Object} user - Discord User object
 * @param {string|EmbedBuilder|Object} content - Nội dung tin nhắn, embed object, hoặc message options
 * @returns {Promise<boolean>} True nếu gửi thành công, false nếu không
 */
export async function sendDMNotification(user, content) {
  try {
    // Validate user
    if (!user) {
      console.error('❌ Không thể gửi DM: User không tồn tại');
      return false;
    }

    // Validate content
    if (!content) {
      console.error('❌ Không thể gửi DM: Content rỗng');
      return false;
    }

    // Nếu content là EmbedBuilder, wrap trong object với embeds
    if (content && typeof content.toJSON === 'function') {
      // Đây là EmbedBuilder
      const embedData = content.toJSON();
      // Kiểm tra embed có hợp lệ không (có ít nhất title hoặc description)
      if (!embedData.title && !embedData.description) {
        console.error(
          '❌ Không thể gửi DM: Embed rỗng (không có title hoặc description)'
        );
        return false;
      }
      await user.send({ embeds: [content] });
    } else if (typeof content === 'object' && content.embeds !== undefined) {
      // Đã là object với embeds
      await user.send(content);
    } else {
      // String hoặc object khác
      await user.send(content);
    }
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
