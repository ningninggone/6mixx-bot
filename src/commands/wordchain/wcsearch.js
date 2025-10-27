import { getGuildConfig } from './utils/getGuildConfig.js';
import { createErrorEmbed, createSuccessEmbed } from './utils/createGameEmbed.js';
import { vietnameseDictionary } from '../../data/vietnamese-dictionary.js';

export default {
  name: 'wcsearch',
  description: 'Tìm các từ bắt đầu bằng chữ cho trước',

  async execute(message, args) {
    try {
      // Validate input
      if (!args || args.length === 0) {
        return message.reply('Vui lòng nhập từ cần tìm kiếm!');
      }

      // Lấy config game từ database
      const config = await getGuildConfig(message.guild.id);
      const { playChannelId } = config || {};

      // Kiểm tra: Phải ở kênh game
      if (!playChannelId || playChannelId !== message.channel.id) {
        const embed = createErrorEmbed(
          'Không thể tìm kiếm',
          'Lệnh này chỉ dùng được ở kênh chơi game nối từ.',
          message.author
        );
        return message.channel.send({ embeds: [embed] });
      }

      // Tìm kiếm trong dictionary
      const searchWord = args[0].toLowerCase().trim();
      const results = vietnameseDictionary[searchWord];

      // Không tìm thấy
      if (!results || results.length === 0) {
        const embed = createErrorEmbed(
          'Không tìm thấy',
          `Không có từ nào bắt đầu bằng "${searchWord}".`,
          message.author
        );
        return message.channel.send({ embeds: [embed] });
      }

      // Tạo embed kết quả
      const maxDisplay = 5;
      const displayResults = results.slice(0, maxDisplay);
      const wordList = displayResults
        .map((word) => `${searchWord} ${word}`)
        .join('\n');

      const embed = createSuccessEmbed(
        `Kết quả tìm kiếm: "${searchWord}"`,
        wordList,
        message.author
      );

      // Thêm các từ còn lại (nếu có)
      if (results.length > maxDisplay) {
        const remaining = results.slice(maxDisplay);
        embed.addFields({
          name: `Và ${remaining.length} từ khác...`,
          value: remaining.join(', '),
        });
      }

      await message.channel.send({ embeds: [embed] });
    } catch (error) {
      console.error('Lỗi lệnh wcsearch:', error);
      await message.reply('Có lỗi xảy ra khi tìm kiếm!');
    }
  },
};
