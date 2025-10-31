import { EmbedBuilder, MessageFlags } from 'discord.js';
import { WerewolfGame } from '../../../database/models/WerewolfGame.js';
import { formatRoleList, assignRoles } from '../../../data/werewolf.js';
import { createGameChannels } from './channelManager.js';
import { startNightPhase } from './gameLoop.js';
import { WEREWOLF_CONFIG } from '../config.js';
import { WEREWOLF_MESSAGES } from '../messages.js';

/**
 * Xử lý nút "Tham gia"
 * @param {ButtonInteraction} interaction
 */
export async function handleJoinButton(interaction) {
  try {
    const gameId = interaction.customId.split('_')[2];
    const userId = interaction.user.id;
    const username = interaction.user.username;

    const game = await WerewolfGame.findById(gameId);

    if (!game || game.status !== 'waiting') {
      await interaction.reply({
        embeds: [
          new EmbedBuilder()
            .setColor(WEREWOLF_CONFIG.COLORS.ERROR)
            .setTitle('KHÔNG THỂ THAM GIA')
            .setDescription(
              WEREWOLF_MESSAGES.LOBBY_HANDLERS.JOIN.GAME_NOT_AVAILABLE
            ),
        ],
        flags: [MessageFlags.Ephemeral],
      });
      return;
    }

    // Kiểm tra đã tham gia chưa
    const alreadyJoined = game.players.some((p) => p.userId === userId);
    if (alreadyJoined) {
      await interaction.reply({
        embeds: [
          new EmbedBuilder()
            .setColor(WEREWOLF_CONFIG.COLORS.ORANGE)
            .setTitle('ĐÃ THAM GIA')
            .setDescription(
              WEREWOLF_MESSAGES.LOBBY_HANDLERS.JOIN.ALREADY_JOINED
            ),
        ],
        flags: [MessageFlags.Ephemeral],
      });
      return;
    }

    // Kiểm tra đã đủ MAX_PLAYERS người chưa
    if (game.players.length >= WEREWOLF_CONFIG.MAX_PLAYERS) {
      await interaction.reply({
        embeds: [
          new EmbedBuilder()
            .setColor(WEREWOLF_CONFIG.COLORS.ERROR)
            .setTitle('PHÒNG ĐÃ ĐẦY')
            .setDescription(
              WEREWOLF_MESSAGES.LOBBY_HANDLERS.JOIN.ROOM_FULL(
                WEREWOLF_CONFIG.MAX_PLAYERS
              )
            ),
        ],
        flags: [MessageFlags.Ephemeral],
      });
      return;
    }

    // Thêm player vào game
    game.players.push({
      userId,
      username,
      displayName: interaction.member.displayName, // Tên hiển thị trong server
      role: null,
      isAlive: true,
      isMuted: false,
      isMayor: false,
      voteCount: 1,
    });

    await game.save();

    // Update embed
    await updateLobbyEmbed(interaction, game);

    await interaction.reply({
      embeds: [
        new EmbedBuilder()
          .setColor(WEREWOLF_CONFIG.COLORS.SUCCESS)
          .setTitle('ĐÃ THAM GIA')
          .setDescription(WEREWOLF_MESSAGES.LOBBY_HANDLERS.JOIN.SUCCESS),
      ],
      flags: [MessageFlags.Ephemeral],
    });
  } catch (error) {
    console.error('❌ Lỗi handleJoinButton:', error);
    await interaction.reply({
      embeds: [
        new EmbedBuilder()
          .setColor(WEREWOLF_CONFIG.COLORS.ERROR)
          .setTitle('LỖI')
          .setDescription(WEREWOLF_MESSAGES.LOBBY_HANDLERS.JOIN.ERROR),
      ],
      flags: [MessageFlags.Ephemeral],
    });
  }
}

/**
 * Xử lý nút "Rời"
 * @param {ButtonInteraction} interaction
 */
export async function handleLeaveButton(interaction) {
  try {
    const gameId = interaction.customId.split('_')[2];
    const userId = interaction.user.id;

    const game = await WerewolfGame.findById(gameId);

    if (!game || game.status !== 'waiting') {
      await interaction.reply({
        embeds: [
          new EmbedBuilder()
            .setColor(WEREWOLF_CONFIG.COLORS.ERROR)
            .setDescription(
              WEREWOLF_MESSAGES.LOBBY_HANDLERS.LEAVE.GAME_NOT_AVAILABLE
            ),
        ],
        flags: [MessageFlags.Ephemeral],
      });
      return;
    }

    // Kiểm tra có trong phòng không
    const playerIndex = game.players.findIndex((p) => p.userId === userId);
    if (playerIndex === -1) {
      await interaction.reply({
        embeds: [
          new EmbedBuilder()
            .setColor(WEREWOLF_CONFIG.COLORS.ORANGE)
            .setDescription(WEREWOLF_MESSAGES.LOBBY_HANDLERS.LEAVE.NOT_JOINED),
        ],
        flags: [MessageFlags.Ephemeral],
      });
      return;
    }

    // Xóa player
    game.players.splice(playerIndex, 1);
    await game.save();

    // Update embed
    await updateLobbyEmbed(interaction, game);

    await interaction.reply({
      embeds: [
        new EmbedBuilder()
          .setColor(WEREWOLF_CONFIG.COLORS.NEUTRAL)
          .setDescription(WEREWOLF_MESSAGES.LOBBY_HANDLERS.LEAVE.SUCCESS),
      ],
      flags: [MessageFlags.Ephemeral],
    });
  } catch (error) {
    console.error('❌ Lỗi handleLeaveButton:', error);
    await interaction.reply({
      embeds: [
        new EmbedBuilder()
          .setColor(WEREWOLF_CONFIG.COLORS.ERROR)
          .setDescription(WEREWOLF_MESSAGES.LOBBY_HANDLERS.LEAVE.ERROR),
      ],
      flags: [MessageFlags.Ephemeral],
    });
  }
}

/**
 * Xử lý nút "Bắt đầu"
 * @param {ButtonInteraction} interaction
 * @param {Client} client
 */
export async function handleStartButton(interaction, client) {
  try {
    const gameId = interaction.customId.split('_')[2];
    const userId = interaction.user.id;

    const game = await WerewolfGame.findById(gameId);

    if (!game || game.status !== 'waiting') {
      await interaction.reply({
        embeds: [
          new EmbedBuilder()
            .setColor(WEREWOLF_CONFIG.COLORS.ERROR)
            .setTitle('GAME KHÔNG KHẢ DỤNG')
            .setDescription('Game không tồn tại hoặc đã bắt đầu!'),
        ],
        flags: [MessageFlags.Ephemeral],
      });
      return;
    }

    // Validation 1: Chỉ host mới bắt đầu được
    if (game.hostId !== userId) {
      await interaction.reply({
        embeds: [
          new EmbedBuilder()
            .setColor(WEREWOLF_CONFIG.COLORS.ERROR)
            .setDescription(WEREWOLF_MESSAGES.LOBBY_HANDLERS.START.ONLY_HOST),
        ],
        flags: [MessageFlags.Ephemeral],
      });
      return;
    }

    // Validation 2: Kiểm tra số người (MIN_PLAYERS-MAX_PLAYERS)
    const playerCount = game.players.length;
    if (playerCount < WEREWOLF_CONFIG.MIN_PLAYERS) {
      await interaction.reply({
        embeds: [
          new EmbedBuilder()
            .setColor(WEREWOLF_CONFIG.COLORS.ERROR)
            .setDescription(
              WEREWOLF_MESSAGES.LOBBY_HANDLERS.START.NOT_ENOUGH_PLAYERS(
                WEREWOLF_CONFIG.MIN_PLAYERS,
                playerCount
              )
            ),
        ],
        flags: [MessageFlags.Ephemeral],
      });
      return;
    }

    if (playerCount > WEREWOLF_CONFIG.MAX_PLAYERS) {
      await interaction.reply({
        embeds: [
          new EmbedBuilder()
            .setColor(WEREWOLF_CONFIG.COLORS.ERROR)
            .setDescription(
              WEREWOLF_MESSAGES.LOBBY_HANDLERS.START.TOO_MANY_PLAYERS(
                WEREWOLF_CONFIG.MAX_PLAYERS,
                playerCount
              )
            ),
        ],
        flags: [MessageFlags.Ephemeral],
      });
      return;
    }

    // Reply ngay để tránh timeout
    await interaction.reply({
      embeds: [
        new EmbedBuilder()
          .setColor(WEREWOLF_CONFIG.COLORS.WARNING)
          .setDescription(WEREWOLF_MESSAGES.LOBBY_HANDLERS.START.PREPARING),
      ],
    });

    // Cập nhật status
    game.status = 'starting';
    await game.save();

    // Phân chia vai trò
    const roles = assignRoles(playerCount);
    game.players.forEach((player, index) => {
      player.role = roles[index];
    });

    // Tạo các kênh cho game
    const channels = await createGameChannels(interaction.guild, game);
    game.createdChannels = channels;
    game.status = 'night';
    game.phase = 'night-1';
    game.dayNumber = 1;
    game.startedAt = new Date();

    await game.save();

    // Gửi thông báo bắt đầu
    const channel = await client.channels.fetch(game.channelId);
    await channel.send({
      embeds: [
        new EmbedBuilder()
          .setColor(WEREWOLF_CONFIG.COLORS.PRIMARY)
          .setTitle('🌙 TRÒ CHƠI MA SÓI BẮT ĐẦU!')
          .setDescription(
            `Đêm đã buông xuống làng **${interaction.guild.name}**...\n\n` +
              `Những bóng đen bắt đầu lẩn khuất trong bóng tối.\n` +
              `Dân làng đang không hay biết rằng, giữa họ có những con sói đội lốt người...\n\n` +
              `🎭 **${playerCount} người** đã nhận vai trò bí mật của mình.\n` +
              `📜 Hãy kiểm tra các kênh riêng để biết vai trò của bạn!`
          )
          .setFooter({ text: 'Chúc các bạn may mắn!' }),
      ],
    });

    // Disable lobby buttons
    await interaction.message.edit({ components: [] });

    // Bắt đầu night phase
    setTimeout(() => {
      startNightPhase(client, game);
    }, WEREWOLF_CONFIG.TIMING.START_GAME_DELAY);
  } catch (error) {
    console.error('❌ Lỗi handleStartButton:', error);

    if (!interaction.replied) {
      await interaction.reply({
        embeds: [
          new EmbedBuilder()
            .setColor(WEREWOLF_CONFIG.COLORS.ERROR)
            .setDescription(WEREWOLF_MESSAGES.LOBBY_HANDLERS.START.ERROR),
        ],
        flags: [MessageFlags.Ephemeral],
      });
    }
  }
}

/**
 * Xử lý nút "Hủy"
 * @param {ButtonInteraction} interaction
 */
export async function handleCancelButton(interaction) {
  try {
    const gameId = interaction.customId.split('_')[2];
    const userId = interaction.user.id;

    const game = await WerewolfGame.findById(gameId);

    if (!game || game.status !== 'waiting') {
      await interaction.reply({
        embeds: [
          new EmbedBuilder()
            .setColor(WEREWOLF_CONFIG.COLORS.ERROR)
            .setDescription(
              WEREWOLF_MESSAGES.LOBBY_HANDLERS.CANCEL.GAME_NOT_AVAILABLE
            ),
        ],
        flags: [MessageFlags.Ephemeral],
      });
      return;
    }

    // Chỉ host mới hủy được
    if (game.hostId !== userId) {
      await interaction.reply({
        embeds: [
          new EmbedBuilder()
            .setColor(WEREWOLF_CONFIG.COLORS.ERROR)
            .setDescription(WEREWOLF_MESSAGES.LOBBY_HANDLERS.CANCEL.ONLY_HOST),
        ],
        flags: [MessageFlags.Ephemeral],
      });
      return;
    }

    // Xóa game
    await WerewolfGame.deleteOne({ _id: gameId });

    // Disable buttons và update message
    await interaction.message.edit({
      embeds: [
        new EmbedBuilder()
          .setColor(WEREWOLF_CONFIG.COLORS.NEUTRAL)
          .setTitle(WEREWOLF_MESSAGES.LOBBY_HANDLERS.CANCEL.SUCCESS_EMBED_TITLE)
          .setDescription(
            WEREWOLF_MESSAGES.LOBBY_HANDLERS.CANCEL.SUCCESS_EMBED_DESC
          ),
      ],
      components: [],
    });

    await interaction.reply({
      embeds: [
        new EmbedBuilder()
          .setColor(WEREWOLF_CONFIG.COLORS.SUCCESS)
          .setDescription(
            WEREWOLF_MESSAGES.LOBBY_HANDLERS.CANCEL.SUCCESS_REPLY
          ),
      ],
      flags: [MessageFlags.Ephemeral],
    });
  } catch (error) {
    console.error('❌ Lỗi handleCancelButton:', error);
    await interaction.reply({
      embeds: [
        new EmbedBuilder()
          .setColor(WEREWOLF_CONFIG.COLORS.ERROR)
          .setDescription('❌ Đã xảy ra lỗi khi hủy phòng!'),
      ],
      flags: [MessageFlags.Ephemeral],
    });
  }
}

/**
 * Update lobby embed khi có người join/leave
 * @param {ButtonInteraction} interaction
 * @param {WerewolfGame} game
 */
async function updateLobbyEmbed(interaction, game) {
  const playerCount = game.players.length;

  // Danh sách người chơi
  let playerList = '(Chưa có người chơi)';
  if (playerCount > 0) {
    playerList = game.players.map((p) => `<@${p.userId}>`).join('\n');
  }

  // Danh sách vai trò
  let roleList = `Chưa đủ người chơi (tối thiểu ${WEREWOLF_CONFIG.MIN_PLAYERS} người)`;
  if (
    playerCount >= WEREWOLF_CONFIG.MIN_PLAYERS &&
    playerCount <= WEREWOLF_CONFIG.MAX_PLAYERS
  ) {
    roleList = formatRoleList(playerCount);
  } else if (playerCount > WEREWOLF_CONFIG.MAX_PLAYERS) {
    roleList = `Quá nhiều người chơi (tối đa ${WEREWOLF_CONFIG.MAX_PLAYERS} người)`;
  }

  const embed = new EmbedBuilder()
    .setColor(WEREWOLF_CONFIG.COLORS.PRIMARY)
    .setTitle('🌙 PHÒNG CHỜ MA SÓI')
    .setDescription(
      `Một đêm đen tối đang chờ đợi... Hãy tập hợp dân làng!\n\n` +
        `👑 **Chủ phòng:** <@${game.hostId}>\n` +
        `🎯 **Chế độ:** Cơ bản\n` +
        `👥 **Người chơi:** ${playerCount}/${WEREWOLF_CONFIG.MAX_PLAYERS}`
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
      text: `💡 Nhấn "Tham gia" để bước vào làng, "Bắt đầu" khi đủ người (${WEREWOLF_CONFIG.MIN_PLAYERS}-${WEREWOLF_CONFIG.MAX_PLAYERS} người)`,
    });

  await interaction.message.edit({ embeds: [embed] });
}
