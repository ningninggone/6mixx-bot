import { EmbedBuilder, MessageFlags } from 'discord.js';
import { WerewolfGame } from '../../../database/models/WerewolfGame.js';
import { formatRoleList, assignRoles } from '../../../data/werewolf.js';
import { createGameChannels } from './channelManager.js';
import { startNightPhase } from './gameLoop.js';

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
        content: '❌ Game không tồn tại hoặc đã bắt đầu!',
        flags: [MessageFlags.Ephemeral],
      });
      return;
    }

    // Kiểm tra đã tham gia chưa
    const alreadyJoined = game.players.some((p) => p.userId === userId);
    if (alreadyJoined) {
      await interaction.reply({
        content: '⚠️ Bạn đã tham gia rồi!',
        flags: [MessageFlags.Ephemeral],
      });
      return;
    }

    // Kiểm tra đã đủ 20 người chưa
    if (game.players.length >= 20) {
      await interaction.reply({
        content: '❌ Phòng đã đầy (tối đa 20 người)!',
        flags: [MessageFlags.Ephemeral],
      });
      return;
    }

    // Thêm player vào game
    game.players.push({
      userId,
      username,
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
      content: '✅ Bạn đã tham gia phòng!',
      flags: [MessageFlags.Ephemeral],
    });
  } catch (error) {
    console.error('❌ Lỗi handleJoinButton:', error);
    await interaction.reply({
      content: '❌ Có lỗi xảy ra!',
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
        content: '❌ Game không tồn tại hoặc đã bắt đầu!',
        flags: [MessageFlags.Ephemeral],
      });
      return;
    }

    // Kiểm tra có trong phòng không
    const playerIndex = game.players.findIndex((p) => p.userId === userId);
    if (playerIndex === -1) {
      await interaction.reply({
        content: '⚠️ Bạn chưa tham gia phòng!',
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
      content: '✅ Bạn đã rời phòng!',
      flags: [MessageFlags.Ephemeral],
    });
  } catch (error) {
    console.error('❌ Lỗi handleLeaveButton:', error);
    await interaction.reply({
      content: '❌ Có lỗi xảy ra!',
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
        content: '❌ Game không tồn tại hoặc đã bắt đầu!',
        flags: [MessageFlags.Ephemeral],
      });
      return;
    }

    // Validation 1: Chỉ host mới bắt đầu được
    if (game.hostId !== userId) {
      await interaction.reply({
        content: '❌ Chỉ chủ phòng mới có thể bắt đầu game!',
        flags: [MessageFlags.Ephemeral],
      });
      return;
    }

    // Validation 2: Kiểm tra số người (5-20)
    const playerCount = game.players.length;
    if (playerCount < 5) {
      await interaction.reply({
        content: `❌ Cần tối thiểu 5 người để chơi! (Hiện tại: ${playerCount})`,
        flags: [MessageFlags.Ephemeral],
      });
      return;
    }

    if (playerCount > 20) {
      await interaction.reply({
        content: `❌ Tối đa 20 người! (Hiện tại: ${playerCount})`,
        flags: [MessageFlags.Ephemeral],
      });
      return;
    }

    // Reply ngay để tránh timeout
    await interaction.reply({
      content: '⏳ Vui lòng đợi 10s để trò chơi được thiết lập hoàn tất...',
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
          .setColor('#00FF99')
          .setDescription('✅ **Trò chơi đã bắt đầu!**'),
      ],
    });

    // Disable lobby buttons
    await interaction.message.edit({ components: [] });

    // Bắt đầu night phase
    setTimeout(() => {
      startNightPhase(client, game);
    }, 2000);
  } catch (error) {
    console.error('❌ Lỗi handleStartButton:', error);

    if (!interaction.replied) {
      await interaction.reply({
        content: '❌ Có lỗi xảy ra khi bắt đầu game!',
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
        content: '❌ Game không tồn tại hoặc đã bắt đầu!',
        flags: [MessageFlags.Ephemeral],
      });
      return;
    }

    // Chỉ host mới hủy được
    if (game.hostId !== userId) {
      await interaction.reply({
        content: '❌ Chỉ chủ phòng mới có thể hủy game!',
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
          .setColor('#FF0000')
          .setDescription('❌ **Phòng chơi đã bị hủy bởi chủ phòng**'),
      ],
      components: [],
    });

    await interaction.reply({
      content: '✅ Đã hủy phòng chơi!',
      flags: [MessageFlags.Ephemeral],
    });
  } catch (error) {
    console.error('❌ Lỗi handleCancelButton:', error);
    await interaction.reply({
      content: '❌ Có lỗi xảy ra!',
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
  let roleList = 'Chưa đủ người chơi (tối thiểu 5 người)';
  if (playerCount >= 5 && playerCount <= 20) {
    roleList = formatRoleList(playerCount);
  } else if (playerCount > 20) {
    roleList = 'Quá nhiều người chơi (tối đa 20 người)';
  }

  const embed = new EmbedBuilder()
    .setColor('#9B59B6')
    .setTitle('🐺 Phòng chờ Ma Sói')
    .setDescription(
      `**Chủ phòng:** <@${game.hostId}>\n` +
        `**Chế độ:** Cơ bản\n` +
        `**Số người chơi:** ${playerCount}/20`
    )
    .addFields(
      {
        name: '👥 Danh sách người chơi',
        value: playerList,
        inline: false,
      },
      {
        name: '🎭 Danh sách vai trò',
        value: roleList,
        inline: false,
      },
      {
        name: '⚙️ Cài đặt',
        value:
          `⏱️ Thời gian thảo luận: **${game.settings.discussionTime}s**\n` +
          `🗳️ Thời gian bỏ phiếu: **${game.settings.votingTime}s**`,
        inline: false,
      }
    )
    .setFooter({ text: 'Nhấn "Tham gia" để tham gia phòng' });

  await interaction.message.edit({ embeds: [embed] });
}
