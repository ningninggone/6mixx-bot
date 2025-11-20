import { EmbedBuilder, MessageFlags } from 'discord.js';
import { werewolfHandler } from '../commands/werewolf/handlers/index.js';
import { confessionHandler } from '../commands/confession/index.js';
import { ticketHandler, TICKET_TYPE } from '../commands/ticket/index.js';
import { coinHandler } from '../commands/coin/index.js';
import { blackjackHandler } from '../commands/games/blackjack/index.js';
import { logger } from '../utils/logger.js';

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
          // Only allow the original command user to interact with shop components
          if (interaction.user.id !== interaction.message.author.id) {
            await interaction.reply({
              content: '❌ Chỉ người dùng lệnh mới có thể thao tác với cửa hàng!',
              flags: MessageFlags.Ephemeral
            });
            return;
          }

          try {
            const subcategoryId = interaction.values[0];

            // Import shop functions
            const shopModule = await import('../commands/coin/commands/shop.js');
            const {
              getSubcategories,
              getProducts,
              createShopEmbed,
              createNavigationButtons,
              createSubcategorySelect
            } = shopModule;

            // Parse category from embed title (format: "Cửa hàng MixxShop - [Category]")
            const embedTitle = interaction.message.embeds[0]?.title || '';
            const categoryNameMatch = embedTitle.match(/Cửa hàng MixxShop - (.+)/);
            if (!categoryNameMatch) {
              await interaction.reply({
                content: '❌ Không thể xác định danh mục!',
                flags: MessageFlags.Ephemeral
              });
              return;
            }

            const categoryName = categoryNameMatch[1];

            // Get category ID from name
            const { ShopCategory } = await import('../database/models/ShopCategory.js');
            const category = await ShopCategory.findOne({
              name: { $regex: new RegExp(`^${categoryName}$`, 'i') }
            });
            if (!category) {
              await interaction.reply({
                content: '❌ Không tìm thấy danh mục!',
                flags: MessageFlags.Ephemeral
              });
              return;
            }

            // Get all subcategories for this category
            const subcategories = await getSubcategories(category._id);

            // Get products for selected subcategory
            const { products, totalPages } = await getProducts(subcategoryId, 1, 5);

            // Find subcategory name
            const subcategory = subcategories.find(sub => sub._id.toString() === subcategoryId);
            const subcategoryName = subcategory ? subcategory.name : 'Unknown';

            // Create new embed and components
            const newEmbed = createShopEmbed(
              products,
              category.name,
              subcategoryName,
              1,
              totalPages
            );
            const newSubcategorySelect = createSubcategorySelect(subcategories, subcategoryId);

            // Only show navigation buttons if there are more than 5 products (multiple pages)
            const components =
              totalPages > 1
                ? [createNavigationButtons(1, totalPages, subcategoryId), newSubcategorySelect]
                : [newSubcategorySelect];

            // Update message
            await interaction.update({
              embeds: [newEmbed],
              components: components
            });
          } catch (error) {
            console.error('Shop select menu error:', error);
            await interaction.reply({
              content: '❌ Có lỗi xảy ra khi xử lý yêu cầu!',
              flags: MessageFlags.Ephemeral
            });
          }
          return;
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
        const handled = await coinHandler.handleLeaderboardButton(interaction);
        if (handled) return;
      }

      // ============================================
      // COIN LOG BUTTONS
      // ============================================
      if (customId.startsWith('coinlog_')) {
        const handled = await coinHandler.handleLogButton(interaction);
        if (handled) return;
      }

      // ============================================
      // SHOP BUTTONS
      // ============================================
      if (customId.startsWith('shop_')) {
        // Only allow the original command user to interact with shop components
        if (interaction.user.id !== interaction.message.author.id) {
          await interaction.reply({
            content: '❌ Chỉ người dùng lệnh mới có thể thao tác với cửa hàng!',
            flags: MessageFlags.Ephemeral
          });
          return;
        }

        try {
          // Parse category from embed title
          const embedTitle = interaction.message.embeds[0]?.title || '';
          const categoryNameMatch = embedTitle.match(/Cửa hàng MixxShop - (.+)/);
          if (!categoryNameMatch) {
            await interaction.reply({
              content: '❌ Không thể xác định danh mục!',
              flags: MessageFlags.Ephemeral
            });
            return;
          }

          const categoryName = categoryNameMatch[1];

          // Get category ID from name
          const { ShopCategory } = await import('../database/models/ShopCategory.js');
          const category = await ShopCategory.findOne({
            name: { $regex: new RegExp(`^${categoryName}$`, 'i') }
          });
          if (!category) {
            await interaction.reply({
              content: '❌ Không tìm thấy danh mục!',
              flags: MessageFlags.Ephemeral
            });
            return;
          }

          // Get subcategory ID from button customId (format: shop_action_subcategoryId)
          const customIdParts = customId.split('_');
          if (customIdParts.length < 3) {
            await interaction.reply({
              content: '❌ Lỗi định dạng button!',
              flags: MessageFlags.Ephemeral
            });
            return;
          }

          const subcategoryId = customIdParts[2];

          // Get subcategory from ID
          const { ShopSubcategory } = await import('../database/models/ShopSubcategory.js');
          const subcategory = await ShopSubcategory.findById(subcategoryId);
          if (!subcategory) {
            await interaction.reply({
              content: '❌ Không tìm thấy danh mục con!',
              flags: MessageFlags.Ephemeral
            });
            return;
          }

          // Parse current page from footer
          const footerText = interaction.message.embeds[0]?.footer?.text || '';
          const pageMatch = footerText.match(/Trang (\d+)/);
          let currentPage = 1;
          if (pageMatch) {
            currentPage = parseInt(pageMatch[1], 10);
          }

          let newPage = currentPage;
          const action = customIdParts[1]; // shop_[action]_subcategoryId

          // Handle navigation
          if (action === 'first') {
            newPage = 1;
          } else if (action === 'prev' && currentPage > 1) {
            newPage = currentPage - 1;
          } else if (action === 'next') {
            // Get total pages for current subcategory
            const shopModule = await import('../commands/coin/commands/shop.js');
            const { getProducts } = shopModule;
            const { totalPages } = await getProducts(subcategory._id, 1, 5);
            if (currentPage < totalPages) {
              newPage = currentPage + 1;
            } else {
              return; // Already at last page
            }
          } else if (action === 'last') {
            // Get total pages for current subcategory
            const shopModule = await import('../commands/coin/commands/shop.js');
            const { getProducts } = shopModule;
            const { totalPages } = await getProducts(subcategory._id, 1, 5);
            newPage = totalPages;
          } else {
            return; // Unknown action
          }

          // Update embed if page changed
          if (newPage !== currentPage) {
            const shopModule = await import('../commands/coin/commands/shop.js');
            const {
              getSubcategories,
              getProducts,
              createShopEmbed,
              createNavigationButtons,
              createSubcategorySelect
            } = shopModule;

            // Get updated data
            const subcategories = await getSubcategories(category._id);
            const { products, totalPages } = await getProducts(subcategory._id, newPage, 5);

            // Create new embed and components
            const newEmbed = createShopEmbed(
              products,
              category.name,
              subcategory.name,
              newPage,
              totalPages
            );
            const newSubcategorySelect = createSubcategorySelect(subcategories, subcategory._id);

            // Only show navigation buttons if there are more than 5 products (multiple pages)
            const components =
              totalPages > 1
                ? [
                    createNavigationButtons(newPage, totalPages, subcategory._id),
                    newSubcategorySelect
                  ]
                : [newSubcategorySelect];

            // Update message
            await interaction.update({
              embeds: [newEmbed],
              components: components
            });
          }
        } catch (error) {
          console.error('Shop button error:', error);
          await interaction.reply({
            content: '❌ Có lỗi xảy ra khi xử lý yêu cầu!',
            flags: MessageFlags.Ephemeral
          });
        }
        return;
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
        const { EMBED_COLORS } = await import('../config/embeds.js');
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
