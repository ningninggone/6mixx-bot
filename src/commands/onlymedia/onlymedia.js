import { hasAdministratorPermission } from '../../utils/checkPermissions.js';
import {
  createErrorEmbed,
  createSuccessEmbed,
  createWarningEmbed,
} from '../../utils/createEmbed.js';
import { Guild } from '../../database/models/Guild.js';
import { invalidateOnlyMediaCache } from './utils/getOnlyMediaConfig.js';
import { MESSAGES } from '../../messages/onlymedia.js';
import { parseChannelIds, validateChannels } from './utils/onlyMediaHelpers.js';

export default {
  name: 'onlymedia',
  aliases: ['om'],
  description:
    'Thêm hoặc xóa kênh khỏi danh sách kênh chỉ được nhắn kèm ảnh/video',

  async execute(message, args, client) {
    try {
      // Kiểm tra quyền Admin
      if (!hasAdministratorPermission(message.member)) {
        const embed = createErrorEmbed(MESSAGES.ERRORS.INSUFFICIENT_PERMISSION);
        return message.reply({ embeds: [embed] });
      }

      // Validation 1: Kiểm tra subcommand
      if (args.length < 2) {
        const embed = createWarningEmbed({
          ...MESSAGES.WARNINGS.INVALID_SUBCOMMAND,
          fields: [
            MESSAGES.FIELDS.USAGE_ADD,
            MESSAGES.FIELDS.EXAMPLE_ADD,
            MESSAGES.FIELDS.USAGE_REMOVE,
            MESSAGES.FIELDS.EXAMPLE_REMOVE,
          ],
        });
        return message.reply({ embeds: [embed] });
      }

      const subcommand = args[0].toLowerCase();
      const channelArgs = args.slice(1);

      // Validation 2: Kiểm tra subcommand hợp lệ
      if (subcommand !== 'add' && subcommand !== 'remove') {
        const embed = createWarningEmbed(MESSAGES.WARNINGS.INVALID_SUBCOMMAND);
        return message.reply({ embeds: [embed] });
      }

      // Parse channel IDs từ arguments
      const channelIds = parseChannelIds(channelArgs);

      if (channelIds.length === 0) {
        const embed = createWarningEmbed(MESSAGES.WARNINGS.MISSING_ARGS);
        return message.reply({ embeds: [embed] });
      }

      // Validation 3: Validate channels tồn tại và đúng type
      const { valid, channels, invalidIds } = await validateChannels(
        client,
        channelIds,
        message.guild.id
      );

      if (!valid) {
        const embed = createErrorEmbed({
          title: MESSAGES.ERRORS.NOT_FOUND_CHANNEL.title,
          description: MESSAGES.ERRORS.NOT_FOUND_CHANNEL.description(
            invalidIds.join(', ')
          ),
        });
        return message.reply({ embeds: [embed] });
      }

      // Validation 4: Kiểm tra bot có quyền trong channels
      let hasAllPermissions = true;
      const missingPermsChannels = [];

      for (const channel of channels) {
        const botPermissions = channel.permissionsFor(client.user);

        if (
          !botPermissions.has(['ManageMessages', 'SendMessages', 'ViewChannel'])
        ) {
          hasAllPermissions = false;
          missingPermsChannels.push(`<#${channel.id}>`);
        }
      }

      if (!hasAllPermissions) {
        const embed = createErrorEmbed({
          ...MESSAGES.ERRORS.MISSING_PERMISSIONS,
          description: `${
            MESSAGES.ERRORS.MISSING_PERMISSIONS.description
          }\n\nKênh cần quyền: ${missingPermsChannels.join(', ')}`,
        });
        return message.reply({ embeds: [embed] });
      }

      // Lấy hoặc tạo Guild document
      const guildId = message.guild.id;
      let guild = await Guild.findOne({ guildId });

      if (!guild) {
        guild = new Guild({ guildId });
      }

      // Initialize onlyMediaConfig nếu chưa có
      if (!guild.onlyMediaConfig) {
        guild.onlyMediaConfig = { channelIds: [] };
      }

      if (!guild.onlyMediaConfig.channelIds) {
        guild.onlyMediaConfig.channelIds = [];
      }

      let updatedChannelIds = [];
      let successMessage = {};

      // Xử lý add hoặc remove
      if (subcommand === 'add') {
        // Thêm channels, loại bỏ duplicates
        const existingIds = guild.onlyMediaConfig.channelIds || [];
        const newIds = channelIds.filter((id) => !existingIds.includes(id));

        guild.onlyMediaConfig.channelIds = [...existingIds, ...newIds];
        updatedChannelIds = newIds;
        successMessage = MESSAGES.SUCCESS.ADDED_CHANNELS;
      } else {
        // Remove channels
        const existingIds = guild.onlyMediaConfig.channelIds || [];
        guild.onlyMediaConfig.channelIds = existingIds.filter(
          (id) => !channelIds.includes(id)
        );
        updatedChannelIds = channelIds;
        successMessage = MESSAGES.SUCCESS.REMOVED_CHANNELS;
      }

      // Lưu vào DB
      await guild.save();

      // Invalidate cache
      invalidateOnlyMediaCache(guildId);

      // Success message
      const successEmbed = createSuccessEmbed({
        ...successMessage,
        fields: [
          {
            name: subcommand === 'add' ? 'Đã thêm' : 'Đã xóa',
            value:
              updatedChannelIds.length > 0
                ? updatedChannelIds.map((id) => `<#${id}>`).join('\n')
                : 'Đã thực hiện',
            inline: false,
          },
        ],
      });

      await message.reply({ embeds: [successEmbed] });
    } catch (error) {
      console.error('❌ Lỗi lệnh onlymedia:', error);
      const errorEmbed = createErrorEmbed(MESSAGES.ERRORS.CANNOT_SETUP);
      await message.reply({ embeds: [errorEmbed] });
    }
  },
};
