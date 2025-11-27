import { EmbedBuilder, MessageFlags } from 'discord.js';
import { werewolfHandler } from '../commands/werewolf/handlers/index.js';
import { confessionHandler } from '../commands/confession/index.js';
import { ticketHandler, TICKET_TYPE } from '../commands/ticket/index.js';
import { blackjackHandler } from '../commands/games/blackjack/index.js';
import { logger } from '../utils/logger.js';
import { transferHandler } from '../feature/coin/transfer/index.js';
import { managementHandler } from '../feature/coin/management/index.js';
import { vipHandler } from '../feature/coin/vip/index.js';
import { shopHandler } from '../feature/coin/shop/index.js';
import { utilitiesHandler } from '../feature/coin/utilities/index.js';
import { giftcodeHandler } from '../feature/giftcode/index.js';

/**
 * Event: interactionCreate
 * Xử lý tất cả button/select menu interactions
 */
export default {
  name: 'interactionCreate',

  async execute(interaction, client) {
    try {
      // ============================================
      // SLASH COMMAND INTERACTIONS
      // ============================================
      if (interaction.isChatInputCommand()) {
        const commandName = interaction.commandName;

        // Handle whsend slash command
        if (commandName === 'whsend') {
          const { whsendExecute } = await import('../commands/webhook/index.js');
          await whsendExecute(interaction);
          logger.info(`Slash command executed: ${commandName} bởi ${interaction.user?.id}`, {
            module: 'InteractionCreate',
            function: 'execute',
            command: commandName,
            user: interaction.user?.id,
            channel: interaction.channel?.id
          });
          return;
        }

        // Unknown slash command
        logger.warn(`Unknown slash command: ${commandName}`, {
          module: 'InteractionCreate',
          function: 'execute',
          command: commandName,
          user: interaction.user?.id
        });
        return;
      }

      // ============================================
      // AUTOCOMPLETE INTERACTIONS
      // ============================================
      if (interaction.isAutocomplete()) {
        const commandName = interaction.commandName;

        // Handle whsend autocomplete
        if (commandName === 'whsend') {
          const { whsendAutocomplete } = await import('../commands/webhook/index.js');
          await whsendAutocomplete(interaction);
          return;
        }

        return; // Ignore other autocomplete
      }

      // ============================================
      // MODAL SUBMISSIONS
      // ============================================
      if (interaction.isModalSubmit()) {
        const customId = interaction.customId;

        // Confession modal submissions
        if (customId.startsWith('cfs_')) {
          await confessionHandler.handleModalSubmit(interaction);
          return;
        }

        return; // Ignore other modals
      }

      // ============================================
      // SELECT MENU INTERACTIONS
      // ============================================
      if (interaction.isStringSelectMenu()) {
        const customId = interaction.customId;

        // Handle luat select menu
        if (customId === 'luat_select') {
          const { LUAT_DATA } = await import('../commands/general/rule.js');
          const lawNumber = parseInt(interaction.values[0], 10);
          const lawData = LUAT_DATA[lawNumber];

          if (lawData) {
            const embedColor = lawData.category.includes('NGHIÊM TRỌNG') ? 0xff0000 : 0xffaa00;
            const { createInfoEmbed } = await import('../utils/createEmbed.js');
            const embed = createInfoEmbed({
              title: `${lawData.category}`,
              description: `**${lawData.title}**\n\n${lawData.content}`,
              color: embedColor
            });

            // Tạo select menu mới với option được chọn
            const { StringSelectMenuBuilder, ActionRowBuilder } = await import('discord.js');
            const selectMenu = new StringSelectMenuBuilder()
              .setCustomId('luat_select')
              .setPlaceholder('Chọn luật để xem...')
              .addOptions(
                Array.from({ length: 14 }, (_, i) => {
                  const num = i + 1;
                  const data = LUAT_DATA[num];
                  return {
                    label: `Luật ${num}`,
                    description: data.title.replace(/🔸\d+\.\s*/, '').substring(0, 100),
                    value: num.toString(),
                    default: num === lawNumber // Option được chọn sẽ có default: true
                  };
                })
              );

            const row = new ActionRowBuilder().addComponents(selectMenu);

            // Update message với embed mới và select menu updated
            await interaction.update({
              embeds: [embed],
              components: [row]
            });
          }
          return;
        }

        // Handle shop subcategory select menu
        if (customId === 'shop_subcategory_select') {
          const handled = await shopHandler.handleShopSelection(interaction, customId);
          if (handled) return;
        }

        // Handle balo subcategory select menu
        // Handle balo subcategory select menu (legacy format - redirect to new handler)
        if (customId === 'balo_subcategory_select') {
          try {
            const handled = await shopHandler.handleInteraction(interaction);
            if (handled) return;
          } catch (error) {
            logger.error('Error in shopHandler.handleInteraction for balo_subcategory_select', error, {
              customId,
              userId: interaction.user?.id
            });
          }
        }

        // Handle help select menu
        if (customId === 'help_select') {
          const { executeHelpCommand } = await import('../commands/general/help.js');
          const helpKey = interaction.values[0];

          // Tạo một message object giả từ interaction để execute help command
          const fakeMessage = {
            author: interaction.user,
            member: interaction.member,
            guild: interaction.guild,
            channel: interaction.channel,
            reply: async () => ({})
          };

          try {
            const embed = await executeHelpCommand(helpKey, fakeMessage);

            if (embed) {
              // Update message với embed mới và giữ nguyên select menu
              await interaction.update({
                embeds: [embed],
                components: interaction.message.components
              });
            } else {
              // Nếu không có embed, giữ nguyên message
              await interaction.deferUpdate();
            }
          } catch (error) {
            logger.error('Lỗi khi execute help command từ select menu', error, {
              module: 'InteractionCreate',
              function: 'execute',
              helpKey,
              user: interaction.user?.id
            });
            // Giữ nguyên message nếu có lỗi
            await interaction.deferUpdate();
          }
          return;
        }

        // Handle inventory subcategory select menu (new format)
        if (customId === 'inv_select_subcategory') {
          try {
            const handled = await shopHandler.handleInteraction(interaction);
            if (handled) return;
          } catch (error) {
            logger.error('Error in shopHandler.handleInteraction for inv_select_subcategory', error, {
              customId,
              userId: interaction.user?.id
            });
            return; // Don't continue processing if handler fails
          }
        }

        return; // Ignore other select menus
      }

      // ============================================
      // BUTTON INTERACTIONS
      // ============================================
      if (!interaction.isButton()) return;

      const customId = interaction.customId;

      // ============================================
      // WEREWOLF BUTTONS
      // ============================================
      if (customId.startsWith('ww_')) {
        const handled = await werewolfHandler.handleButtonInteraction(interaction, client);
        if (handled) return;
      }

      // ============================================
      // CONFESSION BUTTONS
      // ============================================
      // All confession buttons routed through handler
      if (customId.startsWith('cfs_')) {
        await confessionHandler.handleButtonInteraction(interaction, client);
        return;
      }

      // ============================================
      // TICKET BUTTONS
      // ============================================
      // Report submit button
      if (customId === 'ticket_report_submit') {
        await ticketHandler.handleReportButton(interaction);
        return;
      }

      // Feedback submit button
      if (customId === 'ticket_feedback_submit') {
        await ticketHandler.handleFeedbackButton(interaction);
        return;
      }

      // ============================================
      // COIN LEADERBOARD BUTTONS
      // ============================================
      if (customId.startsWith('coinlb_')) {
        const handled = await utilitiesHandler.handleLeaderboardNavigation(interaction);
        if (handled) return;
      }


      // ============================================
      // TRANSFER BUTTONS
      // ============================================
      if (customId.startsWith('transfer_')) {
        const handled = await transferHandler.handleInteraction(interaction);
        if (handled) return;
      }

      // ============================================
      // COIN MANAGEMENT BUTTONS (ADD/REMOVE)
      // ============================================
      if (customId.startsWith('add_') || customId.startsWith('remove_')) {
        const handled = await managementHandler.handleInteraction(interaction);
        if (handled) return;
      }

      // ============================================
      // SHOP & BALO BUTTONS
      // ============================================
      if (customId.startsWith('shop_') || customId.startsWith('balo_') || customId.startsWith('inv_')) {
        try {
          const handled = await shopHandler.handleInteraction(interaction);
          if (handled) return;
        } catch (error) {
          logger.error('Error in shopHandler.handleInteraction for shop/balo/inv interactions', error, {
            customId,
            userId: interaction.user?.id,
            type: interaction.isButton() ? 'button' : 'select'
          });
          return; // Don't continue processing if handler fails
        }
      }

      // ============================================
      // LEADERBOARD BUTTONS
      // ============================================
      if (customId.startsWith('leaderboard_') || customId.startsWith('coinlog_')) {
        try {
          await utilitiesHandler.handleInteraction(interaction);
          return;
        } catch (error) {
          // Silently ignore interaction errors (expired, already acknowledged, etc.)
          if (error.code === 10062 || error.code === 40060) {
            return;
          }
          logger.error('Utilities handler interaction error', error);
          return; // Don't continue processing if handler fails
        }
      }

      // ============================================
      // VIP BUTTONS
      // ============================================
      // Handle VIP interactions
      if (customId.startsWith('vip_')) {
        const handled = await vipHandler.handleInteraction(interaction);
        if (handled) return;
      }

      // ============================================
      // GIFTCODE BUTTONS
      // ============================================
      if (customId.startsWith('giftcodelist_')) {
        const handled = await giftcodeHandler.handleInteraction(interaction);
        if (handled) return;
      }

      // ============================================
      // BLACKJACK BUTTONS
      // ============================================
      if (customId.startsWith('blackjack_')) {
        const handled = await blackjackHandler.handleButtonInteraction(interaction);
        if (handled) return;
      }

      // List pagination/filter buttons
      if (customId.startsWith('ticket_list_') || customId.startsWith('ticket_filter_')) {
        // Determine type from embed title
        const embedTitle = interaction.message.embeds[0]?.title || '';
        const ticketType = embedTitle.includes('Báo Cáo')
          ? TICKET_TYPE.REPORT
          : TICKET_TYPE.FEEDBACK;
        await ticketHandler.handleListInteraction(interaction, ticketType);
        return;
      }
    } catch (error) {
      logger.error('Lỗi interactionCreate event', error, {
        module: 'InteractionCreate',
        function: 'execute',
        user: interaction.user?.id,
        guild: interaction.guild?.id,
        interactionType: interaction.type
      });

      // Reply error nếu chưa reply
      if (!interaction.replied && !interaction.deferred) {
        const { EMBED_COLORS } = await import('../shared/utils/embed.js');
        const errorEmbed = new EmbedBuilder()
          .setColor(EMBED_COLORS.ERROR)
          .setDescription('❌ Có lỗi xảy ra khi xử lý tương tác. Vui lòng thử lại sau.');

        await interaction
          .reply({
            embeds: [errorEmbed],
            flags: MessageFlags.Ephemeral
          })
          .catch(() => {});
      }
    }
  }
};

