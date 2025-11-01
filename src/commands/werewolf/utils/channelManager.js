import { ChannelType, PermissionFlagsBits } from 'discord.js';
import { getRoleInfo } from '../../../database/data/werewolf.js';
import { createInfoEmbed } from '../../../utils/createEmbed.js';
import { WEREWOLF_CONFIG } from '../../../config/werewolf.js';
import { WEREWOLF_MESSAGES } from '../../../messages/werewolf.js';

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
        createInfoEmbed({
          title: WEREWOLF_MESSAGES.CHANNEL_MANAGER.WOLF_DEN.TITLE,
          description: WEREWOLF_MESSAGES.CHANNEL_MANAGER.WOLF_DEN.DESCRIPTION(
            wolves,
            getRoleInfo
          ),
          footer: { text: WEREWOLF_MESSAGES.CHANNEL_MANAGER.WOLF_DEN.FOOTER },
        }),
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
          createInfoEmbed({
            title: WEREWOLF_MESSAGES.CHANNEL_MANAGER.SEER_CHANNEL.TITLE,
            description:
              WEREWOLF_MESSAGES.CHANNEL_MANAGER.SEER_CHANNEL.DESCRIPTION,
          }),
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
          createInfoEmbed({
            title: WEREWOLF_MESSAGES.CHANNEL_MANAGER.GUARD_CHANNEL.TITLE,
            description:
              WEREWOLF_MESSAGES.CHANNEL_MANAGER.GUARD_CHANNEL.DESCRIPTION,
          }),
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
          createInfoEmbed({
            title: WEREWOLF_MESSAGES.CHANNEL_MANAGER.WITCH_CHANNEL.TITLE,
            description:
              WEREWOLF_MESSAGES.CHANNEL_MANAGER.WITCH_CHANNEL.DESCRIPTION,
          }),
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
          createInfoEmbed({
            title: WEREWOLF_MESSAGES.CHANNEL_MANAGER.HUNTER_CHANNEL.TITLE,
            description:
              WEREWOLF_MESSAGES.CHANNEL_MANAGER.HUNTER_CHANNEL.DESCRIPTION,
          }),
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
          createInfoEmbed({
            title: WEREWOLF_MESSAGES.CHANNEL_MANAGER.SLEEP_WOLF_CHANNEL.TITLE,
            description:
              WEREWOLF_MESSAGES.CHANNEL_MANAGER.SLEEP_WOLF_CHANNEL.DESCRIPTION,
          }),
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
          createInfoEmbed({
            title: WEREWOLF_MESSAGES.CHANNEL_MANAGER.CURSE_WOLF_CHANNEL.TITLE,
            description:
              WEREWOLF_MESSAGES.CHANNEL_MANAGER.CURSE_WOLF_CHANNEL.DESCRIPTION,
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
