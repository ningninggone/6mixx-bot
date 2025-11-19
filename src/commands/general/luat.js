import { ActionRowBuilder, StringSelectMenuBuilder } from 'discord.js';
import { createErrorEmbed, createInfoEmbed } from '../../utils/createEmbed.js';
import { MESSAGES } from './utils/messages.js';
import { logger } from '../../utils/logger.js';

// Dữ liệu các luật
export const LUAT_DATA = {
  1: {
    category: 'VI PHẠM NHẸ',
    title: '🔸1. Gây nhiễu, làm loãng cuộc trò chuyện',
    content: `- Gửi nhiều tin nhắn liên tục trong thời gian ngắn (spam tin nhắn, ví dụ: 5+ tin nhắn giống nhau trong 1 phút), làm gián đoạn và gây khó khăn cho việc theo dõi.
- Lặp lại biểu tượng cảm xúc (emoji) quá mức (ví dụ: gửi 5+ emoji liên tục), gây phiền nhiễu và làm giảm trải nghiệm chung.
- Kéo dài ký tự vô nghĩa (ví dụ: heeeeeelllloooo), khiến nội dung khó đọc và gây rối mắt.
- Gửi ảnh, video, file không liên quan hoặc có khả năng gây khó chịu, ảnh hưởng tiêu cực đến trải nghiệm của mọi người.
- Sử dụng BOT sai mục đích, spam BOT hoặc lạm dụng tại các kênh không được phép.
- Mọi hành vi cố ý phá rối, làm gián đoạn, gây mất trật tự đều bị xử lý nghiêm.`
  },
  2: {
    category: 'VI PHẠM NHẸ',
    title: '🔸2. Trò chuyện sai chủ đề hoặc sai kênh',
    content: `- Bàn luận hoặc nhắc tên nghệ sĩ, nhóm nhạc ngoài NMIXX tại các kênh không được phép (ngoại trừ kênh <#1397451005964193802>).
- Tại kênh <#1397451005964193802>, hạn chế bàn luận, tuyệt đối không phát ngôn tiêu cực hoặc gây kích động.
- Đăng ảnh, đường dẫn hoặc nội dung không phù hợp với chủ đề của kênh.
- Lặp lại hành vi hoặc không tôn trọng chủ đề, làm mất trật tự chung.`
  },
  3: {
    category: 'VI PHẠM NHẸ',
    title: '🔸3. Tên hiển thị hoặc ảnh đại diện không phù hợp',
    content: `- Sử dụng tên hoặc avatar dễ gây hiểu lầm.
- Tên hoặc avatar gây hiểu nhầm là thành viên ban quản trị hoặc nhân viên máy chủ.`
  },
  4: {
    category: 'VI PHẠM NHẸ',
    title: '🔸4. Quảng cáo hoặc chia sẻ đường dẫn không được phép',
    content: `- Gửi link máy chủ Discord khác, link kênh cá nhân, trang quyên góp, link mời theo dõi hoặc các liên kết không được phê duyệt bởi ban quản trị.
- Quảng cáo dịch vụ, sản phẩm, kênh YouTube, TikTok, Facebook hoặc các nền tảng khác mà không có sự đồng ý.`
  },
  5: {
    category: 'VI PHẠM NHẸ',
    title: '🔸5. Đăng nội dung từ nguồn tin bị cấm',
    content: `- Đăng bài viết, hình ảnh, video hoặc trích dẫn từ các nguồn đã bị máy chủ cấm như **VKR, K Crush, Lạc Sâu Bích, Kboo, Kbuzz, Koreaboo, AllKPop (AKP),...**
- Đăng nội dung bịa đặt, thiếu kiểm chứng, gây tranh cãi hoặc làm mất hòa khí máy chủ.`
  },
  6: {
    category: 'VI PHẠM NHẸ',
    title: '🔸6. Đăng nội dung từ ứng dụng Bubble',
    content: `- Tuyệt đối không đăng ảnh chụp màn hình tin nhắn hoặc hình ảnh (bao gồm ảnh do idol gửi) từ ứng dụng Bubble.
- Nếu cần trích dẫn, chỉ sao chép nội dung dạng chữ, đảm bảo không làm sai lệch hoặc xuyên tạc ý nghĩa gốc.`
  },
  7: {
    category: 'VI PHẠM NHẸ',
    title: '🔸7. Hành vi thiếu tôn trọng, gây khó chịu cho thành viên khác',
    content: `- Cấm sử dụng lời nói, biệt danh, cách xưng hô nhằm mục đích làm phiền, chọc tức hoặc quấy rối tinh thần.
- Không được bắt ép hoặc yêu cầu thành viên khác phải gọi theo cách không mong muốn.
- Cấm lan truyền, cổ vũ các hành vi gây mất tôn trọng cá nhân hoặc xúc phạm gián tiếp.
- Các hành vi làm phiền, quấy rối tinh thần, gây mất bình tĩnh hoặc ảnh hưởng tiêu cực đến không khí chung.`
  },
  8: {
    category: 'VI PHẠM NGHIÊM TRỌNG',
    title: '🔸8. Phân biệt đối xử, công kích nghiêm trọng',
    content: `- Kỳ thị về giới tính, chủng tộc, tôn giáo, vùng miền, xu hướng tính dục, khả năng thể chất, ngoại hình hoặc các đặc điểm cá nhân khác.
- Xúc phạm nghiêm trọng cá nhân, thần tượng hoặc thành viên máy chủ bằng lời lẽ thù địch hoặc xúc phạm nặng nề.`
  },
  9: {
    category: 'VI PHẠM NGHIÊM TRỌNG',
    title: '🔸9. Sử dụng ngôn từ quấy rối, khiêu dâm hoặc đăng nội dung nhạy cảm',
    content: `- Dùng ngôn từ dung tục, gạ gẫm, ám chỉ tình dục hoặc mô tả hành vi nhạy cảm một cách công khai hoặc riêng tư.
- Gửi tin nhắn quấy rối, làm phiền người khác qua kênh công khai hoặc tin nhắn riêng (DM).
- Đăng tải hình ảnh, video, link hoặc tài liệu có nội dung khiêu dâm, 18+, bạo lực quá mức hoặc mang tính nhạy cảm khác.
- Tên hoặc avatar mang nội dung tương tự.`
  },
  10: {
    category: 'VI PHẠM NGHIÊM TRỌNG',
    title: '🔸10. Thảo luận hoặc ám chỉ chính trị',
    content: `- Bàn luận về chính trị, đảng phái, nhà nước hoặc các vấn đề nhạy cảm trong và ngoài nước.
- Sử dụng hình ảnh, biểu tượng hoặc câu chữ mang ẩn ý chính trị gây tranh cãi.`
  },
  11: {
    category: 'VI PHẠM NGHIÊM TRỌNG',
    title: '🔸11. Cá độ, tổ chức kèo, cờ bạc',
    content: `- Tổ chức, kêu gọi hoặc tham gia cá độ, đặt cược tiền, quà tặng, vật phẩm giá trị,... trong máy chủ hoặc liên quan máy chủ.
- Bàn luận về cờ bạc, các nền tảng đặt cược trực tuyến hoặc offline.`
  },
  12: {
    category: 'VI PHẠM NGHIÊM TRỌNG',
    title: '🔸12. Tiết lộ thông tin cá nhân trái phép',
    content: `- Công khai hoặc chia sẻ thông tin cá nhân (tên thật, số điện thoại, địa chỉ, email, tài khoản mạng xã hội,…) của thành viên khác mà không có sự đồng ý rõ ràng.
- Việc này bao gồm cả đùa giỡn hoặc chia sẻ từ nguồn khác cũng bị nghiêm cấm.`
  },
  13: {
    category: 'VI PHẠM NGHIÊM TRỌNG',
    title: '🔸13. Cố ý lách luật hoặc vi phạm có chủ đích',
    content: `- Sử dụng tài khoản phụ để né xử lý hoặc che giấu hành vi vi phạm.
- Thay đổi tên, avatar, đăng tải hình ảnh hoặc file nhằm né bộ lọc từ khóa cấm hoặc nội dung vi phạm.
- Giả vờ đùa để truyền tải nội dung cấm hoặc khiêu khích quản trị viên.
- Dùng bot spam, công cụ chỉnh sửa ảnh hoặc các kỹ thuật khác để phá hoại hoặc lách luật.
- Cố tình dùng ký tự đặc biệt, lỗi chính tả hoặc cách viết sáng tạo để né bộ lọc từ cấm.`
  },
  14: {
    category: 'VI PHẠM NGHIÊM TRỌNG',
    title: '🔸14. Vi phạm bảo mật và an toàn',
    content: `- Đăng tải hoặc khuyến khích sử dụng phần mềm vi phạm bản quyền, virus, file độc hại, link lừa đảo hoặc công cụ hack.
- Chia sẻ nội dung có thể gây hại cho thiết bị hoặc tài khoản của thành viên khác.`
  }
};

export default {
  name: 'luat',
  aliases: ['law', 'rule'],
  description: 'Hiển thị luật tương ứng với số được nhập (1-14)',

  async execute(message, args) {
    try {
      // Kiểm tra số luật
      if (!args || args.length === 0) {
        return message.reply({
          embeds: [
            createErrorEmbed({
              title: MESSAGES.LUAT.INVALID_NUMBER.TITLE,
              description: MESSAGES.LUAT.INVALID_NUMBER.DESCRIPTION
            })
          ]
        });
      }

      // Xử lý lệnh .luat all
      if (args[0].toLowerCase() === 'all') {
        // Hiển thị luật đầu tiên
        const firstLawData = LUAT_DATA[1];
        const embedColor = firstLawData.category.includes('NGHIÊM TRỌNG') ? 0xff0000 : 0xffaa00;

        const embed = createInfoEmbed({
          title: `${firstLawData.category}`,
          description: `**${firstLawData.title}**\n\n${firstLawData.content}`,
          color: embedColor
        });

        // Tạo select menu với 14 options
        const selectMenu = new StringSelectMenuBuilder()
          .setCustomId('luat_select')
          .setPlaceholder('Chọn luật để xem...')
          .addOptions(
            Array.from({ length: 14 }, (_, i) => {
              const lawNum = i + 1;
              const lawData = LUAT_DATA[lawNum];
              return {
                label: `Luật ${lawNum}`,
                description: lawData.title.replace(/🔸\d+\.\s*/, '').substring(0, 100),
                value: lawNum.toString()
              };
            })
          );

        const row = new ActionRowBuilder().addComponents(selectMenu);

        await message.reply({
          embeds: [embed],
          components: [row]
        });
        return;
      }

      const lawNumber = parseInt(args[0], 10);

      // Kiểm tra số hợp lệ
      if (isNaN(lawNumber) || lawNumber < 1 || lawNumber > 14) {
        return message.reply({
          embeds: [
            createErrorEmbed({
              title: MESSAGES.LUAT.INVALID_NUMBER.TITLE,
              description: MESSAGES.LUAT.INVALID_NUMBER.DESCRIPTION
            })
          ]
        });
      }

      // Lấy dữ liệu luật
      const lawData = LUAT_DATA[lawNumber];
      if (!lawData) {
        return message.reply({
          embeds: [
            createErrorEmbed({
              title: MESSAGES.LUAT.NOT_FOUND.TITLE,
              description: MESSAGES.LUAT.NOT_FOUND.DESCRIPTION
            })
          ]
        });
      }

      // Xác định màu embed dựa trên category
      const embedColor = lawData.category.includes('NGHIÊM TRỌNG') ? 0xff0000 : 0xffaa00; // Đỏ cho nghiêm trọng, vàng cho nhẹ

      // Tạo embed
      const embed = createInfoEmbed({
        title: `${lawData.category}`,
        description: `**${lawData.title}**\n\n${lawData.content}`,
        color: embedColor
      });

      await message.reply({ embeds: [embed] });
    } catch (error) {
      logger.error('Lỗi lệnh luat', error, {
        module: 'LuatCommand',
        function: 'execute',
        user: message.author?.id
      });
      const errorEmbed = createErrorEmbed({
        title: MESSAGES.SYSTEM.ERROR.TITLE,
        description: MESSAGES.SYSTEM.ERROR.DESCRIPTION
      });
      await message.reply({ embeds: [errorEmbed] });
    }
  }
};
