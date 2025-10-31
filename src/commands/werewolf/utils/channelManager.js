import { ChannelType, PermissionFlagsBits, EmbedBuilder } from 'discord.js';
import { getRoleInfo } from '../../../data/werewolf.js';
import { WEREWOLF_CONFIG } from '../config.js';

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
      name: WEREWOLF_CONFIG.CHANNEL_NAMES.DISCUSSION_TEXT,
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
      name: WEREWOLF_CONFIG.CHANNEL_NAMES.DISCUSSION_TEXT,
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
      name: 'nghĩa-địa',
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
      [
        WEREWOLF_CONFIG.ROLES.WEREWOLF,
        WEREWOLF_CONFIG.ROLES.SLEEP_WOLF,
        WEREWOLF_CONFIG.ROLES.CURSE_WOLF,
      ].includes(p.role)
    );

    const wolfDen = await guild.channels.create({
      name: WEREWOLF_CONFIG.CHANNEL_NAMES.WOLF_DEN,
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
          .setColor(WEREWOLF_CONFIG.COLORS.WOLF)
          .setTitle('HANG SÓI')
          .setDescription(
            `_"Máu nóng sôi trong huyết quản, bản năng săn mồi thức tỉnh..."_\n\n` +
              `**Đàn sói của chúng ta:**\n\n` +
              wolves
                .map((p) => `<@${p.userId}> - **${getRoleInfo(p.role)?.name}**`)
                .join('\n') +
              `\n\n**Nhiệm vụ:** Tiêu diệt tất cả dân làng!\n` +
              `**Chiến thuật:** Phối hợp chặt chẽ, ẩn mình khôn ngoan\n\n` +
              `_Làng thuộc về chúng ta. Đêm là của chúng ta._`
          )
          .setFooter({ text: 'Hãy săn mồi thông minh!' }),
      ],
    });

    // ============================================
    // TẠO KÊNH CHO CÁC VAI TRÒ ĐẶC BIỆT
    // ============================================

    // Kênh Tiên Tri
    if (rolesInGame.includes(WEREWOLF_CONFIG.ROLES.SEER)) {
      const seerPlayer = game.players.find(
        (p) => p.role === WEREWOLF_CONFIG.ROLES.SEER
      );
      const seerChannel = await guild.channels.create({
        name: WEREWOLF_CONFIG.CHANNEL_NAMES.SEER,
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
            .setColor(WEREWOLF_CONFIG.COLORS.SEER)
            .setTitle('TIÊN TRI')
            .setDescription(
              `_"Đôi mắt của bạn nhìn xuyên qua bóng tối..."_\n\n` +
                `🎭 **Vai trò:** Tiên Tri - Người thấy được sự thật\n\n` +
                `✨ **Năng lực đặc biệt:**\n` +
                `• Mỗi đêm, soi **1 người** để biết họ có phải Sói không\n` +
                `• Có thể soi lại người đã kiểm tra\n` +
                `• Thông tin từ bạn có thể cứu cả làng!\n\n` +
                `⚠️ **Lời khuyên:**\n` +
                `• Giấu kín thân phận, Sói sẽ săn lùng bạn\n` +
                `• Chia sẻ thông tin khéo léo để không bị lộ\n` +
                `• Tin vào trực giác của mình\n\n` +
                `_"Sự thật luôn ở trong tầm mắt bạn..."_`
            )
            .setFooter({ text: 'Hãy dùng năng lực khôn ngoan!' }),
        ],
      });
    }

    // Kênh Bảo Vệ
    if (rolesInGame.includes(WEREWOLF_CONFIG.ROLES.GUARD)) {
      const guardPlayer = game.players.find(
        (p) => p.role === WEREWOLF_CONFIG.ROLES.GUARD
      );
      const guardChannel = await guild.channels.create({
        name: WEREWOLF_CONFIG.CHANNEL_NAMES.GUARD,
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
            .setColor(WEREWOLF_CONFIG.COLORS.GUARD)
            .setTitle('BẢO VỆ')
            .setDescription(
              `_"Lá chắn của bạn là hy vọng cuối cùng trong đêm tối..."_\n\n` +
                `🎭 **Vai trò:** Bảo Vệ - Người giữ mạng sống\n\n` +
                `✨ **Năng lực đặc biệt:**\n` +
                `• Mỗi đêm, bảo vệ **1 người** (có thể là chính bạn)\n` +
                `• Ngăn chặn hoàn toàn cú đánh của Sói\n` +
                `• Người được bảo vệ sẽ sống sót qua đêm\n\n` +
                `⚠️ **Hạn chế:**\n` +
                `• Không bảo vệ cùng 1 người hai đêm liên tiếp\n` +
                `• Chỉ chặn Sói, không ngăn được độc dược\n\n` +
                `_"Hãy đứng canh gác và bảo vệ người vô tội..."_`
            )
            .setFooter({ text: 'Mỗi đêm là một quyết định quan trọng!' }),
        ],
      });
    }

    // Kênh Phù Thủy
    if (rolesInGame.includes(WEREWOLF_CONFIG.ROLES.WITCH)) {
      const witchPlayer = game.players.find(
        (p) => p.role === WEREWOLF_CONFIG.ROLES.WITCH
      );
      const witchChannel = await guild.channels.create({
        name: WEREWOLF_CONFIG.CHANNEL_NAMES.WITCH,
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
            .setColor(WEREWOLF_CONFIG.COLORS.WITCH)
            .setTitle('PHÙ THỦY')
            .setDescription(
              `_"Dược liệu kỳ diệu và độc tố chết người..."_\n\n` +
                `🎭 **Vai trò:** Phù Thủy - Kẻ điều khiển sinh tử\n\n` +
                `✨ **Năng lực đặc biệt:**\n` +
                `💊 **Bình Cứu** (1 lần):\n` +
                `  • Cứu người bị Sói cắn\n` +
                `  • Họ sẽ không chết trong đêm đó\n\n` +
                `☠️ **Bình Độc** (1 lần):\n` +
                `  • Giết bất kỳ ai bạn chọn\n` +
                `  • Không thể ngăn cản\n\n` +
                `⚠️ **Lưu ý:**\n` +
                `• Có thể dùng cả 2 bình trong cùng 1 đêm\n` +
                `• Không cứu được người bị nguyền rủa\n` +
                `• Mỗi bình CHỈ DÙNG 1 LẦN!\n\n` +
                `_"Quyền lực lớn, trách nhiệm cũng lớn..."_`
            )
            .setFooter({ text: 'Hãy sử dụng thật khôn ngoan!' }),
        ],
      });
    }

    // Kênh Thợ Săn
    if (rolesInGame.includes(WEREWOLF_CONFIG.ROLES.HUNTER)) {
      const hunterPlayer = game.players.find(
        (p) => p.role === WEREWOLF_CONFIG.ROLES.HUNTER
      );
      const hunterChannel = await guild.channels.create({
        name: WEREWOLF_CONFIG.CHANNEL_NAMES.HUNTER,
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
            .setColor(WEREWOLF_CONFIG.COLORS.HUNTER)
            .setTitle('THỢ SĂN')
            .setDescription(
              `_"Viên đạn cuối cùng luôn sẵn sàng..."_\n\n` +
                `🎭 **Vai trò:** Thợ Săn - Người không chết đơn độc\n\n` +
                `✨ **Năng lực đặc biệt:**\n` +
                `• Khi bạn **chết** (bị cắn hoặc treo cổ)\n` +
                `• Được **bắn 1 người** trước khi ra đi\n` +
                `• Kéo họ xuống địa ngục cùng bạn!\n\n` +
                `⚠️ **Lưu ý:**\n` +
                `• Chỉ có **20 giây** để quyết định\n` +
                `• Có thể chọn không bắn ai\n` +
                `• Hãy bắn đúng người!\n\n` +
                `_"Nếu tôi chết, tôi sẽ không chết một mình..."_`
            )
            .setFooter({ text: 'Hãy nhắm thật chuẩn khi thời khắc đến!' }),
        ],
      });
    }

    // Kênh Sói Gây Mê
    if (rolesInGame.includes(WEREWOLF_CONFIG.ROLES.SLEEP_WOLF)) {
      const sleepWolfPlayer = game.players.find(
        (p) => p.role === WEREWOLF_CONFIG.ROLES.SLEEP_WOLF
      );
      const sleepWolfChannel = await guild.channels.create({
        name: WEREWOLF_CONFIG.CHANNEL_NAMES.SLEEP_WOLF,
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
            .setColor(WEREWOLF_CONFIG.COLORS.SLEEP_WOLF)
            .setTitle('SÓI GÂY MÊ')
            .setDescription(
              `_"Làn khói mê hoặc là vũ khí của bạn..."_\n\n` +
                `🎭 **Vai trò:** Sói Gây Mê - Kẻ cắt tiếng nói\n\n` +
                `✨ **Năng lực đặc biệt:**\n` +
                `• Mỗi đêm, gây mê **1 người**\n` +
                `• Họ sẽ **mất tiếng** vào buổi sáng\n` +
                `• Không thể lên tiếng bênh vực mình\n` +
                `• Vẫn tham gia săn mồi với đàn sói\n\n` +
                `⚠️ **Hạn chế:**\n` +
                `• Không gây mê cùng 1 người hai đêm liên tiếp\n` +
                `• Có thể gây mê chính mình nếu cần\n\n` +
                `_"Im lặng đôi khi chết người hơn..."_`
            )
            .setFooter({ text: 'Hãy khiến họ câm lặng!' }),
        ],
      });
    }

    // Kênh Sói Nguyền
    if (rolesInGame.includes(WEREWOLF_CONFIG.ROLES.CURSE_WOLF)) {
      const curseWolfPlayer = game.players.find(
        (p) => p.role === WEREWOLF_CONFIG.ROLES.CURSE_WOLF
      );
      const curseWolfChannel = await guild.channels.create({
        name: WEREWOLF_CONFIG.CHANNEL_NAMES.CURSE_WOLF,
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
            .setColor(WEREWOLF_CONFIG.COLORS.CURSE)
            .setTitle('SÓI NGUYỀN')
            .setDescription(
              `_"Lời nguyền cổ xưa chảy trong huyết quản bạn..."_\n\n` +
                `🎭 **Vai trò:** Sói Nguyền - Kẻ biến người thành quái\n\n` +
                `✨ **Năng lực đặc biệt:**\n` +
                `• Có **1 LẦN NGUYỀN DUY NHẤT**\n` +
                `• Biến người bị cắn thành Sói\n` +
                `• Họ sẽ không chết, mà **gia nhập đàn sói**!\n` +
                `• Mất hết năng lực vai trò cũ\n\n` +
                `⚠️ **Lưu ý cực kỳ quan trọng:**\n` +
                `• CHỈ DÙNG 1 LẦN TRONG TOÀN BỘ GAME!\n` +
                `• Chọn đúng người, đúng thời điểm\n` +
                `• Tăng sức mạnh đàn sói\n\n` +
                `_"Hãy chọn kẻ xứng đáng... để trở thành đồng loại..."_`
            )
            .setFooter({
              text: 'Sử dụng thật khôn ngoan - bạn chỉ có 1 cơ hội!',
            }),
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
