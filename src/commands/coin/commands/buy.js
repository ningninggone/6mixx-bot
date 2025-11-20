import { ActionRowBuilder, ButtonBuilder, ButtonStyle } from 'discord.js';
import { createInfoEmbed, createErrorEmbed } from '../../../utils/createEmbed.js';
import { ShopProduct, User } from '../../../database/models/index.js';
import { COIN_CONFIG } from '../utils/config.js';
import { logger } from '../../../utils/logger.js';

export default {
  name: 'buy',
  aliases: ['mua'],
  description: 'Mua sản phẩm từ cửa hàng MixxShop (.buy <mã> [số lượng])',

  async execute(message, args) {
    try {
      // Validation: Check product code provided
      const productCode = args[0]?.toUpperCase();

      if (!productCode) {
        const embed = createErrorEmbed({
          title: 'Thiếu thông tin',
          description:
            'Vui lòng cung cấp mã sản phẩm!\n\n**Cách sử dụng:** `.buy <mã sản phẩm> [số lượng]`\n**Ví dụ:** `.buy MV001` hoặc `.buy MV001 2`'
        });
        return message.reply({ embeds: [embed] });
      }

      // Parse quantity (optional, default to 1)
      const quantityStr = args[1];
      let quantity = 1; // Default quantity

      if (quantityStr) {
        quantity = parseInt(quantityStr);
        if (isNaN(quantity) || quantity < 1) {
          const embed = createErrorEmbed({
            title: 'Số lượng không hợp lệ',
            description:
              'Vui lòng nhập số lượng hợp lệ (tối thiểu 1)!\n\n**Cách sử dụng:** `.buy <mã sản phẩm> [số lượng]`\n**Ví dụ:** `.buy MV001` hoặc `.buy MV001 2`'
          });
          return message.reply({ embeds: [embed] });
        }
      }

      logger.info(
        `Buy command: ${message.author.username}, productCode: "${productCode}", quantity: ${quantity}`,
        {
          module: 'BuyCommand',
          function: 'execute',
          user: message.author.id
        }
      );

      // Find product by code
      const product = await ShopProduct.findOne({ code: productCode });
      if (!product) {
        const embed = createErrorEmbed({
          title: 'Sản phẩm không tồn tại',
          description: `Không tìm thấy sản phẩm với mã **${productCode}**!\n\nSử dụng lệnh \`.shop\` để xem danh sách sản phẩm và mã của chúng.`
        });
        return message.reply({ embeds: [embed] });
      }

      // Product versions will be checked during actual purchase in button handler
      // const hasVersions = await ShopProductVersion.countDocuments({ productId: product._id }) > 0;

      // Calculate total cost
      const totalCost = product.price * quantity;

      // Get user balance
      const user = await User.findOne({ userId: message.author.id });
      if (!user) {
        const embed = createErrorEmbed({
          title: 'Người dùng chưa đăng ký',
          description: 'Bạn chưa có tài khoản coin! Hãy sử dụng lệnh khác để đăng ký trước.'
        });
        return message.reply({ embeds: [embed] });
      }

      const currentBalance = user.balance || 0;
      const newBalance = currentBalance - totalCost;

      // Check if user has enough balance
      if (currentBalance < totalCost) {
        const shortBy = totalCost - currentBalance;
        const embed = createErrorEmbed({
          title: 'Không đủ coin',
          description: `Bạn cần **${totalCost.toLocaleString()}** ${COIN_CONFIG.EMOJI_MIXX_COIN} nhưng chỉ có **${currentBalance.toLocaleString()}** ${COIN_CONFIG.EMOJI_MIXX_COIN}.\n\n**Thiếu:** ${shortBy.toLocaleString()} ${COIN_CONFIG.EMOJI_MIXX_COIN}`
        });
        return message.reply({ embeds: [embed] });
      }

      // Create confirmation embed
      const confirmEmbed = createInfoEmbed({
        title: 'Xác nhận mua hàng',
        description: `Bạn có đồng ý mua **${product.name}** không?`,
        fields: [
          {
            name: '🏷️ Sản phẩm',
            value: `**${product.name}**\nMã: **${product.code}**`,
            inline: false
          },
          {
            name: '📦 Số lượng',
            value: `**${quantity}**`,
            inline: true
          },
          {
            name: '💰 Thành tiền',
            value: `**${totalCost.toLocaleString()}** ${COIN_CONFIG.EMOJI_MIXX_COIN}`,
            inline: true
          },
          {
            name: '💵 Số dư hiện tại',
            value: `**${currentBalance.toLocaleString()}** ${COIN_CONFIG.EMOJI_MIXX_COIN}`,
            inline: true
          },
          {
            name: '💵 Số dư sau thanh toán',
            value: `**${newBalance.toLocaleString()}** ${COIN_CONFIG.EMOJI_MIXX_COIN}`,
            inline: true
          }
        ],
        footer: {
          text: 'Nhấn "Thanh toán" để xác nhận hoặc "Hủy" để hủy giao dịch'
        }
      });

      // Create buttons
      const buttons = new ActionRowBuilder().addComponents(
        new ButtonBuilder()
          .setCustomId(`buy_confirm_${message.author.id}_${productCode}_${quantity}`)
          .setLabel('💳 Thanh toán')
          .setStyle(ButtonStyle.Success),
        new ButtonBuilder()
          .setCustomId(`buy_cancel_${message.author.id}`)
          .setLabel('❌ Hủy')
          .setStyle(ButtonStyle.Danger)
      );

      await message.reply({
        embeds: [confirmEmbed],
        components: [buttons]
      });
    } catch (error) {
      logger.error('Lỗi lệnh buy', error, {
        module: 'BuyCommand',
        function: 'execute',
        user: message.author?.id
      });
      const errorEmbed = createErrorEmbed({
        title: 'Lỗi hệ thống',
        description: 'Có lỗi xảy ra khi xử lý yêu cầu mua hàng!'
      });
      await message.reply({ embeds: [errorEmbed] });
    }
  }
};
