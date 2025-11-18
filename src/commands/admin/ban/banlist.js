import { ActionRowBuilder, ButtonBuilder, ButtonStyle } from 'discord.js';
import { hasBanMembersPermission } from '../../../utils/checkPermissions.js';
import { createErrorEmbed, createInfoEmbed } from '../../../utils/createEmbed.js';
import { DEFAULT_PREFIX } from '../../../config/bot.js';
import { MESSAGES } from '../../../commands/admin/utils/messages.js';
import { logger } from '../../../utils/logger.js';

const ITEMS_PER_PAGE = 10;

/**
 * Format ban entry for display
 * @param {Object} banEntry - Ban entry object
 * @param {number} index - Index in list
 * @returns {string} - Formatted string
 */
const formatBanEntry = (banEntry, index) => {
  const user = banEntry.user;
  const reason = banEntry.reason || 'Không có lý do';
  const userMention = `<@${user.id}>`;

  return `**${index}.** ${userMention}\n` + `├ ID: \`${user.id}\`\n` + `└ Lý do: ${reason}\n`;
};

/**
 * Create ban list embed for a specific page
 * @param {Array} banArray - Array of ban entries
 * @param {number} page - Current page number
 * @param {Object} guild - Guild object
 * @param {Object} author - Command author
 * @returns {EmbedBuilder} - Embed object
 */
const createBanListEmbed = (banArray, page, guild, author) => {
  const totalPages = Math.ceil(banArray.length / ITEMS_PER_PAGE);
  const start = page * ITEMS_PER_PAGE;
  const end = start + ITEMS_PER_PAGE;
  const pageEntries = banArray.slice(start, end);

  let description = '';

  if (pageEntries.length === 0) {
    description = '📋 Không có ban nào trong trang này.';
  } else {
    pageEntries.forEach((banEntry, index) => {
      const globalIndex = start + index + 1;
      description += formatBanEntry(banEntry, globalIndex) + '\n';
    });
  }

  const embed = createInfoEmbed({
    title: `${MESSAGES.BANLIST.LIST.TITLE} - ${guild.name}`,
    description: description,
    fields: [
      {
        name: MESSAGES.BANLIST.LIST.USER_FIELD,
        value: `${banArray.length} thành viên`,
        inline: true
      },
      { name: 'Trang', value: `${page + 1}/${totalPages}`, inline: true }
    ],
    footer: {
      text: `Sử dụng ${DEFAULT_PREFIX}unban <user_id> để gỡ ban`,
      iconURL: author.displayAvatarURL()
    },
    hasTimestamp: true,
    thumbnail: guild.iconURL() || undefined
  });

  return embed;
};

/**
 * Create navigation buttons
 * @param {number} page - Current page
 * @param {number} totalPages - Total pages
 * @returns {ActionRowBuilder} - Button row
 */
const createNavigationButtons = (page, totalPages) => {
  return new ActionRowBuilder().addComponents(
    new ButtonBuilder()
      .setCustomId('banlist_first')
      .setEmoji('⏮️')
      .setStyle(ButtonStyle.Secondary)
      .setDisabled(page === 0),
    new ButtonBuilder()
      .setCustomId('banlist_prev')
      .setEmoji('◀️')
      .setStyle(ButtonStyle.Secondary)
      .setDisabled(page === 0),
    new ButtonBuilder()
      .setCustomId('banlist_page')
      .setLabel(`${page + 1}/${totalPages}`)
      .setStyle(ButtonStyle.Primary)
      .setDisabled(true),
    new ButtonBuilder()
      .setCustomId('banlist_next')
      .setEmoji('▶️')
      .setStyle(ButtonStyle.Secondary)
      .setDisabled(page >= totalPages - 1),
    new ButtonBuilder()
      .setCustomId('banlist_last')
      .setEmoji('⏭️')
      .setStyle(ButtonStyle.Secondary)
      .setDisabled(page >= totalPages - 1)
  );
};

export default {
  name: 'banlist',
  aliases: ['bans', 'danhsachban', 'listban'],

  async execute(message) {
    try {
      // Early permission validation
      if (!hasBanMembersPermission(message.member)) {
        return message.reply({
          embeds: [
            createErrorEmbed({
              title: MESSAGES.PERMISSIONS.NO_PERMISSION.TITLE,
              description: MESSAGES.PERMISSIONS.NO_PERMISSION.DESCRIPTION('Cấm Thành Viên')
            })
          ]
        });
      }

      const bot = message.guild.members.me;
      if (!hasBanMembersPermission(bot)) {
        return message.reply({
          embeds: [
            createErrorEmbed({
              title: MESSAGES.PERMISSIONS.BOT_BAN_PERMISSION.TITLE,
              description: MESSAGES.PERMISSIONS.BOT_BAN_PERMISSION.DESCRIPTION
            })
          ]
        });
      }

      // Fetch ban list
      let banList;
      try {
        banList = await message.guild.bans.fetch();
      } catch (err) {
        logger.error('[BANLIST] Error fetching ban list', err, {
          module: 'BanlistCommand',
          function: 'execute',
          user: message.author?.id
        });
        return message.reply({
          embeds: [
            createErrorEmbed({
              title: MESSAGES.SYSTEM.ERROR.TITLE,
              description: 'Không thể tải danh sách ban. Vui lòng thử lại sau.'
            })
          ]
        });
      }

      // Check if there are any bans
      if (banList.size === 0) {
        return message.reply({
          embeds: [
            createInfoEmbed({
              title: MESSAGES.BANLIST.EMPTY.TITLE,
              description: MESSAGES.BANLIST.EMPTY.DESCRIPTION,
              fields: [
                {
                  name: '✅ Máy chủ sạch',
                  value: 'Không có thành viên nào trong danh sách ban.',
                  inline: false
                }
              ],
              footer: {
                text: `Yêu cầu bởi ${message.author.tag}`,
                iconURL: message.author.displayAvatarURL()
              },
              thumbnail: message.guild.iconURL() || undefined
            })
          ]
        });
      }

      // Convert to array and sort by username
      const banArray = Array.from(banList.values()).sort((a, b) => {
        const nameA = a.user.username.toLowerCase();
        const nameB = b.user.username.toLowerCase();
        return nameA.localeCompare(nameB);
      });

      // Initial page
      let currentPage = 0;
      const totalPages = Math.ceil(banArray.length / ITEMS_PER_PAGE);

      // Send initial message
      const initialEmbed = createBanListEmbed(banArray, currentPage, message.guild, message.author);
      const components = totalPages > 1 ? [createNavigationButtons(currentPage, totalPages)] : [];

      const banListMsg = await message.reply({
        embeds: [initialEmbed],
        components: components
      });

      // If only one page, no need for collector
      if (totalPages <= 1) return;

      // Create collector for pagination
      const collector = banListMsg.createMessageComponentCollector({
        filter: i => i.user.id === message.author.id,
        time: 300_000 // 5 minutes
      });

      collector.on('collect', async interaction => {
        // Update page based on button
        switch (interaction.customId) {
          case 'banlist_first':
            currentPage = 0;
            break;
          case 'banlist_prev':
            currentPage = Math.max(0, currentPage - 1);
            break;
          case 'banlist_next':
            currentPage = Math.min(totalPages - 1, currentPage + 1);
            break;
          case 'banlist_last':
            currentPage = totalPages - 1;
            break;
        }

        // Update message
        const updatedEmbed = createBanListEmbed(
          banArray,
          currentPage,
          message.guild,
          message.author
        );
        const updatedButtons = createNavigationButtons(currentPage, totalPages);

        await interaction.update({
          embeds: [updatedEmbed],
          components: [updatedButtons]
        });
      });

      collector.on('end', async () => {
        // Disable all buttons after timeout
        try {
          await banListMsg.edit({
            components: [
              new ActionRowBuilder().addComponents(
                new ButtonBuilder()
                  .setCustomId('banlist_first')
                  .setEmoji('⏮️')
                  .setStyle(ButtonStyle.Secondary)
                  .setDisabled(true),
                new ButtonBuilder()
                  .setCustomId('banlist_prev')
                  .setEmoji('◀️')
                  .setStyle(ButtonStyle.Secondary)
                  .setDisabled(true),
                new ButtonBuilder()
                  .setCustomId('banlist_page')
                  .setLabel(`${currentPage + 1}/${totalPages}`)
                  .setStyle(ButtonStyle.Primary)
                  .setDisabled(true),
                new ButtonBuilder()
                  .setCustomId('banlist_next')
                  .setEmoji('▶️')
                  .setStyle(ButtonStyle.Secondary)
                  .setDisabled(true),
                new ButtonBuilder()
                  .setCustomId('banlist_last')
                  .setEmoji('⏭️')
                  .setStyle(ButtonStyle.Secondary)
                  .setDisabled(true)
              )
            ]
          });
        } catch (err) {
          // Message might be deleted
          logger.info(`[BANLIST] Could not disable buttons: ${err.message}`, {
            module: 'BanlistCommand',
            function: 'execute',
            user: message.author?.id
          });
        }
      });
    } catch (err) {
      logger.error('[BANLIST] Command error', err, {
        module: 'BanlistCommand',
        function: 'execute',
        user: message.author?.id
      });

      const replyMethod = message.replied || message.deferred ? 'followUp' : 'reply';
      await message[replyMethod]({
        embeds: [
          createErrorEmbed({
            title: MESSAGES.SYSTEM.ERROR.TITLE,
            description: MESSAGES.SYSTEM.ERROR.DESCRIPTION
          })
        ]
      }).catch(() => {});
    }
  }
};
