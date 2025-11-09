import { hasAdministratorPermission } from '../../../utils/checkPermissions.js';
import {
  createErrorEmbed,
  createSuccessEmbed,
  createInfoEmbed
} from '../../../utils/createEmbed.js';
import { COIN_MESSAGES } from '../../../messages/coin.js';
import { COIN_CONFIG } from '../../../config/coin.js';
import { updateExcludedItems } from '../../utils/getCoinConfig.js';

export default {
  name: 'coinspecial',
  aliases: ['cspecial', 'specialchannels'],
  description: 'Quản lý kênh đặc biệt nhận bonus coin (Admin only)',

  async execute(message, args) {
    try {
      // Check permission
      if (!hasAdministratorPermission(message.member)) {
        const embed = createErrorEmbed(COIN_MESSAGES.ERRORS.PERMISSION_DENIED);
        return message.reply({ embeds: [embed] });
      }

      const subcommand = args[0]?.toLowerCase();
      const guildId = message.guild.id;

      if (!subcommand || subcommand === 'help') {
        const embed = createErrorEmbed({
          title: 'CÚ PHÁP SAI',
          description:
            '**Cách dùng:**\n' +
            '• `.coinspecial add <channel>` — Thêm kênh đặc biệt\n' +
            '• `.coinspecial remove <channel>` — Xóa kênh đặc biệt\n' +
            '• `.coinspecial list` — Xem danh sách kênh đặc biệt\n\n' +
            '**Ví dụ:**\n' +
            '• `.coinspecial add #special-chat`\n' +
            '• `.coinspecial remove #special-chat`\n' +
            '• `.coinspecial list`'
        });
        return message.reply({ embeds: [embed] });
      }

      // Handle different subcommands
      switch (subcommand) {
        case 'list':
          await handleList(message, guildId);
          break;

        case 'add':
          await handleAdd(message, args.slice(1), guildId);
          break;

        case 'remove':
          await handleRemove(message, args.slice(1), guildId);
          break;

        default: {
          const embed = createErrorEmbed({
            title: 'CÚ PHÁP SAI',
            description: 'Subcommand không hợp lệ. Dùng `.coinspecial help` để xem hướng dẫn.'
          });
          await message.reply({ embeds: [embed] });
        }
      }
    } catch (error) {
      console.error('❌ Lỗi lệnh coinspecial:', error);
      const errorEmbed = createErrorEmbed({
        title: COIN_MESSAGES.ERRORS.UNKNOWN_ERROR.title,
        description: COIN_MESSAGES.ERRORS.UNKNOWN_ERROR.description
      });
      await message.reply({ embeds: [errorEmbed] });
    }
  }
};

/**
 * Handle list subcommand - show special channels
 */
async function handleList(message, guildId) {
  try {
    const { getCoinConfig } = await import('../../../commands/coin/utils/getCoinConfig.js');
    const config = await getCoinConfig(guildId);

    const specialChannelIds = config?.specialChannelIds || [];

    let description;
    if (specialChannelIds.length > 0) {
      description = `Các kênh đặc biệt nhận **${COIN_CONFIG.SPECIAL_CHANNEL_BONUS} coin** mỗi lần chat:\n${specialChannelIds.map(id => `<#${id}>`).join(', ')}`;
    } else {
      description = 'Không có kênh đặc biệt nào được thiết lập.';
    }

    const embed = createInfoEmbed({
      title: 'KÊNH ĐẶC BIỆT NHẬN BONUS COIN',
      description: description
    });

    await message.reply({ embeds: [embed] });
  } catch (error) {
    console.error('❌ Lỗi handleList coinspecial:', error);
    throw error;
  }
}

/**
 * Handle add subcommand - add special channel
 */
async function handleAdd(message, args, guildId) {
  try {
    if (!args || args.length === 0) {
      const embed = createErrorEmbed({
        title: 'THIẾU THÔNG TIN',
        description: 'Vui lòng mention kênh cần thêm.\n**Ví dụ:** `.coinspecial add #special-chat`'
      });
      return message.reply({ embeds: [embed] });
    }

    // Parse channel mentions
    const channelIds = [];
    const mentionedChannels = message.mentions.channels;

    if (mentionedChannels.size > 0) {
      mentionedChannels.forEach(channel => {
        if (channel.type === 0) {
          // TEXT CHANNEL
          channelIds.push(channel.id);
        }
      });
    }

    if (channelIds.length === 0) {
      const embed = createErrorEmbed({
        title: 'KHÔNG TÌM THẤY KÊNH',
        description: 'Vui lòng mention kênh hợp lệ.\n**Ví dụ:** `.coinspecial add #special-chat`'
      });
      return message.reply({ embeds: [embed] });
    }

    // Add channels
    await updateExcludedItems(guildId, 'specialChannelIds', channelIds, 'add');

    const channelNames = channelIds.map(id => `<#${id}>`).join(', ');
    const embed = createSuccessEmbed({
      title: 'THÊM KÊNH ĐẶC BIỆT THÀNH CÔNG',
      description: `Đã thêm ${channelNames} vào danh sách kênh đặc biệt.\n\nNgười dùng sẽ nhận **${COIN_CONFIG.SPECIAL_CHANNEL_BONUS} coin** mỗi lần chat trong kênh này.`
    });

    await message.reply({ embeds: [embed] });
  } catch (error) {
    console.error('❌ Lỗi handleAdd coinspecial:', error);
    throw error;
  }
}

/**
 * Handle remove subcommand - remove special channel
 */
async function handleRemove(message, args, guildId) {
  try {
    if (!args || args.length === 0) {
      const embed = createErrorEmbed({
        title: 'THIẾU THÔNG TIN',
        description:
          'Vui lòng mention kênh cần xóa.\n**Ví dụ:** `.coinspecial remove #special-chat`'
      });
      return message.reply({ embeds: [embed] });
    }

    // Parse channel mentions
    const channelIds = [];
    const mentionedChannels = message.mentions.channels;

    if (mentionedChannels.size > 0) {
      mentionedChannels.forEach(channel => {
        if (channel.type === 0) {
          // TEXT CHANNEL
          channelIds.push(channel.id);
        }
      });
    }

    if (channelIds.length === 0) {
      const embed = createErrorEmbed({
        title: 'KHÔNG TÌM THẤY KÊNH',
        description: 'Vui lòng mention kênh hợp lệ.\n**Ví dụ:** `.coinspecial remove #special-chat`'
      });
      return message.reply({ embeds: [embed] });
    }

    // Remove channels
    await updateExcludedItems(guildId, 'specialChannelIds', channelIds, 'remove');

    const channelNames = channelIds.map(id => `<#${id}>`).join(', ');
    const embed = createSuccessEmbed({
      title: 'XÓA KÊNH ĐẶC BIỆT THÀNH CÔNG',
      description: `Đã xóa ${channelNames} khỏi danh sách kênh đặc biệt.\n\nNgười dùng sẽ nhận coin random như bình thường trong kênh này.`
    });

    await message.reply({ embeds: [embed] });
  } catch (error) {
    console.error('❌ Lỗi handleRemove coinspecial:', error);
    throw error;
  }
}
