import { ChannelType, PermissionFlagsBits, EmbedBuilder } from 'discord.js';
import { getRoleInfo } from '../../../data/werewolf.js';

/**
 * Tạo tất cả channels cho game Ma Sói
 * @param {Guild} guild - Discord guild
 * @param {WerewolfGame} game - Game object
 * @returns {Object} Object chứa channel IDs
 */
export async function createGameChannels(guild, game) {
  const categoryId = game.categoryId;
  const channels = {};

  try {
    const rolesInGame = game.players.map((p) => p.role);

    // ============================================
    // TẠO KÊNH THẢO LUẬN (Text + Voice)
    // ============================================
    const discussionText = await guild.channels.create({
      name: '💬・thảo-luận',
      type: ChannelType.GuildText,
      parent: categoryId,
      permissionOverwrites: [
        {
          id: guild.id, // @everyone
          deny: [PermissionFlagsBits.ViewChannel],
        },
        ...game.players.map((p) => ({
          id: p.userId,
          allow: [PermissionFlagsBits.ViewChannel],
          deny: [PermissionFlagsBits.SendMessages], // Ban đầu mute
        })),
      ],
    });

    const discussionVoice = await guild.channels.create({
      name: '🔊・thảo-luận',
      type: ChannelType.GuildVoice,
      parent: categoryId,
      permissionOverwrites: [
        {
          id: guild.id,
          deny: [PermissionFlagsBits.ViewChannel],
        },
        ...game.players.map((p) => ({
          id: p.userId,
          allow: [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.Connect],
          deny: [PermissionFlagsBits.Speak], // Ban đầu mute voice
        })),
      ],
    });

    channels.discussionText = discussionText.id;
    channels.discussionVoice = discussionVoice.id;

    // ============================================
    // TẠO KÊNH NGHĨA ĐỊA
    // ============================================
    const graveyard = await guild.channels.create({
      name: '⚰️・nghĩa-địa',
      type: ChannelType.GuildText,
      parent: categoryId,
      permissionOverwrites: [
        {
          id: guild.id,
          deny: [PermissionFlagsBits.ViewChannel],
        },
        // Chưa ai chết nên chưa có quyền xem
      ],
    });

    channels.graveyard = graveyard.id;

    // ============================================
    // TẠO KÊNH HANG SÓI
    // ============================================
    const wolves = game.players.filter((p) =>
      ['werewolf', 'sleep_wolf', 'curse_wolf'].includes(p.role)
    );

    const wolfDen = await guild.channels.create({
      name: '🐺・hang-sói',
      type: ChannelType.GuildText,
      parent: categoryId,
      permissionOverwrites: [
        {
          id: guild.id,
          deny: [PermissionFlagsBits.ViewChannel],
        },
        ...wolves.map((p) => ({
          id: p.userId,
          allow: [
            PermissionFlagsBits.ViewChannel,
            PermissionFlagsBits.SendMessages,
          ],
        })),
      ],
    });

    channels.wolfDen = wolfDen.id;

    // Gửi thông báo vào hang sói
    await wolfDen.send({
      embeds: [
        new EmbedBuilder()
          .setColor('#8B0000')
          .setTitle('🐺 Hang Sói')
          .setDescription(
            `**Các thành viên trong đàn sói:**\n\n` +
              wolves
                .map(
                  (p) =>
                    `<@${p.userId}> - ${getRoleInfo(p.role)?.emoji} ${
                      getRoleInfo(p.role)?.name
                    }`
                )
                .join('\n') +
              '\n\n**Nhiệm vụ:** Tiêu diệt tất cả dân làng!'
          ),
      ],
    });

    // ============================================
    // TẠO KÊNH CHO CÁC VAI TRÒ ĐẶC BIỆT
    // ============================================

    // Kênh Tiên Tri
    if (rolesInGame.includes('seer')) {
      const seerPlayer = game.players.find((p) => p.role === 'seer');
      const seerChannel = await guild.channels.create({
        name: '🔮・tiên-tri',
        type: ChannelType.GuildText,
        parent: categoryId,
        permissionOverwrites: [
          {
            id: guild.id,
            deny: [PermissionFlagsBits.ViewChannel],
          },
          {
            id: seerPlayer.userId,
            allow: [
              PermissionFlagsBits.ViewChannel,
              PermissionFlagsBits.SendMessages,
            ],
          },
        ],
      });

      channels.seer = seerChannel.id;

      await seerChannel.send({
        content: `<@${seerPlayer.userId}>`,
        embeds: [
          new EmbedBuilder()
            .setColor('#9B59B6')
            .setTitle('🔮 Tiên Tri')
            .setDescription(
              `**Vai trò của bạn:** Tiên Tri\n\n` +
                `**Nhiệm vụ:** Mỗi đêm bạn có thể soi 1 người để biết họ có phải là Sói hay không.\n\n` +
                `**Lưu ý:**\n` +
                `• Bạn có thể soi lại người đã soi trước đó\n` +
                `• Thông tin bạn nhận được rất quan trọng cho dân làng!`
            ),
        ],
      });
    }

    // Kênh Bảo Vệ
    if (rolesInGame.includes('guard')) {
      const guardPlayer = game.players.find((p) => p.role === 'guard');
      const guardChannel = await guild.channels.create({
        name: '🛡️・bảo-vệ',
        type: ChannelType.GuildText,
        parent: categoryId,
        permissionOverwrites: [
          {
            id: guild.id,
            deny: [PermissionFlagsBits.ViewChannel],
          },
          {
            id: guardPlayer.userId,
            allow: [
              PermissionFlagsBits.ViewChannel,
              PermissionFlagsBits.SendMessages,
            ],
          },
        ],
      });

      channels.guard = guardChannel.id;

      await guardChannel.send({
        content: `<@${guardPlayer.userId}>`,
        embeds: [
          new EmbedBuilder()
            .setColor('#3498DB')
            .setTitle('🛡️ Bảo Vệ')
            .setDescription(
              `**Vai trò của bạn:** Bảo Vệ\n\n` +
                `**Nhiệm vụ:** Mỗi đêm bạn có thể bảo vệ 1 người (kể cả chính mình) khỏi sói cắn.\n\n` +
                `**Lưu ý:**\n` +
                `• Không thể bảo vệ cùng 1 người 2 đêm liên tiếp\n` +
                `• Chỉ bảo vệ được khỏi sói cắn, không bảo vệ được khỏi bình độc`
            ),
        ],
      });
    }

    // Kênh Phù Thủy
    if (rolesInGame.includes('witch')) {
      const witchPlayer = game.players.find((p) => p.role === 'witch');
      const witchChannel = await guild.channels.create({
        name: '🧙・phù-thủy',
        type: ChannelType.GuildText,
        parent: categoryId,
        permissionOverwrites: [
          {
            id: guild.id,
            deny: [PermissionFlagsBits.ViewChannel],
          },
          {
            id: witchPlayer.userId,
            allow: [
              PermissionFlagsBits.ViewChannel,
              PermissionFlagsBits.SendMessages,
            ],
          },
        ],
      });

      channels.witch = witchChannel.id;

      await witchChannel.send({
        content: `<@${witchPlayer.userId}>`,
        embeds: [
          new EmbedBuilder()
            .setColor('#E91E63')
            .setTitle('🧙 Phù Thủy')
            .setDescription(
              `**Vai trò của bạn:** Phù Thủy\n\n` +
                `**Nhiệm vụ:** Bạn có 2 bình thuốc:\n` +
                `• 🧪 **Bình cứu:** Cứu người bị sói cắn (dùng 1 lần)\n` +
                `• ☠️ **Bình độc:** Giết 1 người (dùng 1 lần)\n\n` +
                `**Lưu ý:**\n` +
                `• Không thể cứu người bị sói nguyền\n` +
                `• Có thể dùng cả 2 bình trong cùng 1 đêm`
            ),
        ],
      });
    }

    // Kênh Thợ Săn
    if (rolesInGame.includes('hunter')) {
      const hunterPlayer = game.players.find((p) => p.role === 'hunter');
      const hunterChannel = await guild.channels.create({
        name: '🏹・thợ-săn',
        type: ChannelType.GuildText,
        parent: categoryId,
        permissionOverwrites: [
          {
            id: guild.id,
            deny: [PermissionFlagsBits.ViewChannel],
          },
          {
            id: hunterPlayer.userId,
            allow: [
              PermissionFlagsBits.ViewChannel,
              PermissionFlagsBits.SendMessages,
            ],
          },
        ],
      });

      channels.hunter = hunterChannel.id;

      await hunterChannel.send({
        content: `<@${hunterPlayer.userId}>`,
        embeds: [
          new EmbedBuilder()
            .setColor('#8B4513')
            .setTitle('🏹 Thợ Săn')
            .setDescription(
              `**Vai trò của bạn:** Thợ Săn\n\n` +
                `**Nhiệm vụ:** Khi bạn chết (bị sói cắn hoặc treo cổ), bạn có thể bắn 1 người.\n\n` +
                `**Lưu ý:**\n` +
                `• Bạn có 20 giây để quyết định bắn ai\n` +
                `• Có thể chọn không bắn ai`
            ),
        ],
      });
    }

    // Kênh Sói Gây Mê
    if (rolesInGame.includes('sleep_wolf')) {
      const sleepWolfPlayer = game.players.find((p) => p.role === 'sleep_wolf');
      const sleepWolfChannel = await guild.channels.create({
        name: '😴・sói-gây-mê',
        type: ChannelType.GuildText,
        parent: categoryId,
        permissionOverwrites: [
          {
            id: guild.id,
            deny: [PermissionFlagsBits.ViewChannel],
          },
          {
            id: sleepWolfPlayer.userId,
            allow: [
              PermissionFlagsBits.ViewChannel,
              PermissionFlagsBits.SendMessages,
            ],
          },
        ],
      });

      channels.sleepWolf = sleepWolfChannel.id;

      await sleepWolfChannel.send({
        content: `<@${sleepWolfPlayer.userId}>`,
        embeds: [
          new EmbedBuilder()
            .setColor('#4B0082')
            .setTitle('😴 Sói Gây Mê')
            .setDescription(
              `**Vai trò của bạn:** Sói Gây Mê\n\n` +
                `**Nhiệm vụ:** Mỗi đêm bạn có thể gây mê 1 người (kể cả chính mình). Người bị gây mê sẽ không nói được vào sáng hôm sau.\n\n` +
                `**Lưu ý:**\n` +
                `• Không thể gây mê cùng 1 người 2 đêm liên tiếp\n` +
                `• Bạn vẫn là thành viên đàn sói và tham gia giết người`
            ),
        ],
      });
    }

    // Kênh Sói Nguyền
    if (rolesInGame.includes('curse_wolf')) {
      const curseWolfPlayer = game.players.find((p) => p.role === 'curse_wolf');
      const curseWolfChannel = await guild.channels.create({
        name: '🌙・sói-nguyền',
        type: ChannelType.GuildText,
        parent: categoryId,
        permissionOverwrites: [
          {
            id: guild.id,
            deny: [PermissionFlagsBits.ViewChannel],
          },
          {
            id: curseWolfPlayer.userId,
            allow: [
              PermissionFlagsBits.ViewChannel,
              PermissionFlagsBits.SendMessages,
            ],
          },
        ],
      });

      channels.curseWolf = curseWolfChannel.id;

      await curseWolfChannel.send({
        content: `<@${curseWolfPlayer.userId}>`,
        embeds: [
          new EmbedBuilder()
            .setColor('#1C1C1C')
            .setTitle('🌙 Sói Nguyền')
            .setDescription(
              `**Vai trò của bạn:** Sói Nguyền\n\n` +
                `**Nhiệm vụ:** Bạn có **1 lần nguyền duy nhất** để biến người bị sói cắn thành sói.\n\n` +
                `**Lưu ý:**\n` +
                `• Người bị nguyền sẽ mất hết chức năng của vai trò cũ\n` +
                `• Người bị nguyền sẽ không chết\n` +
                `• Hãy sử dụng khôn ngoan vì chỉ có 1 lần duy nhất!`
            ),
        ],
      });
    }

    return channels;
  } catch (error) {
    console.error('❌ Lỗi khi tạo channels:', error);
    throw error;
  }
}

/**
 * Xóa tất cả channels của game
 * @param {Guild} guild - Discord guild
 * @param {Object} channelIds - Object chứa channel IDs
 */
export async function deleteGameChannels(guild, channelIds) {
  try {
    const ids = Object.values(channelIds).filter((id) => id);

    for (const channelId of ids) {
      const channel = await guild.channels.fetch(channelId).catch(() => null);
      if (channel) {
        await channel.delete().catch(() => {});
      }
    }
  } catch (error) {
    console.error('❌ Lỗi khi xóa channels:', error);
  }
}
