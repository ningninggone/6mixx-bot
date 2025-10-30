import {
  EmbedBuilder,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
} from 'discord.js';
import { createErrorEmbed } from '../../utils/createEmbed.js';
import { Guild } from '../../database/models/Guild.js';
import { WerewolfGame } from '../../database/models/WerewolfGame.js';
import { formatRoleList } from '../../data/werewolf.js';

/**
 * Command: wwstart
 * Tạo phòng chờ game Ma Sói (ai cũng có thể dùng)
 */
export default {
  name: 'wwstart',
  description: 'Tạo phòng chờ game Ma Sói (ai cũng có thể dùng)',
  usage: 'wwstart',

  async execute(message) {
    try {
      const guildId = message.guild.id;
      const channelId = message.channel.id;
      const hostId = message.author.id;

      // Validation 1: Kiểm tra category đã setup chưa
      const guildData = await Guild.findOne({ guildId });

      if (!guildData || !guildData.werewolfConfig?.categoryId) {
        const errorEmbed = new EmbedBuilder()
          .setColor('#FF0000')
          .setDescription(
            '**Chưa cài đặt category cho game Ma Sói!**\n\n' +
              'Admin vui lòng dùng lệnh `wwsetup <category_id>` để cài đặt trước.'
          );

        const errorMsg = await message.reply({ embeds: [errorEmbed] });
        setTimeout(() => errorMsg.delete().catch(() => {}), 5000);
        return;
      }

      // Validation 2: Kiểm tra xem đã có game đang chạy (chỉ cho phép 1 game tồn tại)
      const existingGame = await WerewolfGame.findOne({
        status: { $in: ['waiting', 'starting', 'night', 'day', 'voting'] },
      });

      if (existingGame) {
        const errorEmbed = new EmbedBuilder()
          .setColor('#FF0000')
          .setDescription(
            '**Đã có game Ma Sói đang chạy!**\n\n' +
              'Bot chỉ hỗ trợ 1 game cùng lúc. Vui lòng chờ game kết thúc.'
          );

        const errorMsg = await message.reply({ embeds: [errorEmbed] });
        setTimeout(() => errorMsg.delete().catch(() => {}), 5000);
        return;
      }

      // Tạo game mới
      const newGame = new WerewolfGame({
        guildId,
        channelId,
        categoryId: guildData.werewolfConfig.categoryId,
        hostId,
        status: 'waiting',
        phase: 'lobby',
        players: [],
      });

      await newGame.save();

      // Tạo embed phòng chờ
      const lobbyEmbed = createLobbyEmbed(message.author, newGame);

      // Tạo buttons
      const buttons = new ActionRowBuilder().addComponents(
        new ButtonBuilder()
          .setCustomId(`ww_join_${newGame._id}`)
          .setLabel('Tham gia')
          .setStyle(ButtonStyle.Success)
          .setEmoji('✅'),
        new ButtonBuilder()
          .setCustomId(`ww_leave_${newGame._id}`)
          .setLabel('Rời')
          .setStyle(ButtonStyle.Secondary)
          .setEmoji('❌'),
        new ButtonBuilder()
          .setCustomId(`ww_start_${newGame._id}`)
          .setLabel('Bắt đầu')
          .setStyle(ButtonStyle.Primary)
          .setEmoji('▶️'),
        new ButtonBuilder()
          .setCustomId(`ww_cancel_${newGame._id}`)
          .setLabel('Hủy')
          .setStyle(ButtonStyle.Danger)
      );

      const lobbyMessage = await message.channel.send({
        embeds: [lobbyEmbed],
        components: [buttons],
      });

      // Lưu message ID để update sau
      newGame.lobbyMessageId = lobbyMessage.id;
      await newGame.save();

      // Xóa lệnh của user
      await message.delete().catch(() => {});
    } catch (error) {
      console.error('❌ Lỗi lệnh wwstart:', error);

      const errorEmbed = createErrorEmbed(
        'Có lỗi xảy ra!',
        'Vui lòng thử lại hoặc liên hệ Admin nếu lỗi vẫn tiếp tục.'
      );

      const errorMsg = await message.reply({ embeds: [errorEmbed] });
      setTimeout(() => errorMsg.delete().catch(() => {}), 5000);
    }
  },
};

/**
 * Tạo embed cho phòng chờ
 * @param {User} host - Chủ phòng
 * @param {WerewolfGame} game - Game object
 * @returns {EmbedBuilder} Lobby embed
 */
function createLobbyEmbed(host, game) {
  const playerCount = game.players.length;

  // Danh sách người chơi
  let playerList = '(Chưa có người chơi)';
  if (playerCount > 0) {
    playerList = game.players.map((p) => `<@${p.userId}>`).join('\n');
  }

  // Danh sách vai trò (tự động hiện theo số người)
  let roleList = 'Chưa đủ người chơi (tối thiểu 5 người)';
  if (playerCount >= 5 && playerCount <= 20) {
    roleList = formatRoleList(playerCount);
  } else if (playerCount > 20) {
    roleList = 'Quá nhiều người chơi (tối đa 20 người)';
  }

  const embed = new EmbedBuilder()
    .setColor('#9B59B6')
    .setTitle('🌙 PHÒNG CHỜ MA SÓI')
    .setDescription(
      `Một đêm đen tối đang chờ đợi... Hãy tập hợp dân làng!\n\n` +
        `👑 **Chủ phòng:** <@${host.id}>\n` +
        `🎯 **Chế độ:** Cơ bản\n` +
        `👥 **Người chơi:** ${playerCount}/20`
    )
    .addFields(
      {
        name: '📋 Danh Sách Người Chơi',
        value: playerList || '_(Chưa có ai tham gia)_',
        inline: false,
      },
      {
        name: '🎭 Phân Bổ Vai Trò Dự Kiến',
        value: roleList,
        inline: false,
      },
      {
        name: '⚙️ Cài Đặt Thời Gian',
        value:
          `⏱️ Thảo luận ban ngày: **${game.settings.discussionTime}s**\n` +
          `🗳️ Bỏ phiếu treo cổ: **${game.settings.votingTime}s**`,
        inline: false,
      }
    )
    .setFooter({
      text: '💡 Nhấn "Tham gia" để bước vào làng, "Bắt đầu" khi đủ người (5-20 người)',
    });

  return embed;
}
