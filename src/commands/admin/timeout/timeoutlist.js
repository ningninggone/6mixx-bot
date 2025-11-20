import { ActionRowBuilder, ButtonBuilder, ButtonStyle } from 'discord.js';
import { hasModerateMembersPermission } from '../../../utils/checkPermissions.js';
import { createErrorEmbed, createInfoEmbed } from '../../../utils/createEmbed.js';
import { DEFAULT_PREFIX } from '../../../config/bot.js';
import { MESSAGES } from '../../../commands/admin/utils/messages.js';
import { logger } from '../../../utils/logger.js';

const ITEMS_PER_PAGE = 10;

/**
 * Format timeout entry for display
 * @param {Object} member - Guild member object
 * @param {number} index - Index in list
 * @returns {string} - Formatted string
 */
const formatTimeoutEntry = (member, index) => {
  const user = member.user;
  const userMention = `<@${user.id}>`;

  const expiresAt = Math.floor(member.communicationDisabledUntilTimestamp / 1000);
  const now = Math.floor(Date.now() / 1000);
  const remaining = expiresAt - now;

  // Calculate remaining time
  const minutes = Math.floor(remaining / 60);
  const hours = Math.floor(minutes / 60);
  const days = Math.floor(hours / 24);

  let timeDisplay;
  if (days > 0) {
    timeDisplay = `${days} ngày`;
  } else if (hours > 0) {
    timeDisplay = `${hours} giờ ${minutes % 60} phút`;
  } else if (minutes > 0) {
    timeDisplay = `${minutes} phút`;
  } else {
    timeDisplay = 'Dưới 1 phút';
  }

  return (
    `**${index}.** ${userMention}\n` +
    `├ ID: \`${user.id}\`\n` +
    `├ Kết thúc: <t:${expiresAt}:R>\n` +
    `└ Còn lại: ${timeDisplay}\n`
  );
};

/**
 * Create timeout list embed for a specific page
 * @param {Array} timeoutArray - Array of timed out members
 * @param {number} page - Current page number
 * @param {Object} guild - Guild object
 * @param {Object} author - Command author
 * @returns {EmbedBuilder} - Embed object
 */
const createTimeoutListEmbed = (timeoutArray, page, guild, author) => {
  const totalPages = Math.ceil(timeoutArray.length / ITEMS_PER_PAGE);
  const start = page * ITEMS_PER_PAGE;
  const end = start + ITEMS_PER_PAGE;
  const pageEntries = timeoutArray.slice(start, end);

  let description = '';

  if (pageEntries.length === 0) {
    description = '📋 Không có timeout nào trong trang này.';
  } else {
    pageEntries.forEach((member, index) => {
      const globalIndex = start + index + 1;
      description += formatTimeoutEntry(member, globalIndex) + '\n';
    });
  }

  const embed = createInfoEmbed({
    title: `${MESSAGES.TIMEOUTLIST.LIST.title} - ${guild.name}`,
    description: description,
    fields: [
      {
        name: 'Tổng số hạn chế',
        value: `${timeoutArray.length} thành viên`,
        inline: true
      },
      { name: 'Trang', value: `${page + 1}/${totalPages}`, inline: true }
    ],
    footer: {
      text: `Sử dụng ${DEFAULT_PREFIX}untimeout @user để gỡ hạn chế`,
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
      .setCustomId('timeoutlist_first')
      .setEmoji('⏮️')
      .setStyle(ButtonStyle.Secondary)
      .setDisabled(page === 0),
    new ButtonBuilder()
      .setCustomId('timeoutlist_prev')
      .setEmoji('◀️')
      .setStyle(ButtonStyle.Secondary)
      .setDisabled(page === 0),
    new ButtonBuilder()
      .setCustomId('timeoutlist_page')
      .setLabel(`${page + 1}/${totalPages}`)
      .setStyle(ButtonStyle.Primary)
      .setDisabled(true),
    new ButtonBuilder()
      .setCustomId('timeoutlist_next')
      .setEmoji('▶️')
      .setStyle(ButtonStyle.Secondary)
      .setDisabled(page >= totalPages - 1),
    new ButtonBuilder()
      .setCustomId('timeoutlist_last')
      .setEmoji('⏭️')
      .setStyle(ButtonStyle.Secondary)
      .setDisabled(page >= totalPages - 1)
  );
};

export default {
  name: 'timeoutlist',
  aliases: ['timeouts', 'danhsachtimeout', 'listtimeout', 'mutelist'],

  async execute(message) {
    try {
      // Early permission validation
      if (!hasModerateMembersPermission(message.member)) {
        return message.reply({
          embeds: [
            createErrorEmbed({
              title: MESSAGES.PERMISSIONS.NO_PERMISSION.title,
              description: MESSAGES.PERMISSIONS.NO_PERMISSION.description('Quản Lý Thành Viên')
            })
          ]
        });
      }

      const bot = message.guild.members.me;
      if (!hasModerateMembersPermission(bot)) {
        return message.reply({
          embeds: [
            createErrorEmbed({
              title: MESSAGES.PERMISSIONS.BOT_KICK_PERMISSION.title,
              description: MESSAGES.PERMISSIONS.BOT_KICK_PERMISSION.description
            })
          ]
        });
      }

      // Fetch all members (required to check timeout status)
      let members;
      try {
        members = await message.guild.members.fetch();
      } catch (err) {
        logger.error('[TIMEOUTLIST] Error fetching members', err, {
          module: 'TimeoutlistCommand',
          function: 'execute',
          user: message.author?.id
        });
        return message.reply({
          embeds: [
            createErrorEmbed({
              title: MESSAGES.SYSTEM.ERROR.title,
              description: 'Không thể tải danh sách thành viên. Vui lòng thử lại sau.'
            })
          ]
        });
      }

      // Filter members who are currently timed out
      const now = Date.now();
      const timedOutMembers = members.filter(
        member =>
          member.communicationDisabledUntilTimestamp &&
          member.communicationDisabledUntilTimestamp > now
      );

      // Check if there are any timeouts
      if (timedOutMembers.size === 0) {
        return message.reply({
          embeds: [
            createInfoEmbed({
              title: MESSAGES.TIMEOUTLIST.EMPTY.title,
              description: MESSAGES.TIMEOUTLIST.EMPTY.description,
              fields: [
                {
                  name: 'Không có hạn chế',
                  value: 'Không có thành viên nào đang bị hạn chế.',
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

      // Convert to array and sort by expiration time (soonest first)
      const timeoutArray = Array.from(timedOutMembers.values()).sort((a, b) => {
        return a.communicationDisabledUntilTimestamp - b.communicationDisabledUntilTimestamp;
      });

      // Initial page
      let currentPage = 0;
      const totalPages = Math.ceil(timeoutArray.length / ITEMS_PER_PAGE);

      // Send initial message
      const initialEmbed = createTimeoutListEmbed(
        timeoutArray,
        currentPage,
        message.guild,
        message.author
      );
      const components = totalPages > 1 ? [createNavigationButtons(currentPage, totalPages)] : [];

      const timeoutListMsg = await message.reply({
        embeds: [initialEmbed],
        components: components
      });

      // If only one page, no need for collector
      if (totalPages <= 1) return;

      // Create collector for pagination
      const collector = timeoutListMsg.createMessageComponentCollector({
        filter: i => i.user.id === message.author.id,
        time: 300_000 // 5 minutes
      });

      collector.on('collect', async interaction => {
        // Update page based on button
        switch (interaction.customId) {
          case 'timeoutlist_first':
            currentPage = 0;
            break;
          case 'timeoutlist_prev':
            currentPage = Math.max(0, currentPage - 1);
            break;
          case 'timeoutlist_next':
            currentPage = Math.min(totalPages - 1, currentPage + 1);
            break;
          case 'timeoutlist_last':
            currentPage = totalPages - 1;
            break;
        }

        // Update message with current data (in case timeouts expired)
        const updatedEmbed = createTimeoutListEmbed(
          timeoutArray,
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
          await timeoutListMsg.edit({
            components: [
              new ActionRowBuilder().addComponents(
                new ButtonBuilder()
                  .setCustomId('timeoutlist_first')
                  .setEmoji('⏮️')
                  .setStyle(ButtonStyle.Secondary)
                  .setDisabled(true),
                new ButtonBuilder()
                  .setCustomId('timeoutlist_prev')
                  .setEmoji('◀️')
                  .setStyle(ButtonStyle.Secondary)
                  .setDisabled(true),
                new ButtonBuilder()
                  .setCustomId('timeoutlist_page')
                  .setLabel(`${currentPage + 1}/${totalPages}`)
                  .setStyle(ButtonStyle.Primary)
                  .setDisabled(true),
                new ButtonBuilder()
                  .setCustomId('timeoutlist_next')
                  .setEmoji('▶️')
                  .setStyle(ButtonStyle.Secondary)
                  .setDisabled(true),
                new ButtonBuilder()
                  .setCustomId('timeoutlist_last')
                  .setEmoji('⏭️')
                  .setStyle(ButtonStyle.Secondary)
                  .setDisabled(true)
              )
            ]
          });
        } catch (err) {
          // Message might be deleted
          logger.info(`[TIMEOUTLIST] Could not disable buttons: ${err.message}`, {
            module: 'TimeoutlistCommand',
            function: 'execute',
            user: message.author?.id
          });
        }
      });
    } catch (err) {
      logger.error('[TIMEOUTLIST] Command error', err, {
        module: 'TimeoutlistCommand',
        function: 'execute',
        user: message.author?.id
      });

      const replyMethod = message.replied || message.deferred ? 'followUp' : 'reply';
      await message[replyMethod]({
        embeds: [
          createErrorEmbed({
            title: MESSAGES.SYSTEM.ERROR.title,
            description: MESSAGES.SYSTEM.ERROR.description
          })
        ]
      }).catch(() => {});
    }
  }
};
