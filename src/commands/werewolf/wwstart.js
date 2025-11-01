import { ActionRowBuilder, ButtonBuilder, ButtonStyle } from 'discord.js';
import { createErrorEmbed, createInfoEmbed } from '../../utils/createEmbed.js';
import { Guild } from '../../database/models/Guild.js';
import { WerewolfGame } from '../../database/models/WerewolfGame.js';
import { formatRoleList } from '../../database/data/werewolf.js';
import { WEREWOLF_MESSAGES } from '../../messages/werewolf.js';
import { WEREWOLF_CONFIG } from '../../config/werewolf.js';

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
        const errorEmbed = createErrorEmbed({
          title: WEREWOLF_MESSAGES.WWSTART.NO_CATEGORY_SETUP.TITLE,
          description: WEREWOLF_MESSAGES.WWSTART.NO_CATEGORY_SETUP.DESCRIPTION,
        });

        const errorMsg = await message.reply({ embeds: [errorEmbed] });
        setTimeout(() => errorMsg.delete().catch(() => {}), 5000);
        return;
      }

      // Validation 2: Kiểm tra xem đã có game đang chạy (chỉ cho phép 1 game tồn tại)
      const existingGame = await WerewolfGame.findOne({
        status: { $in: ['waiting', 'starting', 'night', 'day', 'voting'] },
      });

      if (existingGame) {
        const errorEmbed = createErrorEmbed({
          title: WEREWOLF_MESSAGES.WWSTART.GAME_ALREADY_RUNNING.TITLE,
          description:
            WEREWOLF_MESSAGES.WWSTART.GAME_ALREADY_RUNNING.DESCRIPTION,
        });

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
          .setLabel(WEREWOLF_MESSAGES.WWSTART.BUTTONS.JOIN)
          .setStyle(ButtonStyle.Success),
        new ButtonBuilder()
          .setCustomId(`ww_leave_${newGame._id}`)
          .setLabel(WEREWOLF_MESSAGES.WWSTART.BUTTONS.LEAVE)
          .setStyle(ButtonStyle.Secondary),
        new ButtonBuilder()
          .setCustomId(`ww_start_${newGame._id}`)
          .setLabel(WEREWOLF_MESSAGES.WWSTART.BUTTONS.START)
          .setStyle(ButtonStyle.Primary),
        new ButtonBuilder()
          .setCustomId(`ww_cancel_${newGame._id}`)
          .setLabel(WEREWOLF_MESSAGES.WWSTART.BUTTONS.CANCEL)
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

      const errorEmbed = createErrorEmbed({
        title: WEREWOLF_MESSAGES.SYSTEM.ERROR.TITLE,
        description: WEREWOLF_MESSAGES.SYSTEM.ERROR.DESCRIPTION,
      });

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
  let playerList = WEREWOLF_MESSAGES.WWSTART.LOBBY.PLAYER_LIST_FIELD.NO_PLAYERS;
  if (playerCount > 0) {
    playerList = game.players.map((p) => `<@${p.userId}>`).join('\n');
  }

  // Danh sách vai trò (tự động hiện theo số người)
  let roleList = WEREWOLF_MESSAGES.WWSTART.LOBBY.ROLES_FIELD.NOT_ENOUGH;
  if (
    playerCount >= WEREWOLF_CONFIG.MIN_PLAYERS &&
    playerCount <= WEREWOLF_CONFIG.MAX_PLAYERS
  ) {
    roleList = formatRoleList(playerCount);
  } else if (playerCount > WEREWOLF_CONFIG.MAX_PLAYERS) {
    roleList = WEREWOLF_MESSAGES.WWSTART.LOBBY.ROLES_FIELD.TOO_MANY;
  }

  const embed = createInfoEmbed({
    title: WEREWOLF_MESSAGES.WWSTART.LOBBY.TITLE,
    description: WEREWOLF_MESSAGES.WWSTART.LOBBY.DESCRIPTION(
      host.id,
      playerCount
    ),
    fields: [
      {
        name: WEREWOLF_MESSAGES.WWSTART.LOBBY.PLAYER_LIST_FIELD.NAME,
        value:
          playerList ||
          WEREWOLF_MESSAGES.WWSTART.LOBBY.PLAYER_LIST_FIELD.EMPTY_VALUE,
        inline: false,
      },
      {
        name: WEREWOLF_MESSAGES.WWSTART.LOBBY.ROLES_FIELD.NAME,
        value: roleList,
        inline: false,
      },
      {
        name: WEREWOLF_MESSAGES.WWSTART.LOBBY.SETTINGS_FIELD.NAME,
        value: WEREWOLF_MESSAGES.WWSTART.LOBBY.SETTINGS_FIELD.VALUE(
          game.settings.discussionTime,
          game.settings.votingTime
        ),
        inline: false,
      },
    ],
    footer: {
      text: WEREWOLF_MESSAGES.WWSTART.LOBBY.FOOTER,
    },
  });

  return embed;
}
