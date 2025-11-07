import { createInfoEmbed } from '../../utils/createEmbed.js';

export default {
  name: 'coinhelp',
  aliases: ['chelp', 'coincommands'],
  description: 'Hướng dẫn sử dụng hệ thống coin',

  async execute(message) {
    const embed = createInfoEmbed({
      title: '🪙 HƯỚNG DẪN HỆ THỐNG COIN',
      description: 'Hệ thống coin ảo của server với cơ chế tự động và giao dịch.',
      fields: [
        {
          name: '💰 **Cơ chế nhận coin**',
          value:
            '• Mỗi user nhận **50 coin** khi chat, với cooldown **2 phút/user**\n' +
            '• Nhiều user có thể nhận coin **cùng lúc** trong cùng thời điểm\n' +
            '• Cache cooldown có TTL **24 giờ** để tối ưu memory\n' +
            '• Chỉ tính tin nhắn **không phải command** (không bắt đầu bằng `.`)\n' +
            '• **Không tính** trong kênh bị exclude hoặc user có role bị exclude',
          inline: false
        },
        {
          name: '🎮 **Commands cơ bản**',
          value:
            '• `.coinbalance` — Xem số coin của bạn\n' +
            '• `.coinbalance @user` — Xem số coin của người khác\n' +
            '• `.coinleaderboard` — Bảng xếp hạng coin (có nút điều hướng)\n' +
            '• `.coinleaderboard 2` — Xem trực tiếp trang 2 của bảng xếp hạng',
          inline: false
        },
        {
          name: '💸 **Chuyển coin**',
          value:
            '• `.cointransfer @user 100` — Chuyển 100 coin\n' +
            '• **Phí chuyển:** 5% (làm tròn xuống)\n' +
            '• **Tối thiểu:** 10 coin/lần\n' +
            '• **Ví dụ:** Chuyển 100 coin → Người nhận: 95 coin, Phí: 5 coin',
          inline: false
        },
        {
          name: '📊 **Lịch sử giao dịch**',
          value:
            '• `.coinlog` — Xem lịch sử của bạn\n' +
            '• `.coinlog incoming` — Chỉ giao dịch nhận vào\n' +
            '• `.coinlog outgoing` — Chỉ giao dịch chuyển đi\n' +
            '• `.coinlog @user` — Admin xem lịch sử của người khác',
          inline: false
        },
        {
          name: '⚙️ **Admin Commands** (chỉ Admin)',
          value:
            '• `.coinadd @user 500` — Thêm coin cho user\n' +
            '• `.coinremove @user 100` — Trừ coin của user\n' +
            '• `.coinsetup exclude channel #kênh` — Loại trừ kênh\n' +
            '• `.coinsetup exclude role @role` — Loại trừ role\n' +
            '• `.coinsetup list` — Xem cấu hình hiện tại',
          inline: false
        },
        {
          name: '📋 **Lưu ý**',
          value:
            '• Coin được lưu trữ **global** (dùng chung cho tất cả server)\n' +
            '• Mọi giao dịch đều được ghi lịch sử chi tiết\n' +
            '• Sử dụng emoji <:vnmixx_coin:1436212460431609927> để đại diện coin\n' +
            '• Hệ thống tự động backup và khôi phục khi bot restart',
          inline: false
        },
        {
          name: '🔍 **Tìm hiểu thêm**',
          value:
            '• `.help` — Xem tất cả commands\n' + '• `.helpadmin` — Xem admin commands (chỉ Admin)',
          inline: false
        }
      ]
    });

    await message.reply({ embeds: [embed] });
  }
};
