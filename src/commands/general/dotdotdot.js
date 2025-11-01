export default {
  name: '..',
  aliases: ['...', '.....'],
  description: 'Khắc chế Táo',

  async execute(message, args) {
    try {
      if (args.length > 0) return;
      const messages = [
        '... ít thôi!!!',
        '... quài zậy!!!',
        'bị dở à, cứ ... làm chi zậy!!!',
        'đánh cho giờ, cứ ... làm cái gì',
      ];
      message.reply(messages[Math.floor(Math.random() * messages.length)]);
    } catch (error) {
      console.error('❌ Lỗi lệnh dot:', error);
    }
  },
};
