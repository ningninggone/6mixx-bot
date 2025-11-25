import { EmbedBuilder, MessageFlags } from 'discord.js';
import { werewolfHandler } from '../commands/werewolf/handlers/index.js';
import { confessionHandler } from '../commands/confession/index.js';
import { ticketHandler, TICKET_TYPE } from '../commands/ticket/index.js';
import { coinHandler } from '../commands/coin/index.js';
import { blackjackHandler } from '../commands/games/blackjack/index.js';
import { transactionService } from '../commands/coin/services/index.js';
import { createSuccessEmbed, createErrorEmbed } from '../utils/createEmbed.js';
import { logger } from '../utils/logger.js';
import { COIN_CONFIG } from '../commands/coin/utils/config.js';
import { shopCache } from '../utils/shopCache.js';
import { User } from '../database/models/User.js';
import { transferHandler } from '../feature/coin/transfer/index.js';
import { managementHandler } from '../feature/coin/management/index.js';
import { vipHandler } from '../feature/coin/vip/index.js';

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
            const { products, totalPages } = await getProducts(
              subcategoryId,
              1,
              COIN_CONFIG.SHOP_PRODUCTS_PER_PAGE
            );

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

        // Handle balo subcategory select menu
        if (customId === 'balo_subcategory_select') {
          try {
            const subcategoryName = interaction.values[0];

            // Import balo functions
            const baloModule = await import('../commands/coin/commands/balo.js');
            const {
              getInventoryCategories,
              getInventoryProducts,
              createInventoryEmbed,
              createNavigationButtons,
              createInventorySubcategorySelect
            } = baloModule;

            // Parse category from embed title (format: "Balo của [user] - [Category]")
            const embedTitle = interaction.message.embeds[0]?.title || '';
            const categoryNameMatch = embedTitle.match(/Balo của .+ - (.+)/);
            if (!categoryNameMatch) {
              if (!interaction.replied && !interaction.deferred) {
                await interaction.reply({
                  content: '❌ Không thể xác định danh mục!',
                  flags: MessageFlags.Ephemeral
                });
              }
              return;
            }

            const categoryName = categoryNameMatch[1];

            // Get user's inventory categories
            const categories = await getInventoryCategories(interaction.user.id);

            // Find category by name
            const category = categories.find(
              cat => cat.name.toLowerCase() === categoryName.toLowerCase()
            );
            if (!category) {
              if (!interaction.replied && !interaction.deferred) {
                await interaction.reply({
                  content: '❌ Không tìm thấy danh mục!',
                  flags: MessageFlags.Ephemeral
                });
              }
              return;
            }

            // Get products for selected subcategory
            const { products, totalPages } = await getInventoryProducts(
              interaction.user.id,
              subcategoryName,
              1,
              COIN_CONFIG.SHOP_PRODUCTS_PER_PAGE
            );

            // Create embed and components
            const newEmbed = createInventoryEmbed(
              products,
              category.name,
              subcategoryName,
              1,
              totalPages,
              interaction.user
            );
            const newSubcategorySelect = createInventorySubcategorySelect(
              Array.from(category.subcategories.values()),
              subcategoryName
            );

            const components =
              totalPages > 1
                ? [createNavigationButtons(1, totalPages, subcategoryName), newSubcategorySelect]
                : [newSubcategorySelect];

            // Update message
            await interaction.update({
              embeds: [newEmbed],
              components: components
            });
          } catch (error) {
            console.error('Balo select menu error:', error);

            // Check if interaction is still valid before responding
            if (!interaction.replied && !interaction.deferred) {
              try {
                await interaction.reply({
                  content: '❌ Có lỗi xảy ra khi xử lý yêu cầu!',
                  flags: MessageFlags.Ephemeral
                });
              } catch {
                // If reply fails, try followUp
                try {
                  await interaction.followUp({
                    content: '❌ Có lỗi xảy ra khi xử lý yêu cầu!',
                    ephemeral: true
                  });
                } catch (followUpError) {
                  console.error('Failed to send error response:', followUpError);
                }
              }
            }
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
      // VIP BUTTONS
      // ============================================
      if (customId.startsWith('vip_')) {
        const handled = await vipHandler.handleInteraction(interaction);
        if (handled) return;
      }

      // ============================================
      // SHOP BUTTONS
      // ============================================
      if (customId.startsWith('shop_')) {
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
            const { totalPages } = await getProducts(
              subcategory._id,
              1,
              COIN_CONFIG.SHOP_PRODUCTS_PER_PAGE
            );
            if (currentPage < totalPages) {
              newPage = currentPage + 1;
            } else {
              return; // Already at last page
            }
          } else if (action === 'last') {
            // Get total pages for current subcategory
            const shopModule = await import('../commands/coin/commands/shop.js');
            const { getProducts } = shopModule;
            const { totalPages } = await getProducts(
              subcategory._id,
              1,
              COIN_CONFIG.SHOP_PRODUCTS_PER_PAGE
            );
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
            const { products, totalPages } = await getProducts(
              subcategory._id,
              newPage,
              COIN_CONFIG.SHOP_PRODUCTS_PER_PAGE
            );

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

      // Handle balo navigation buttons
      if (customId.startsWith('balo_')) {
        try {
          // Import balo functions
          const baloModule = await import('../commands/coin/commands/balo.js');
          const {
            getInventoryCategories,
            getInventoryProducts,
            createInventoryEmbed,
            createNavigationButtons,
            createInventorySubcategorySelect
          } = baloModule;

          // Get user's inventory categories
          const categories = await getInventoryCategories(interaction.user.id);

          // Parse action and subcategoryId from customId (format: balo_action_subcategoryId)
          const customIdParts = customId.split('_');
          if (customIdParts.length < 3) {
            if (!interaction.replied && !interaction.deferred) {
              await interaction.reply({
                content: '❌ Lỗi định dạng button!',
                flags: MessageFlags.Ephemeral
              });
            }
            return;
          }

          const action = customIdParts[1];
          const subcategoryId = customIdParts[2];

          // Find subcategory by ID across all categories
          let subcategory = null;
          let category = null;

          for (const cat of categories) {
            const foundSub = Array.from(cat.subcategories.values()).find(
              sub => sub._id.toString() === subcategoryId
            );
            if (foundSub) {
              subcategory = foundSub;
              category = cat;
              break;
            }
          }

          if (!subcategory) {
            if (!interaction.replied && !interaction.deferred) {
              await interaction.reply({
                content: '❌ Không tìm thấy danh mục con!',
                flags: MessageFlags.Ephemeral
              });
            }
            return;
          }

          // Parse current page from embed footer (format: "Trang currentPage/totalPages")
          const embedFooter = interaction.message.embeds[0]?.footer?.text || '';
          const pageMatch = embedFooter.match(/Trang (\d+)\/(\d+)/);
          const currentPage = pageMatch ? parseInt(pageMatch[1]) : 1;
          const totalPages = pageMatch ? parseInt(pageMatch[2]) : 1;

          // Calculate new page based on action
          let newPage = currentPage;
          switch (action) {
            case 'first':
              newPage = 1;
              break;
            case 'prev':
              newPage = Math.max(1, currentPage - 1);
              break;
            case 'next':
              newPage = Math.min(totalPages, currentPage + 1);
              break;
            case 'last':
              newPage = totalPages;
              break;
            default:
              newPage = 1;
          }

          // Update embed if page changed
          const { products } = await getInventoryProducts(
            interaction.user.id,
            subcategory.name,
            newPage,
            COIN_CONFIG.SHOP_PRODUCTS_PER_PAGE
          );

          // Create new embed and components
          const newEmbed = createInventoryEmbed(
            products,
            category.name,
            subcategory.name,
            newPage,
            totalPages,
            interaction.user
          );
          const newSubcategorySelect = createInventorySubcategorySelect(
            Array.from(category.subcategories.values()),
            subcategory.name
          );

          const components =
            totalPages > 1
              ? [
                  createNavigationButtons(newPage, totalPages, subcategory.name),
                  newSubcategorySelect
                ]
              : [newSubcategorySelect];

          // Update message
          await interaction.update({
            embeds: [newEmbed],
            components: components
          });
        } catch (error) {
          console.error('Balo button error:', error);

          // Check if interaction is still valid before responding
          if (!interaction.replied && !interaction.deferred) {
            try {
              await interaction.reply({
                content: '❌ Có lỗi xảy ra khi xử lý yêu cầu!',
                flags: MessageFlags.Ephemeral
              });
            } catch {
              // If reply fails, try followUp
              try {
                await interaction.followUp({
                  content: '❌ Có lỗi xảy ra khi xử lý yêu cầu!',
                  ephemeral: true
                });
              } catch (followUpError) {
                console.error('Failed to send error response:', followUpError);
              }
            }
          }
        }
        return;
      }

      // ============================================
      // VIP BUTTONS
      // ============================================
      if (customId.startsWith('vip_')) {
        try {
          await interaction.deferUpdate();

          const { processVipUpgrade } = await import('../commands/coin/commands/vip.js');

          if (customId.startsWith('vip_upgrade_')) {
            // vip_upgrade_{userId}
            const parts = customId.split('_');
            const userId = parts[2];

            console.log('VIP upgrade button clicked:', customId);
            console.log('Parsed userId:', userId, 'Current user:', interaction.user.id);

            // Verify user
            if (interaction.user.id !== userId) {
              console.log('User verification failed');
              await interaction.followUp({
                content: '❌ Bạn không thể thực hiện hành động này!',
                flags: MessageFlags.Ephemeral
              });
              return;
            }

            // Get user's next VIP level
            const userDoc = await User.findOne({ userId }).select('vipLevel').lean();
            const currentVipLevel = userDoc?.vipLevel || 0;
            const nextVipLevel = currentVipLevel + 1;

            const { handleVipUpgradeConfirmation } = await import(
              '../commands/coin/commands/vip.js'
            );
            await handleVipUpgradeConfirmation(interaction, nextVipLevel.toString(), userId);
          } else if (customId.startsWith('vip_confirm_')) {
            // vip_confirm_{userId}_{targetVipLevel}
            const parts = customId.split('_');
            const userId = parts[2];
            const targetVipLevel = parseInt(parts[3]);

            if (interaction.user.id !== userId) {
              await interaction.reply({
                content: '❌ Bạn không thể thực hiện hành động này!',
                flags: MessageFlags.Ephemeral
              });
              return;
            }

            await processVipUpgrade(interaction, targetVipLevel, userId);
          } else if (customId.startsWith('vip_first_')) {
            // vip_first_{userId}
            const parts = customId.split('_');
            const userIdNav = parts[2];

            if (interaction.user.id !== userIdNav) {
              await interaction.followUp({
                content: '❌ Bạn không thể thực hiện hành động này!',
                flags: MessageFlags.Ephemeral
              });
              return;
            }

            const { updateVipEmbed } = await import('../commands/coin/commands/vip.js');
            const { embed, components } = await updateVipEmbed(userIdNav, 1);
            await interaction.editReply({ embeds: [embed], components: components });
          } else if (customId.startsWith('vip_prev_')) {
            // vip_prev_{userId}
            const parts = customId.split('_');
            const userIdNav = parts[2];

            if (interaction.user.id !== userIdNav) {
              await interaction.followUp({
                content: '❌ Bạn không thể thực hiện hành động này!',
                flags: MessageFlags.Ephemeral
              });
              return;
            }

            // Get current page from footer
            const currentPage = parseInt(
              interaction.message.embeds[0].footer?.text?.split('/')[0]?.split(' ')[1] || '1'
            );
            const newPage = Math.max(1, currentPage - 1);

            const { updateVipEmbed } = await import('../commands/coin/commands/vip.js');
            const { embed, components } = await updateVipEmbed(userIdNav, newPage);
            await interaction.editReply({ embeds: [embed], components: components });
          } else if (customId.startsWith('vip_next_')) {
            // vip_next_{userId}
            const parts = customId.split('_');
            const userIdNav = parts[2];

            if (interaction.user.id !== userIdNav) {
              await interaction.followUp({
                content: '❌ Bạn không thể thực hiện hành động này!',
                flags: MessageFlags.Ephemeral
              });
              return;
            }

            // Get current page from footer
            const footerText = interaction.message.embeds[0].footer?.text || '';
            const totalPages = parseInt(footerText.split('/')[1] || '1');
            const currentPage = parseInt(footerText.split('/')[0]?.split(' ')[1] || '1');
            const newPage = Math.min(totalPages, currentPage + 1);

            const { updateVipEmbed } = await import('../commands/coin/commands/vip.js');
            const { embed, components } = await updateVipEmbed(userIdNav, newPage);
            await interaction.editReply({ embeds: [embed], components: components });
          } else if (customId.startsWith('vip_last_')) {
            // vip_last_{userId}
            const parts = customId.split('_');
            const userIdNav = parts[2];

            if (interaction.user.id !== userIdNav) {
              await interaction.followUp({
                content: '❌ Bạn không thể thực hiện hành động này!',
                flags: MessageFlags.Ephemeral
              });
              return;
            }

            // Get total pages from footer
            const totalPages = parseInt(
              interaction.message.embeds[0].footer?.text?.split('/')[1] || '1'
            );

            const { updateVipEmbed } = await import('../commands/coin/commands/vip.js');
            const { embed, components } = await updateVipEmbed(userIdNav, totalPages);
            await interaction.editReply({ embeds: [embed], components: components });
          } else if (customId.startsWith('vip_cancel_')) {
            // vip_cancel_{userId}
            const parts = customId.split('_');
            const userId = parts[2];

            if (interaction.user.id !== userId) {
              await interaction.reply({
                content: '❌ Bạn không thể thực hiện hành động này!',
                flags: MessageFlags.Ephemeral
              });
              return;
            }

            const cancelEmbed = {
              title: '❌ Đã hủy',
              description: 'Bạn đã hủy nâng cấp VIP.',
              color: 0xff0000
            };

            await interaction.editReply({ embeds: [cancelEmbed], components: [] });
          }
        } catch (error) {
          logger.error('VIP button interaction error', error, {
            module: 'VipInteraction',
            function: 'handleButton',
            user: interaction.user?.id,
            customId: customId
          });

          await interaction.followUp({
            content: '❌ Có lỗi xảy ra khi xử lý yêu cầu VIP!',
            flags: MessageFlags.Ephemeral
          });
        }
        return;
      }

      // ============================================
      // BUY BUTTONS
      // ============================================
      if (customId.startsWith('buy_')) {
        try {
          await interaction.deferUpdate();

          // Parse button data
          const parts = customId.split('_');
          const action = parts[1]; // confirm or cancel
          const userId = parts[2];

          // Only allow the original command user to interact
          if (interaction.user.id !== userId) {
            await interaction.followUp({
              content: '❌ Chỉ người dùng lệnh mới có thể thao tác với giao dịch này!',
              flags: MessageFlags.Ephemeral
            });
            return;
          }

          if (action === 'cancel') {
            // Cancel purchase
            const cancelEmbed = createErrorEmbed({
              title: 'Đã hủy giao dịch',
              description: 'Giao dịch mua hàng đã được hủy thành công.'
            });

            await interaction.editReply({
              embeds: [cancelEmbed],
              components: [] // Remove buttons
            });

            logger.info('Purchase cancelled by user', {
              module: 'BuyCommand',
              function: 'handleCancel',
              user: interaction.user.id
            });
          } else if (action === 'confirm') {
            // Process purchase
            const productCode = parts[3];
            const quantity = parseInt(parts[4]);

            // Import required models
            const { ShopProduct, ShopProductVersion, ShopPurchase, User } = await import(
              '../database/models/index.js'
            );

            // Get product
            const product = await ShopProduct.findOne({ code: productCode });
            if (!product) {
              const errorEmbed = createErrorEmbed({
                title: 'Lỗi hệ thống',
                description: 'Sản phẩm không còn tồn tại!'
              });
              await interaction.editReply({
                embeds: [errorEmbed],
                components: []
              });
              return;
            }

            // Get product versions
            const productVersions = await ShopProductVersion.find({ productId: product._id });

            // Calculate total cost
            const totalCost = product.price * quantity;

            // Get and update user balance
            const user = await User.findOne({ userId: interaction.user.id });
            if (!user || user.coins < totalCost) {
              const errorEmbed = createErrorEmbed({
                title: 'Lỗi hệ thống',
                description: 'Không đủ coin hoặc tài khoản không tồn tại!'
              });
              await interaction.editReply({
                embeds: [errorEmbed],
                components: []
              });
              return;
            }

            // Generate random versions if product has versions
            let selectedVersions = [];
            const hasVersions = productVersions && productVersions.length > 0;

            if (hasVersions) {
              // Random select versions for each quantity
              for (let i = 0; i < quantity; i++) {
                const randomVersion =
                  productVersions[Math.floor(Math.random() * productVersions.length)];
                selectedVersions.push(randomVersion);
              }

              // Group versions for display
              const versionCounts = {};
              selectedVersions.forEach(version => {
                versionCounts[version.versionName] = (versionCounts[version.versionName] || 0) + 1;
              });

              // Create gradual reveal effect for versions
              const finalVersions = [];

              // Build final version list
              Object.entries(versionCounts).forEach(([versionName, count]) => {
                finalVersions.push(`★ ${versionName}${count > 1 ? ` (x${count})` : ''}`);
              });

              // Start with "Phiên bản nhận được" + "Đang mở túi mù..."
              let revealedVersions = [];
              let currentVersionDetails = '\n\n**Phiên bản nhận được**\n*Đang mở túi mù...*';

              // Create initial embed
              const initialSuccessEmbed = createSuccessEmbed({
                title: 'Mua hàng thành công!',
                description: `Bạn đã mua thành công **${product.name}**!${currentVersionDetails}`,
                fields: [
                  {
                    name: 'Số lượng',
                    value: `**${quantity}**`,
                    inline: false
                  },
                  {
                    name: 'Thành tiền',
                    value: `**${totalCost.toLocaleString()}** ${COIN_CONFIG.EMOJI_MIXX_COIN}`,
                    inline: false
                  },
                  {
                    name: 'Số dư mới',
                    value: `**${(user.coins - totalCost).toLocaleString()}** ${COIN_CONFIG.EMOJI_MIXX_COIN}`,
                    inline: false
                  },
                  {
                    name: 'Thu nhập hàng ngày',
                    value: `+**${(product.dailyIncome * quantity).toLocaleString()}** ${COIN_CONFIG.EMOJI_MIXX_COIN}`,
                    inline: false
                  },
                  {
                    name: 'Thu nhập hiện tại',
                    value: `**${(user.dailyIncome + product.dailyIncome * quantity).toLocaleString()}** ${COIN_CONFIG.EMOJI_MIXX_COIN}`,
                    inline: false
                  }
                ]
              });

              await interaction.editReply({
                embeds: [initialSuccessEmbed],
                components: []
              });

              // Reveal versions one by one
              for (let i = 0; i < finalVersions.length; i++) {
                await new Promise(resolve => setTimeout(resolve, 800)); // 0.8s delay between reveals

                revealedVersions.push(finalVersions[i]);

                // Build current version display
                let versionDisplay = '**Phiên bản nhận được**';
                revealedVersions.forEach(version => {
                  versionDisplay += `\n${version}`;
                });

                // Still showing "Đang mở túi mù..." if not the last version
                if (i < finalVersions.length - 1) {
                  versionDisplay += '\n*Đang mở túi mù...*';
                }

                currentVersionDetails = `\n\n${versionDisplay}`;

                const updatedEmbed = createSuccessEmbed({
                  title: 'Mua hàng thành công!',
                  description: `Bạn đã mua thành công **${product.name}**!${currentVersionDetails}`,
                  fields: [
                    {
                      name: 'Số lượng',
                      value: `**${quantity}**`,
                      inline: false
                    },
                    {
                      name: 'Thành tiền',
                      value: `**${totalCost.toLocaleString()}** ${COIN_CONFIG.EMOJI_MIXX_COIN}`,
                      inline: false
                    },
                    {
                      name: 'Số dư mới',
                      value: `**${user.coins.toLocaleString()}** ${COIN_CONFIG.EMOJI_MIXX_COIN}`,
                      inline: false
                    },
                    {
                      name: 'Thu nhập hàng ngày',
                      value: `+**${(product.dailyIncome * quantity).toLocaleString()}** ${COIN_CONFIG.EMOJI_MIXX_COIN}`,
                      inline: false
                    },
                    {
                      name: 'Thu nhập hiện tại',
                      value: `**${(user.dailyIncome + product.dailyIncome * quantity).toLocaleString()}** ${COIN_CONFIG.EMOJI_MIXX_COIN}`,
                      inline: false
                    }
                  ]
                });

                await interaction.editReply({
                  embeds: [updatedEmbed],
                  components: []
                });
              }
            }

            // Start transaction
            const session = await ShopPurchase.startSession();
            session.startTransaction();

            try {
              // Prepare cart items for proper aggregation
              const cartItems = [];

              if (hasVersions && selectedVersions.length > 0) {
                // Group versions by versionId for quantity aggregation
                const versionGroups = {};
                selectedVersions.forEach(version => {
                  const key = version._id.toString();
                  versionGroups[key] = (versionGroups[key] || 0) + 1;
                });

                // Create cart items grouped by version
                Object.entries(versionGroups).forEach(([versionId, qty]) => {
                  cartItems.push({
                    productId: product._id,
                    productVersionId: versionId,
                    quantity: qty
                  });
                });
              } else {
                // No versions, single cart item
                cartItems.push({
                  productId: product._id,
                  productVersionId: null,
                  quantity: quantity
                });
              }

              // Create purchase using ShopService
              const { shopService } = await import('../commands/coin/services/index.js');
              const purchaseResult = await shopService.createPurchase(
                interaction.user.id,
                cartItems
              );

              if (!purchaseResult.success) {
                throw new Error(purchaseResult.error || 'Failed to create purchase');
              }

              // Update user balance and daily income
              user.coins -= totalCost;
              user.dailyIncome += product.dailyIncome * quantity;
              await user.save({ session });

              // Create transaction record
              await transactionService.logTransaction({
                fromUserId: interaction.user.id, // User spending money
                toUserId: null, // System receiving money
                type: 'shop_purchase', // New type for shop purchases
                amount: totalCost, // Positive amount for deduction
                description: `${product.name}|${quantity}`
              });

              await session.commitTransaction();

              logger.info(
                `Purchase successful: ${interaction.user.username} bought ${quantity}x ${product.name}`,
                {
                  module: 'BuyCommand',
                  function: 'handleConfirm',
                  user: interaction.user.id,
                  productCode: productCode,
                  quantity: quantity,
                  totalCost: totalCost
                }
              );

              // Invalidate inventory cache for this user
              const inventoryCacheKey = `inventory_${interaction.user.id}`;
              shopCache.invalidate(inventoryCacheKey);

              // Show success embed (only for products without versions, products with versions already showed during reveal)
              if (!hasVersions) {
                const successEmbed = createSuccessEmbed({
                  title: 'Mua hàng thành công!',
                  description: `Bạn đã mua thành công **${product.name}**!`,
                  fields: [
                    {
                      name: 'Số lượng',
                      value: `**${quantity}**`,
                      inline: false
                    },
                    {
                      name: 'Thành tiền',
                      value: `**${totalCost.toLocaleString()}** ${COIN_CONFIG.EMOJI_MIXX_COIN}`,
                      inline: false
                    },
                    {
                      name: 'Số dư mới',
                      value: `**${user.coins.toLocaleString()}** ${COIN_CONFIG.EMOJI_MIXX_COIN}`,
                      inline: false
                    },
                    {
                      name: 'Thu nhập hàng ngày',
                      value: `+**${(product.dailyIncome * quantity).toLocaleString()}** ${COIN_CONFIG.EMOJI_MIXX_COIN}`,
                      inline: false
                    },
                    {
                      name: 'Thu nhập hiện tại',
                      value: `**${(user.dailyIncome + product.dailyIncome * quantity).toLocaleString()}** ${COIN_CONFIG.EMOJI_MIXX_COIN}`,
                      inline: false
                    }
                  ]
                });

                await interaction.editReply({
                  embeds: [successEmbed],
                  components: []
                });
              }
            } catch (dbError) {
              await session.abortTransaction();

              const errorEmbed = createErrorEmbed({
                title: 'Lỗi giao dịch',
                description: 'Có lỗi xảy ra trong quá trình thanh toán. Vui lòng thử lại!'
              });
              await interaction.editReply({
                embeds: [errorEmbed],
                components: []
              });

              logger.error('Purchase transaction failed', dbError, {
                module: 'BuyCommand',
                function: 'handleConfirm',
                user: interaction.user.id,
                productCode: productCode
              });
            } finally {
              session.endSession();
            }
          }
        } catch (error) {
          logger.error('Buy button interaction error', error, {
            module: 'BuyCommand',
            function: 'handleButton',
            user: interaction.user?.id,
            customId: customId
          });

          const errorEmbed = createErrorEmbed({
            title: 'Lỗi hệ thống',
            description: 'Có lỗi xảy ra khi xử lý giao dịch!'
          });

          if (!interaction.replied && !interaction.deferred) {
            await interaction.reply({
              embeds: [errorEmbed],
              flags: MessageFlags.Ephemeral
            });
          } else {
            await interaction.followUp({
              embeds: [errorEmbed],
              flags: MessageFlags.Ephemeral
            });
          }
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
