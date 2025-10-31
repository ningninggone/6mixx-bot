import { WORDCHAIN_CONFIG } from '../constants/config.js';
import { createErrorEmbed, createInfoEmbed } from '../../utils/createEmbed.js';

export default {
  name: 'wchelp',
  aliases: ['wch', 'wccommands'],
  description: 'Hiển thị danh sách lệnh của trò chơi nối từ',

  async execute(message) {
    try {
      const embed = createInfoEmbed(
        'HƯỚNG DẪN TRÒ CHƠI NỐI TỪ TIẾNG VIỆT',
        'Trò chơi nối từ tiếng Việt - Nối từ ghép 2 chữ, từ sau bắt đầu bằng chữ cuối của từ trước.',
        [
          {
            name: 'QUẢN LÝ TRÒ CHƠI',
            value:
              '`.wcstart` (`wct`, `wcgo`) - Bắt đầu trò chơi nối từ\n' +
              '`.wcreset` (`wcr`) - Reset và tạo trò chơi mới',
            inline: false,
          },
          {
            name: 'TRỢ GIÚP',
            value:
              `\`.wcsearch <từ>\` (\`wcs\`, \`wcfind\`, \`wcf\`) - Tìm từ bắt đầu bằng chữ cho trước (tối đa ${WORDCHAIN_CONFIG.MAX_SEARCH_PER_GAME} lần/game)\n` +
              '`.wchelp` (`wch`) - Hiển thị hướng dẫn này',
            inline: false,
          },
          {
            name: 'LUẬT CHƠI',
            value:
              '- Mỗi lượt nhắn **đúng 2 từ** (VD: "áo dài")\n' +
              '- Từ sau bắt đầu bằng **từ cuối** của từ trước (VD: "áo dài" → "dài tay")\n' +
              '- Từ phải có trong **từ điển tiếng Việt**\n' +
              '- **Không được** dùng từ đã sử dụng\n' +
              '- **Không được** chơi 2 lượt liên tiếp\n',
            inline: false,
          },
        ]
      );

      await message.reply({ embeds: [embed] });

      setTimeout(
        () => message.delete().catch(() => {}),
        WORDCHAIN_CONFIG.HELP_MESSAGE_DELETE_DELAY
      );
    } catch (err) {
      console.error('[WHELP] Command error:', err);
      await message.reply({
        embeds: [
          createErrorEmbed(
            'LỖI HỆ THỐNG',
            'Đã xảy ra lỗi không mong muốn khi xử lý lệnh.\n\nVui lòng thử lại hoặc liên hệ **Quản trị viên** để được hỗ trợ.'
          ),
        ],
      });
    }
  },
};
