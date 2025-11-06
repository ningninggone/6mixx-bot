import { createErrorEmbed, createSuccessEmbed } from '../../utils/createEmbed.js';
import { WORDCHAIN_MESSAGES } from '../../messages/wordchain.js';

export default {
  name: 'wcadd',
  description: 'Gửi từ muốn thêm vào từ điển nối từ',

  async execute(message, args, client) {
    try {
      // Validate input
      if (!args[0]) {
        const embed = createErrorEmbed({
          title: WORDCHAIN_MESSAGES.ERRORS.WORD_MISSING.TITLE,
          description: WORDCHAIN_MESSAGES.ERRORS.WORD_MISSING.DESCRIPTION
        });
        return message.reply({ embeds: [embed] });
      }

      // Join tất cả args thành từ (có thể là nhiều từ)
      const wordToAdd = args.join(' ').trim();

      // Lấy channel chủ đề
      const suggestionChannel = client.channels.cache.get('1435947171139686463');

      if (!suggestionChannel) {
        console.error('[WCADD] Không tìm thấy kênh chủ đề với ID: 1435947171139686463');
        const embed = createErrorEmbed({
          title: WORDCHAIN_MESSAGES.ERRORS.SYSTEM_ERROR.TITLE,
          description: WORDCHAIN_MESSAGES.ERRORS.SYSTEM_ERROR.DESCRIPTION
        });
        return message.reply({ embeds: [embed] });
      }

      // Tạo embed gửi tới kênh chủ đề
      const suggestionEmbed = {
        color: 0x00ff99, // Success green color
        title: '📝 YÊU CẦU THÊM TỪ VÀO TỪ ĐIỂN',
        description: `Từ được đề xuất: **"${wordToAdd}"**`,
        fields: [
          {
            name: 'Người đề xuất',
            value: `${message.author.username} (${message.author.id})`,
            inline: true
          }
        ],
        footer: {
          text: 'Bot 6MIX'
        },
        timestamp: new Date()
      };

      // Gửi embed tới kênh chủ đề
      await suggestionChannel.send({ embeds: [suggestionEmbed] });

      // Trả về success message cho người dùng
      const successEmbed = createSuccessEmbed({
        title: WORDCHAIN_MESSAGES.SUCCESS.WORD_ADDED.TITLE,
        description: WORDCHAIN_MESSAGES.SUCCESS.WORD_ADDED.DESCRIPTION(wordToAdd)
      });

      await message.reply({ embeds: [successEmbed] });
    } catch (error) {
      console.error('❌ Lỗi lệnh wcadd:', error);
      const embed = createErrorEmbed({
        title: WORDCHAIN_MESSAGES.ERRORS.SYSTEM_ERROR.TITLE,
        description: WORDCHAIN_MESSAGES.ERRORS.SYSTEM_ERROR.DESCRIPTION
      });
      await message.reply({ embeds: [embed] });
    }
  }
};
