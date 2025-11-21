import { ActionRowBuilder, ButtonBuilder, ButtonStyle, MessageFlags } from 'discord.js';
import {
  createInfoEmbed,
  createErrorEmbed,
  createSuccessEmbed
} from '../../../utils/createEmbed.js';
import { User } from '../../../database/models/User.js';
import { getVipLevelsForDisplay } from '../../../database/data/vip.js';
import { COIN_CONFIG } from '../utils/config.js';
import { logger } from '../../../utils/logger.js';

/**
 * Main VIP command execution
 */
async function executeVip(message) {
  try {
    const userId = message.author.id;

    // Get user's current VIP level
    const userData = await User.findOne({ userId }).select('vipLevel coins').lean();
    const currentVipLevel = userData?.vipLevel ?? 0;

    // Get VIP levels for display (including current)
    const vipLevelsToShow = getVipLevelsForDisplay(currentVipLevel);

    if (vipLevelsToShow.length === 0) {
      // Max VIP level reached
      const embed = createInfoEmbed({
        title: '🏆 VIP Tối Đa',
        description: `Chúc mừng! Bạn đã đạt cấp VIP cao nhất (${currentVipLevel}).`,
        color: '#FFD700'
      });
      return message.reply({ embeds: [embed] });
    }

    // Pagination logic - 5 VIPs per page like shop
    const itemsPerPage = 5;
    const totalPages = Math.ceil(vipLevelsToShow.length / itemsPerPage);
    const currentPage = 1; // Start with page 1

    // Get VIPs for current page
    const startIndex = (currentPage - 1) * itemsPerPage;
    const endIndex = startIndex + itemsPerPage;
    const currentPageVips = vipLevelsToShow.slice(startIndex, endIndex);

    // Create embed showing available upgrades for current page
    const fields = currentPageVips.map(vip => ({
      name: `VIP ${vip.level}${vip.level === currentVipLevel ? ' (Hiện tại)' : ''}`,
      value:
        `• Phí nâng cấp: **${vip.costUpgrade.toLocaleString()}** ${COIN_CONFIG.EMOJI_MIXX_COIN}\n` +
        `• Khả năng nhận ${COIN_CONFIG.EMOJI_MIXX_COIN}: **${vip.multiplier}x**\n` +
        `• Hạn mức chuyển tiền mỗi ngày: **${vip.dailyTransferLimit.toLocaleString()}** ${COIN_CONFIG.EMOJI_MIXX_COIN}\n` +
        `• Phí chuyển: **${(vip.transferFee * 100).toFixed(1)}%**\n` +
        `• Thu nhập hàng ngày: **${vip.dailyReward.toLocaleString()}** ${COIN_CONFIG.EMOJI_MIXX_COIN}`,
      inline: false
    }));

    const embed = createInfoEmbed({
      title: '🏆 Hệ thống VIP của VNMIXX',
      description: `Bạn hãy nâng cấp lên các VIP cao hơn để nhận những quyền lợi riêng của VIP đó\n\n**VIP hiện tại của bạn: ${currentVipLevel}**`,
      fields: fields,
      footer: {
        text: `Trang ${currentPage}/${totalPages}`
      },
      color: '#FFD700'
    });

    // Create navigation buttons and upgrade button
    const components = [];

    if (totalPages > 1) {
      const navigationButtons = createVipNavigationButtons(currentPage, totalPages, userId);
      components.push(navigationButtons);
    }

    // Create upgrade button row (only if not max level)
    if (vipLevelsToShow.length > 1) {
      const upgradeButton = new ButtonBuilder()
        .setCustomId(`vip_upgrade_${userId}`)
        .setLabel('Nâng cấp')
        .setStyle(ButtonStyle.Primary)
        .setEmoji('⬆️');

      const upgradeRow = new ActionRowBuilder().addComponents(upgradeButton);
      components.push(upgradeRow);
    }

    // Create upgrade button row
    const upgradeButton = new ButtonBuilder()
      .setCustomId(`vip_upgrade_${userId}`)
      .setLabel('Nâng cấp')
      .setStyle(ButtonStyle.Primary)
      .setEmoji('⬆️');

    const upgradeRow = new ActionRowBuilder().addComponents(upgradeButton);
    components.push(upgradeRow);

    await message.reply({
      embeds: [embed],
      components: components
    });

    logger.info(`VIP command executed for user ${userId} (current VIP: ${currentVipLevel})`, {
      module: 'VipCommand',
      function: 'executeVip'
    });
  } catch (error) {
    logger.error('VIP command error', error, {
      module: 'VipCommand',
      function: 'executeVip',
      user: message.author?.id
    });

    const embed = createErrorEmbed({
      title: '❌ Lỗi hệ thống',
      description: 'Có lỗi xảy ra khi tải thông tin VIP!'
    });

    await message.reply({ embeds: [embed] });
  }
}

/**
 * Handle VIP upgrade confirmation
 */
async function handleVipUpgradeConfirmation(interaction, selectedVipLevel, userId) {
  try {
    const userData = await User.findOne({ userId }).select('vipLevel coins').lean();
    const currentVipLevel = userData?.vipLevel ?? 0;
    const currentCoins = userData?.coins || 0;

    const { getNextVipLevel } = await import('../../../database/data/vip.js');
    const targetVip = getNextVipLevel(currentVipLevel);

    if (!targetVip || targetVip.level !== parseInt(selectedVipLevel)) {
      const embed = createErrorEmbed({
        title: '❌ Lỗi',
        description: 'Cấp VIP không hợp lệ!'
      });
      return interaction.followUp({ embeds: [embed], flags: MessageFlags.Ephemeral });
    }

    if (currentCoins < targetVip.costUpgrade) {
      const embed = createErrorEmbed({
        title: '❌ Không đủ coin',
        description: `Bạn cần **${targetVip.costUpgrade.toLocaleString()}** ${COIN_CONFIG.EMOJI_MIXX_COIN} để nâng cấp lên VIP ${targetVip.level}.\n\nSố dư hiện tại: **${currentCoins.toLocaleString()}** ${COIN_CONFIG.EMOJI_MIXX_COIN}`
      });
      return interaction.followUp({ embeds: [embed], flags: MessageFlags.Ephemeral });
    }

    // Create confirmation embed
    const confirmEmbed = createInfoEmbed({
      title: 'Xác nhận nâng cấp VIP',
      description: `Bạn có muốn dùng **${targetVip.costUpgrade.toLocaleString()}** ${COIN_CONFIG.EMOJI_MIXX_COIN} để nâng cấp lên **VIP ${targetVip.level}** không?`,
      fields: [
        {
          name: 'Số dư hiện tại',
          value: `**${currentCoins.toLocaleString()}** ${COIN_CONFIG.EMOJI_MIXX_COIN}`,
          inline: false
        },
        {
          name: 'Số dư sau nâng cấp',
          value: `**${(currentCoins - targetVip.costUpgrade).toLocaleString()}** ${COIN_CONFIG.EMOJI_MIXX_COIN}`,
          inline: false
        },
        {
          name: 'Quyền lợi VIP mới',
          value:
            `• Khả năng nhận ${COIN_CONFIG.EMOJI_MIXX_COIN}: **${targetVip.multiplier}x**\n` +
            `• Hạn mức chuyển tiền: **${targetVip.dailyTransferLimit.toLocaleString()}** ${COIN_CONFIG.EMOJI_MIXX_COIN}\n` +
            `• Thu nhập hàng ngày: **${targetVip.dailyReward.toLocaleString()}** ${COIN_CONFIG.EMOJI_MIXX_COIN}`,
          inline: false
        }
      ],
      color: '#FFD700'
    });

    // Create confirmation buttons
    const buttons = new ActionRowBuilder().addComponents(
      new ButtonBuilder()
        .setCustomId(`vip_confirm_${userId}_${targetVip.level}`)
        .setLabel('✅ Đồng ý')
        .setStyle(ButtonStyle.Success),
      new ButtonBuilder()
        .setCustomId(`vip_cancel_${userId}`)
        .setLabel('❌ Hủy')
        .setStyle(ButtonStyle.Danger)
    );

    await interaction.editReply({
      embeds: [confirmEmbed],
      components: [buttons]
    });
  } catch (error) {
    logger.error('VIP upgrade confirmation error', error, {
      module: 'VipCommand',
      function: 'handleVipUpgradeConfirmation'
    });

    const embed = createErrorEmbed({
      title: '❌ Lỗi hệ thống',
      description: 'Có lỗi xảy ra khi xử lý nâng cấp VIP!'
    });

    await interaction.followUp({ embeds: [embed], flags: MessageFlags.Ephemeral });
  }
}

/**
 * Process VIP upgrade
 */
async function processVipUpgrade(interaction, targetVipLevel, userId) {
  try {
    const userData = await User.findOne({ userId });
    if (!userData) {
      const embed = createErrorEmbed({
        title: '❌ Lỗi',
        description: 'Không tìm thấy thông tin người dùng!'
      });
      return interaction.followUp({ embeds: [embed], flags: MessageFlags.Ephemeral });
    }

    const currentVipLevel = userData.vipLevel ?? 0;
    const currentCoins = userData.coins || 0;

    const { getVipLevel } = await import('../../../database/data/vip.js');
    const targetVip = getVipLevel(parseInt(targetVipLevel));

    if (!targetVip || targetVip.level <= currentVipLevel) {
      const embed = createErrorEmbed({
        title: '❌ Lỗi',
        description: 'Cấp VIP không hợp lệ!'
      });
      return interaction.followUp({ embeds: [embed], flags: MessageFlags.Ephemeral });
    }

    if (currentCoins < targetVip.costUpgrade) {
      const embed = createErrorEmbed({
        title: '❌ Không đủ coin',
        description: 'Bạn không đủ coin để nâng cấp!'
      });
      return interaction.followUp({ embeds: [embed], flags: MessageFlags.Ephemeral });
    }

    // Deduct coins and update VIP level
    userData.coins -= targetVip.costUpgrade;
    userData.vipLevel = targetVip.level;
    await userData.save();

    // Update user roles (remove old, add new)
    await updateVipRoles(interaction.guild, userId, currentVipLevel, targetVip.level);

    const embed = createSuccessEmbed({
      title: 'Nâng cấp thành công',
      description: `Chúc mừng! Bạn đã nâng cấp thành công lên **VIP ${targetVip.level}**.`,
      fields: [
        {
          name: 'Quyền lợi mới',
          value:
            `• Khả năng nhận ${COIN_CONFIG.EMOJI_MIXX_COIN}: **${targetVip.multiplier}x**\n` +
            `• Mức phí chuyển ${COIN_CONFIG.EMOJI_MIXX_COIN}: **${(targetVip.transferFee * 100).toFixed(1)}%**\n` +
            `• Hạn mức chuyển tiền: **${targetVip.dailyTransferLimit.toLocaleString()}** ${COIN_CONFIG.EMOJI_MIXX_COIN}\n` +
            `• Thu nhập hàng ngày: **${targetVip.dailyReward.toLocaleString()}** ${COIN_CONFIG.EMOJI_MIXX_COIN}`,
          inline: false
        }
      ],
      color: '#FFD700'
    });

    await interaction.editReply({ embeds: [embed], components: [] });

    logger.info(`User ${userId} upgraded from VIP ${currentVipLevel} to VIP ${targetVip.level}`, {
      module: 'VipCommand',
      function: 'processVipUpgrade'
    });
  } catch (error) {
    logger.error('VIP upgrade processing error', error, {
      module: 'VipCommand',
      function: 'processVipUpgrade'
    });

    const embed = createErrorEmbed({
      title: '❌ Lỗi hệ thống',
      description: 'Có lỗi xảy ra khi xử lý nâng cấp VIP!'
    });

    await interaction.editReply({ embeds: [embed], components: [] });
  }
}

/**
 * Update user VIP roles
 */
async function updateVipRoles(guild, userId, oldVipLevel, newVipLevel) {
  try {
    const member = await guild.members.fetch(userId);
    if (!member) return;

    const { VIP_LEVELS } = await import('../../../database/data/vip.js');

    // Remove old VIP role
    const oldVipData = VIP_LEVELS.find(v => v.level === oldVipLevel);
    if (oldVipData && member.roles.cache.has(oldVipData.roleId)) {
      await member.roles.remove(oldVipData.roleId);
    }

    // Add new VIP role
    const newVipData = VIP_LEVELS.find(v => v.level === newVipLevel);
    if (newVipData && !member.roles.cache.has(newVipData.roleId)) {
      await member.roles.add(newVipData.roleId);
    }

    logger.info(`Updated VIP roles for user ${userId}: ${oldVipLevel} -> ${newVipLevel}`, {
      module: 'VipCommand',
      function: 'updateVipRoles'
    });
  } catch (error) {
    logger.error('VIP role update error', error, {
      module: 'VipCommand',
      function: 'updateVipRoles',
      user: userId
    });
  }
}

/**
 * Create VIP navigation buttons (first, prev, next, last)
 */
function createVipNavigationButtons(currentPage, totalPages, userId) {
  return new ActionRowBuilder().addComponents(
    new ButtonBuilder()
      .setCustomId(`vip_first_${userId}`)
      .setLabel('⏪ Đầu')
      .setStyle(ButtonStyle.Secondary)
      .setDisabled(currentPage === 1),

    new ButtonBuilder()
      .setCustomId(`vip_prev_${userId}`)
      .setLabel('⬅️ Lùi')
      .setStyle(ButtonStyle.Secondary)
      .setDisabled(currentPage === 1),

    new ButtonBuilder()
      .setCustomId(`vip_next_${userId}`)
      .setLabel('Tiến ➡️')
      .setStyle(ButtonStyle.Secondary)
      .setDisabled(currentPage === totalPages),

    new ButtonBuilder()
      .setCustomId(`vip_last_${userId}`)
      .setLabel('Cuối ⏩')
      .setStyle(ButtonStyle.Secondary)
      .setDisabled(currentPage === totalPages)
  );
}

export default {
  name: 'vip',
  aliases: ['vipinfo'],
  description: 'Xem và nâng cấp hệ thống VIP',

  async execute(message) {
    try {
      logger.info('VIP command executed', {
        module: 'VipCommand',
        function: 'execute',
        user: message.author?.id
      });

      await executeVip(message);
    } catch (error) {
      logger.error('VIP command error', error, {
        module: 'VipCommand',
        function: 'execute',
        user: message.author?.id
      });

      const embed = createErrorEmbed({
        title: '❌ Lỗi lệnh VIP',
        description: 'Có lỗi xảy ra khi thực hiện lệnh VIP!'
      });

      await message.reply({ embeds: [embed] });
    }
  }
};

/**
 * Update VIP embed for navigation
 */
async function updateVipEmbed(userId, page = 1) {
  const userData = await User.findOne({ userId }).select('vipLevel').lean();
  const currentVipLevel = userData?.vipLevel ?? 0;

  const { getVipLevelsForDisplay } = await import('../../../database/data/vip.js');
  const vipLevelsToShow = getVipLevelsForDisplay(currentVipLevel);

  // Pagination logic
  const itemsPerPage = 5;
  const totalPages = Math.ceil(vipLevelsToShow.length / itemsPerPage);

  // Ensure page is within bounds
  const currentPage = Math.max(1, Math.min(page, totalPages));

  // Get VIPs for current page
  const startIndex = (currentPage - 1) * itemsPerPage;
  const endIndex = startIndex + itemsPerPage;
  const currentPageVips = vipLevelsToShow.slice(startIndex, endIndex);

  // Create embed showing available upgrades for current page
  const fields = currentPageVips.map(vip => ({
    name: `VIP ${vip.level}${vip.level === currentVipLevel ? ' (Hiện tại)' : ''}`,
    value:
      `• Phí nâng cấp: **${vip.costUpgrade.toLocaleString()}** ${COIN_CONFIG.EMOJI_MIXX_COIN}\n` +
      `• Khả năng nhận ${COIN_CONFIG.EMOJI_MIXX_COIN}: **${vip.multiplier}x**\n` +
      `• Hạn mức chuyển tiền mỗi ngày: **${vip.dailyTransferLimit.toLocaleString()}** ${COIN_CONFIG.EMOJI_MIXX_COIN}\n` +
      `• Phí chuyển: **${(vip.transferFee * 100).toFixed(1)}%**\n` +
      `• Thu nhập hàng ngày: **${vip.dailyReward.toLocaleString()}** ${COIN_CONFIG.EMOJI_MIXX_COIN}`,
    inline: false
  }));

  const embed = createInfoEmbed({
    title: '🏆 Hệ thống VIP của VNMIXX',
    description: `Bạn hãy nâng cấp lên các VIP cao hơn để nhận những quyền lợi riêng của VIP đó\n\n**VIP hiện tại của bạn: ${currentVipLevel}**`,
    fields: fields,
    footer: {
      text: `Trang ${currentPage}/${totalPages}`
    },
    color: '#FFD700'
  });

  // Create navigation buttons and upgrade button
  const components = [];

  if (totalPages > 1) {
    const navigationButtons = createVipNavigationButtons(currentPage, totalPages, userId);
    components.push(navigationButtons);
  }

  // Create upgrade button row (only if not max level)
  if (vipLevelsToShow.length > 1) {
    const upgradeButton = new ButtonBuilder()
      .setCustomId(`vip_upgrade_${userId}`)
      .setLabel('Nâng cấp')
      .setStyle(ButtonStyle.Primary)
      .setEmoji('⬆️');

    const upgradeRow = new ActionRowBuilder().addComponents(upgradeButton);
    components.push(upgradeRow);
  }

  return { embed, components };
}

// Export helper functions for interaction handlers
export { handleVipUpgradeConfirmation, processVipUpgrade, updateVipEmbed };
