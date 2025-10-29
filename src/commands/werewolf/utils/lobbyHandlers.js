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
        embeds: [
          new EmbedBuilder()
            .setColor('#FF0000')
            .setDescription(
              '⚠️ **Không thể tham gia!**\n\nGame không tồn tại hoặc đã bắt đầu rồi.'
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
            .setColor('#FFA500')
            .setDescription('✋ Bạn đã có mặt trong danh sách rồi!'),
        ],
        flags: [MessageFlags.Ephemeral],
      });
      return;
    }

    // Kiểm tra đã đủ 20 người chưa
    if (game.players.length >= 20) {
      await interaction.reply({
        embeds: [
          new EmbedBuilder()
            .setColor('#FF0000')
            .setDescription(
              '🚫 **Phòng đã đầy!**\n\nĐã đủ 20 người chơi. Hãy chờ ván sau nhé!'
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
          .setColor('#00FF99')
          .setDescription(
            '✅ **Chào mừng đến làng Sói!**\n\nBạn đã tham gia thành công. Hãy chuẩn bị tinh thần cho một đêm dài đầy bí ẩn...'
          ),
      ],
      flags: [MessageFlags.Ephemeral],
    });
  } catch (error) {
    console.error('❌ Lỗi handleJoinButton:', error);
    await interaction.reply({
      embeds: [
        new EmbedBuilder()
          .setColor('#FF0000')
          .setDescription('❌ Đã xảy ra lỗi khi tham gia!'),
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
            .setColor('#FF0000')
            .setDescription(
              '⚠️ **Không thể rời!**\n\nGame không tồn tại hoặc đã bắt đầu rồi.'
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
            .setColor('#FFA500')
            .setDescription('❓ Bạn chưa tham gia phòng này mà!'),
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
          .setColor('#808080')
          .setDescription('👋 Bạn đã rời khỏi làng. Hẹn gặp lại!'),
      ],
      flags: [MessageFlags.Ephemeral],
    });
  } catch (error) {
    console.error('❌ Lỗi handleLeaveButton:', error);
    await interaction.reply({
      embeds: [
        new EmbedBuilder()
          .setColor('#FF0000')
          .setDescription('❌ Đã xảy ra lỗi khi rời phòng!'),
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
        content: 'Game không tồn tại hoặc đã bắt đầu!',
        flags: [MessageFlags.Ephemeral],
      });
      return;
    }

    // Validation 1: Chỉ host mới bắt đầu được
    if (game.hostId !== userId) {
      await interaction.reply({
        embeds: [
          new EmbedBuilder()
            .setColor('#FF0000')
            .setDescription('🚫 Chỉ chủ phòng mới có quyền bắt đầu trò chơi!'),
        ],
        flags: [MessageFlags.Ephemeral],
      });
      return;
    }

    // Validation 2: Kiểm tra số người (5-20)
    const playerCount = game.players.length;
    if (playerCount < 5) {
      await interaction.reply({
        embeds: [
          new EmbedBuilder()
            .setColor('#FF0000')
            .setDescription(
              `⚠️ **Chưa đủ người chơi!**\n\nCần tối thiểu **5 người** để bắt đầu.\nHiện tại: **${playerCount} người**`
            ),
        ],
        flags: [MessageFlags.Ephemeral],
      });
      return;
    }

    if (playerCount > 20) {
      await interaction.reply({
        embeds: [
          new EmbedBuilder()
            .setColor('#FF0000')
            .setDescription(
              `🚫 **Quá nhiều người chơi!**\n\nTối đa **20 người**.\nHiện tại: **${playerCount} người**`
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
          .setColor('#FFD700')
          .setDescription(
            '⏳ **Đang chuẩn bị trò chơi...**\n\n' +
              '🎭 Đang phân phát vai trò bí mật...\n' +
              '🏠 Đang tạo các kênh riêng tư...\n\n' +
              '_Vui lòng chờ 10 giây..._'
          ),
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
          .setColor('#9B59B6')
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
    }, 2000);
  } catch (error) {
    console.error('❌ Lỗi handleStartButton:', error);

    if (!interaction.replied) {
      await interaction.reply({
        embeds: [
          new EmbedBuilder()
            .setColor('#FF0000')
            .setDescription(
              '❌ **Đã xảy ra lỗi!**\n\nKhông thể bắt đầu game. Vui lòng thử lại sau.'
            ),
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
            .setColor('#FF0000')
            .setDescription(
              '⚠️ **Không thể hủy!**\n\nGame không tồn tại hoặc đã bắt đầu rồi.'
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
            .setColor('#FF0000')
            .setDescription('🚫 Chỉ chủ phòng mới có quyền hủy game!'),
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
          .setColor('#808080')
          .setTitle('🚫 Phòng Chơi Đã Hủy')
          .setDescription(
            'Chủ phòng đã quyết định hủy trò chơi.\n\n_Hãy tạo phòng mới bằng lệnh `m.wwstart`_'
          ),
      ],
      components: [],
    });

    await interaction.reply({
      embeds: [
        new EmbedBuilder()
          .setColor('#00FF99')
          .setDescription('✅ Đã hủy phòng chơi thành công!'),
      ],
      flags: [MessageFlags.Ephemeral],
    });
  } catch (error) {
    console.error('❌ Lỗi handleCancelButton:', error);
    await interaction.reply({
      embeds: [
        new EmbedBuilder()
          .setColor('#FF0000')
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
        `👑 **Chủ phòng:** <@${game.hostId}>\n` +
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

  await interaction.message.edit({ embeds: [embed] });
}
