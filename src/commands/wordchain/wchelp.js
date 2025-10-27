import { EmbedBuilder } from 'discord.js';

export default {
  name: 'wchelp',
  aliases: ['wch', 'wccommands'],
  description: 'Hiển thị danh sách lệnh của trò chơi nối từ',

  async execute(message) {
    try {
      // Tạo embed với danh sách commands
      const embed = new EmbedBuilder()
        .setColor('#00D9FF')
        .setTitle('HƯỚNG DẪN TRÒ CHƠI NỐI TỪ TIẾNG VIỆT')
        .setDescription(
          'Trò chơi nối từ tiếng Việt - Nối từ ghép 2 chữ, từ sau bắt đầu bằng chữ cuối của từ trước.'
        )
        .addFields(
          {
            name: 'QUẢN LÝ TRÒ CHƠI',
            value:
              '`m.wcstart` (`wct`, `wcgo`) - Bắt đầu trò chơi nối từ\n' +
              '`m.wcstop` (`wcx`, `wcend`) - Tạm dừng trò chơi\n' +
              '`m.wcrestart` (`wcrs`) - Tiếp tục trò chơi đã dừng\n' +
              '`m.wcreset` (`wcr`) - Reset và tạo trò chơi mới',
            inline: false,
          },
          {
            name: 'TRỢ GIÚP',
            value:
              '`m.wcsearch <từ>` (`wcs`, `wcfind`, `wcf`) - Tìm từ bắt đầu bằng chữ cho trước (tối đa 5 lần/lượt chơi)\n' +
              '`m.wchelp` (`wch`) - Hiển thị hướng dẫn này',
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
          }
        );

      await message.channel.send({ embeds: [embed] });

      // Xóa tin nhắn lệnh sau 2 giây
      setTimeout(() => message.delete().catch(() => {}), 2000);
    } catch (error) {
      console.error('Lỗi lệnh wchelp:', error);
      await message.reply('Có lỗi xảy ra khi hiển thị hướng dẫn!');
    }
  },
};
