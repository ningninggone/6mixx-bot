import { ActionRowBuilder, StringSelectMenuBuilder } from 'discord.js';
import { createErrorEmbed, createInfoEmbed } from '../../utils/createEmbed.js';
import { MESSAGES } from './utils/messages.js';
import { logger } from '../../utils/logger.js';
import { hasAdministratorPermission } from '../../utils/checkPermissions.js';

// Mapping các help commands
const HELP_COMMANDS = {
  // User commands
  coin: {
    label: 'Coin',
    description: 'Hệ thống coin và shop',
    path: '../../feature/coin/utilities/commands/coinhelp.js',
    adminOnly: false
  },
  blackjack: {
    label: 'Blackjack',
    description: 'Trò chơi Xì Dách',
    path: '../games/blackjack/commands/blackjackhelp.js',
    adminOnly: false
  },
  baucua: {
    label: 'Bầu Cua',
    description: 'Trò chơi Bầu Cua',
    path: '../games/baucua/commands/baucuahelp.js',
    adminOnly: false
  },
  wc: {
    label: 'Nối Từ',
    description: 'Trò chơi Nối Từ',
    path: '../wordchain/commands/wchelp.js',
    adminOnly: false
  },
  voice: {
    label: 'Voice',
    description: 'Kênh thoại tạm thời',
    path: '../tempvoice/commands/voicehelp.js',
    adminOnly: false
  },
  // Admin commands
  log: {
    label: 'Log',
    description: 'Hệ thống log',
    path: '../log/commands/loghelp.js',
    adminOnly: true
  },
  stat: {
    label: 'Stat',
    description: 'Thống kê máy chủ',
    path: '../stat/commands/stathelp.js',
    adminOnly: true
  },
  greet: {
    label: 'Greet',
    description: 'Chào mừng thành viên',
    path: '../greet/commands/greethelp.js',
    adminOnly: true
  },
  onlymedia: {
    label: 'Only Media',
    description: 'Chỉ cho phép media',
    path: '../onlymedia/commands/onlymediahelp.js',
    adminOnly: true
  },
  wh: {
    label: 'Webhook',
    description: 'Quản lý webhook',
    path: '../webhook/commands/whhelp.js',
    adminOnly: true
  },
  ticket: {
    label: 'Ticket',
    description: 'Hệ thống ticket',
    path: '../ticket/commands/tickethelp.js',
    adminOnly: true
  },
  pin: {
    label: 'Pin',
    description: 'Ghim tin nhắn',
    path: '../pin/commands/pinhelp.js',
    adminOnly: true
  },
  cfs: {
    label: 'Confession',
    description: 'Hệ thống confession',
    path: '../confession/commands/cfshelp.js',
    adminOnly: true
  }
};

// Lấy danh sách help commands cho user (không phải admin)
function getUserHelpCommands() {
  return Object.entries(HELP_COMMANDS)
    .filter(([, config]) => !config.adminOnly)
    .map(([key, config]) => ({ key, ...config }));
}

// Lấy danh sách help commands cho admin
function getAllHelpCommands() {
  return Object.entries(HELP_COMMANDS).map(([key, config]) => ({
    key,
    ...config
  }));
}

// Tạo select menu options từ danh sách commands
function createSelectMenuOptions(commands) {
  return commands.map(({ key, label, description }) => ({
    label,
    description: description.substring(0, 100),
    value: key
  }));
}

// Execute help command và lấy embed
async function executeHelpCommand(helpKey, originalMessage) {
  const helpConfig = HELP_COMMANDS[helpKey];
  if (!helpConfig) {
    throw new Error(`Help command không tồn tại: ${helpKey}`);
  }

  // Import help command
  const helpModule = await import(helpConfig.path);
  const helpCommand = helpModule.default;

  // Tạo một message object giả để execute help command
  // Capture embed từ reply
  let capturedEmbed = null;

  // Đảm bảo member có permissions
  // Nếu member không tồn tại hoặc không có permissions, tạo member giả với permissions rỗng
  let member = originalMessage.member;
  if (!member) {
    // Nếu member không tồn tại, tạo member giả với permissions rỗng
    const { PermissionsBitField } = await import('discord.js');
    member = {
      permissions: new PermissionsBitField(0n)
    };
  } else if (!member.permissions) {
    // Nếu member tồn tại nhưng không có permissions, thêm permissions rỗng
    const { PermissionsBitField } = await import('discord.js');
    member = {
      ...member,
      permissions: new PermissionsBitField(0n)
    };
  }

  const fakeMessage = {
    ...originalMessage,
    member: member,
    reply: async options => {
      if (options.embeds && options.embeds.length > 0) {
        capturedEmbed = options.embeds[0];
      }
      return { embeds: options.embeds || [] };
    }
  };

  await helpCommand.execute(fakeMessage);
  return capturedEmbed;
}

export default {
  name: 'help',
  aliases: ['h'],
  description: 'Hiển thị danh sách các lệnh help',

  async execute(message, args) {
    try {
      const isAdmin = hasAdministratorPermission(message.member);
      const showAll = args && args[0]?.toLowerCase() === 'all';

      // Kiểm tra quyền admin cho .help all
      if (showAll && !isAdmin) {
        return message.reply({
          embeds: [
            createErrorEmbed({
              title: MESSAGES.HELP.PERMISSION_DENIED.title,
              description: MESSAGES.HELP.PERMISSION_DENIED.description
            })
          ]
        });
      }

      // Lấy danh sách commands
      const availableCommands = showAll ? getAllHelpCommands() : getUserHelpCommands();

      // Hiển thị help đầu tiên
      const firstCommand = availableCommands[0];
      if (!firstCommand) {
        return message.reply({
          embeds: [
            createErrorEmbed({
              title: MESSAGES.HELP.NO_COMMANDS.title,
              description: MESSAGES.HELP.NO_COMMANDS.description
            })
          ]
        });
      }

      // Execute help command đầu tiên để lấy embed
      let firstEmbed;
      try {
        firstEmbed = await executeHelpCommand(firstCommand.key, message);
      } catch (error) {
        logger.error('Lỗi khi execute help command đầu tiên', error, {
          module: 'HelpCommand',
          function: 'execute',
          helpKey: firstCommand.key
        });
        firstEmbed = createInfoEmbed({
          title: MESSAGES.HELP.DEFAULT.title,
          description: MESSAGES.HELP.DEFAULT.description
        });
      }

      // Tạo select menu
      const selectMenu = new StringSelectMenuBuilder()
        .setCustomId('help_select')
        .setPlaceholder('Chọn lệnh help để xem...')
        .addOptions(createSelectMenuOptions(availableCommands));

      const row = new ActionRowBuilder().addComponents(selectMenu);

      await message.reply({
        embeds: [firstEmbed],
        components: [row]
      });
    } catch (error) {
      logger.error('Lỗi lệnh help', error, {
        module: 'HelpCommand',
        function: 'execute',
        user: message.author?.id
      });
      const errorEmbed = createErrorEmbed({
        title: MESSAGES.SYSTEM.ERROR.title,
        description: MESSAGES.SYSTEM.ERROR.description
      });
      await message.reply({ embeds: [errorEmbed] });
    }
  }
};

// Export để sử dụng trong interaction handler
export { HELP_COMMANDS, executeHelpCommand };
