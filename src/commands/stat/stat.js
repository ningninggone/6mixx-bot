import { ChannelType } from 'discord.js';
import {
  createErrorEmbed,
  createWarningEmbed,
  createSuccessEmbed,
} from '../../utils/createEmbed.js';
import { STAT_MESSAGES } from '../../messages/stat.js';
import { getStatConfig } from './utils/getStatConfig.js';
import {
  getCategoryFromConfig,
  getTotalMembersCount,
  saveStatConfig,
  addRoleStatToConfig,
} from './utils/statHelpers.js';

export default {
  name: 'stat',
  aliases: ['stats', 'statistic'],
  description: 'Xem thống kê server',

  async execute(message, args, client) {
    try {
      const subcommand = args[0]?.toLowerCase();

      if (subcommand === 'member') {
        await this.handleMemberSubcommand(message, client);
      } else if (subcommand === 'role') {
        await this.handleRoleSubcommand(message, args, client);
      } else {
        const embed = createWarningEmbed(
          STAT_MESSAGES.WARNINGS.INVALID_SUBCOMMAND
        );
        await message.reply({ embeds: [embed] });
      }
    } catch (error) {
      console.error('❌ Lỗi lệnh stat:', error);
      const errorEmbed = createErrorEmbed(STAT_MESSAGES.ERRORS.SYSTEM_ERROR);
      await message.reply({ embeds: [errorEmbed] });
    }
  },

  /**
   * Xử lý subcommand member
   * @param {Object} message - Discord message
   * @param {Object} client - Discord client
   */
  async handleMemberSubcommand(message, client) {
    const guild = message.guild;
    const guildId = guild.id;

    // Validation 1: Kiểm tra config có category không
    const config = await getStatConfig(guildId);
    if (!config?.categoryId) {
      const embed = createWarningEmbed(STAT_MESSAGES.WARNINGS.NOT_SETUP);
      return message.reply({ embeds: [embed] });
    }

    // Validation 2: Lấy category từ config
    const category = await getCategoryFromConfig(guild, config, client);
    if (!category) {
      const embed = createErrorEmbed({
        title: STAT_MESSAGES.ERRORS.NOT_FOUND_CATEGORY.title,
        description: STAT_MESSAGES.ERRORS.NOT_FOUND_CATEGORY.description(
          config.categoryId
        ),
      });
      return message.reply({ embeds: [embed] });
    }

    // Validation 3: Kiểm tra bot có quyền
    if (!category.permissionsFor(client.user).has(['ManageChannels'])) {
      const embed = createErrorEmbed(
        STAT_MESSAGES.ERRORS.MISSING_PERMISSIONS_CHANNEL
      );
      return message.reply({ embeds: [embed] });
    }

    // Tính tổng members
    const totalServerMembers = await getTotalMembersCount(guild);

    // Kiểm tra channel đã tồn tại chưa
    let voiceChannel = null;
    if (config.memberStatChannelId) {
      voiceChannel = await client.channels
        .fetch(config.memberStatChannelId)
        .catch(() => null);
    }

    if (voiceChannel) {
      // Update existing channel - giữ format hiện tại, chỉ update số
      const { updateNumberInChannelName } = await import(
        './utils/updateStatChannels.js'
      );
      const newName = updateNumberInChannelName(
        voiceChannel.name,
        totalServerMembers
      );
      if (voiceChannel.name !== newName) {
        await voiceChannel.setName(newName);
      }

      const successEmbed = createSuccessEmbed(
        STAT_MESSAGES.SUCCESS.CHANNEL_UPDATED
      );
      await message.reply({ embeds: [successEmbed] });
    } else {
      // Create new voice channel
      voiceChannel = await category.children.create({
        name: `Thành viên: ${totalServerMembers}`,
        type: ChannelType.GuildVoice,
      });

      // Lưu config
      await saveStatConfig(guildId, {
        memberStatChannelId: voiceChannel.id,
      });

      const successEmbed = createSuccessEmbed(
        STAT_MESSAGES.SUCCESS.CHANNEL_CREATED
      );
      await message.reply({ embeds: [successEmbed] });
    }
  },

  /**
   * Xử lý subcommand role
   * @param {Object} message - Discord message
   * @param {string[]} args - Command arguments
   * @param {Object} client - Discord client
   */
  async handleRoleSubcommand(message, args, client) {
    // Validation 1: Kiểm tra arguments
    if (args.length < 2) {
      const embed = createWarningEmbed(STAT_MESSAGES.WARNINGS.MISSING_ARGS_ROLE);
      return message.reply({ embeds: [embed] });
    }

    const roleInput = args[1];

    // Parse role ID từ mention hoặc ID
    let roleId = roleInput;
    if (roleInput.startsWith('<@&') && roleInput.endsWith('>')) {
      roleId = roleInput.slice(3, -1);
    }

    const guild = message.guild;
    const guildId = guild.id;

    // Validation 2: Validate role tồn tại
    const role = guild.roles.cache.get(roleId);
    if (!role) {
      const embed = createErrorEmbed({
        title: STAT_MESSAGES.ERRORS.NOT_FOUND_ROLE.title,
        description: STAT_MESSAGES.ERRORS.NOT_FOUND_ROLE.description(roleId),
      });
      return message.reply({ embeds: [embed] });
    }

    // Validation 3: Kiểm tra config có category không
    const config = await getStatConfig(guildId);
    if (!config?.categoryId) {
      const embed = createWarningEmbed(STAT_MESSAGES.WARNINGS.NOT_SETUP);
      return message.reply({ embeds: [embed] });
    }

    // Validation 4: Lấy category từ config
    const category = await getCategoryFromConfig(guild, config, client);
    if (!category) {
      const embed = createErrorEmbed({
        title: STAT_MESSAGES.ERRORS.NOT_FOUND_CATEGORY.title,
        description: STAT_MESSAGES.ERRORS.NOT_FOUND_CATEGORY.description(
          config.categoryId
        ),
      });
      return message.reply({ embeds: [embed] });
    }

    // Validation 5: Kiểm tra bot có quyền
    if (!category.permissionsFor(client.user).has(['ManageChannels'])) {
      const embed = createErrorEmbed(
        STAT_MESSAGES.ERRORS.MISSING_PERMISSIONS_CHANNEL
      );
      return message.reply({ embeds: [embed] });
    }

    // Fetch members và tính số lượng trong role
    await guild.members.fetch().catch(() => {});
    const membersInRole = role.members.filter((m) => !m.user.bot);
    const memberCount = membersInRole.size;

    // Kiểm tra role đã có channel chưa
    const existingRoleStat = config.roleStats?.find(
      (rs) => rs.roleId === roleId
    );

    let voiceChannel = null;
    if (existingRoleStat) {
      voiceChannel = await client.channels
        .fetch(existingRoleStat.channelId)
        .catch(() => null);
    }

    if (voiceChannel) {
      // Update existing channel - giữ format hiện tại, chỉ update số
      const { updateNumberInChannelName } = await import(
        './utils/updateStatChannels.js'
      );
      const newName = updateNumberInChannelName(
        voiceChannel.name,
        memberCount
      );
      if (voiceChannel.name !== newName) {
        await voiceChannel.setName(newName);
      }

      const successEmbed = createSuccessEmbed(
        STAT_MESSAGES.SUCCESS.CHANNEL_UPDATED
      );
      await message.reply({ embeds: [successEmbed] });
    } else {
      // Create new voice channel
      voiceChannel = await category.children.create({
        name: `${role.name}: ${memberCount}`,
        type: ChannelType.GuildVoice,
      });

      // Thêm role stat vào config
      await addRoleStatToConfig(guildId, roleId, voiceChannel.id);

      const successEmbed = createSuccessEmbed(
        STAT_MESSAGES.SUCCESS.CHANNEL_CREATED
      );
      await message.reply({ embeds: [successEmbed] });
    }
  },
};
