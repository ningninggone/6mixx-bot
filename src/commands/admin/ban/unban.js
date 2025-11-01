import { ActionRowBuilder, ButtonBuilder, ButtonStyle } from 'discord.js';
import {
  createErrorEmbed,
  createSuccessEmbed,
  createWarningEmbed,
} from '../../../utils/createEmbed.js';
import { DEFAULT_PREFIX } from '../../../config/bot.js';
import { ADMIN_CONFIG } from '../../../config/admin.js';
import { hasBanMembersPermission } from '../../../utils/checkPermissions.js';
import { ADMIN_MESSAGES } from '../../../messages/admin.js';

/**
 * Parse user ID or mention to get user ID
 * @param {string} input - User mention or ID
 * @returns {string|null} - User ID or null
 */
const parseUserId = (input) => {
  if (!input) return null;

  // Match mention format <@123456789> or <@!123456789>
  const mentionMatch = input.match(/^<@!?(\d+)>$/);
  if (mentionMatch) return mentionMatch[1];

  // Match pure ID (18-19 digits)
  const idMatch = input.match(/^(\d{17,19})$/);
  if (idMatch) return idMatch[1];

  return null;
};

export default {
  name: 'unban',
  aliases: ['bocam', 'gocam'],

  async execute(message, args) {
    try {
      // Early permission validation
      if (!hasBanMembersPermission(message)) {
        return message.reply({
          embeds: [
            createErrorEmbed({
              title: ADMIN_MESSAGES.PERMISSIONS.BAN_MEMBERS.TITLE,
              description: ADMIN_MESSAGES.PERMISSIONS.BAN_MEMBERS.DESCRIPTION,
            }),
          ],
        });
      }

      const bot = message.guild.members.me;
      if (!hasBanMembersPermission(bot)) {
        return message.reply({
          embeds: [
            createErrorEmbed({
              title: ADMIN_MESSAGES.PERMISSIONS.BOT_BAN_PERMISSION.TITLE,
              description:
                ADMIN_MESSAGES.PERMISSIONS.BOT_BAN_PERMISSION.DESCRIPTION,
            }),
          ],
        });
      }

      // Parse and validate target
      if (args.length === 0) {
        return message.reply({
          embeds: [
            createErrorEmbed({
              title: ADMIN_MESSAGES.VALIDATION.INVALID_SYNTAX.TITLE,
              description:
                `**Cách dùng:** \`${DEFAULT_PREFIX}unban <user_id|@user> [lý_do]\`\n\n` +
                `**Ví dụ:**\n` +
                `• \`${DEFAULT_PREFIX}unban 123456789012345678\`\n` +
                `• \`${DEFAULT_PREFIX}unban @user Đã xin lỗi\`\n` +
                `• \`${DEFAULT_PREFIX}unban 123456789012345678 Đã hết thời gian cấm\`\n\n` +
                `**Lưu ý:** Có thể dùng ID hoặc @mention thành viên.`,
            }),
          ],
        });
      }

      const targetUserId = parseUserId(args[0]);
      if (!targetUserId) {
        return message.reply({
          embeds: [
            createErrorEmbed({
              title: 'KHÔNG HỢP LỆ',
              description:
                `Không thể xác định ID từ **${args[0]}**.\n\n` +
                `**Định dạng hợp lệ:**\n` +
                `• ID: \`123456789012345678\`\n` +
                `• Mention: \`@user\``,
            }),
          ],
        });
      }

      // Fetch ban list
      let banList;
      try {
        banList = await message.guild.bans.fetch();
      } catch (err) {
        console.error('[UNBAN] Error fetching ban list:', err);
        return message.reply({
          embeds: [
            createErrorEmbed({
              title: 'LỖI',
              description:
                'Không thể tải danh sách thành viên bị cấm. Vui lòng thử lại sau.',
            }),
          ],
        });
      }

      // Check if user is actually banned
      const banEntry = banList.get(targetUserId);
      if (!banEntry) {
        return message.reply({
          embeds: [
            createErrorEmbed({
              title: 'KHÔNG HỢP LỆ',
              description:
                `ID **${targetUserId}** không có trong danh sách thành viên bị cấm.\n\n` +
                `Sử dụng \`${DEFAULT_PREFIX}banlist\` để xem danh sách thành viên bị cấm.`,
            }),
          ],
        });
      }

      const bannedUser = banEntry.user;
      const previousReason = banEntry.reason || 'Không có lý do';

      // Prepare unban data
      const reason = args.slice(1).join(' ') || 'Không có lý do';
      const displayName = bannedUser.displayName || bannedUser.username;
      const userTag = `${displayName} (${bannedUser.tag})`;

      // Send confirmation
      const confirmMsg = await message.reply({
        embeds: [
          createWarningEmbed({
            title: 'XÁC NHẬN GỠ BAN',
            description: `**${displayName}** sẽ được gỡ ban và có thể tham gia lại máy chủ bằng link mời.`,
            fields: [
              { name: 'Thành viên', value: userTag, inline: true },
              { name: 'ID', value: bannedUser.id, inline: true },
              {
                name: 'Lý do ban trước đó',
                value: previousReason,
                inline: false,
              },
              { name: 'Lý do gỡ ban', value: reason, inline: false },
            ],
            footer: {
              text: `Yêu cầu bởi ${message.author.tag}`,
              iconURL: message.author.displayAvatarURL(),
            },
            hasTimestamp: true,
            thumbnail: bannedUser.displayAvatarURL(),
          }),
        ],
        components: [
          new ActionRowBuilder().addComponents(
            new ButtonBuilder()
              .setCustomId('unban_confirm')
              .setLabel('Xác nhận')
              .setStyle(ButtonStyle.Success),
            new ButtonBuilder()
              .setCustomId('unban_cancel')
              .setLabel('Hủy')
              .setStyle(ButtonStyle.Secondary)
          ),
        ],
      });

      // Handle user interaction
      const collector = confirmMsg.createMessageComponentCollector({
        filter: (i) => i.user.id === message.author.id,
        time: ADMIN_CONFIG.CONFIRMATION_TIMEOUT,
        max: 1,
      });

      collector.on('collect', async (interaction) => {
        if (interaction.customId === 'unban_cancel') {
          return interaction.update({
            embeds: [
              createWarningEmbed({
                title: 'ĐÃ HỦY',
                description: `Đã hủy lệnh gỡ ban **${displayName}**.`,
              }),
            ],
            components: [],
          });
        }

        // Execute unban
        try {
          // Double-check if still banned
          const currentBans = await message.guild.bans.fetch();
          if (!currentBans.has(targetUserId)) {
            return interaction.update({
              embeds: [
                createErrorEmbed({
                  title: 'KHÔNG HỢP LỆ',
                  description: 'User này đã được gỡ ban bởi người khác.',
                }),
              ],
              components: [],
            });
          }

          // Perform the unban
          await message.guild.members.unban(
            targetUserId,
            `${reason} | Bởi: ${message.author.tag}`
          );

          // Try to DM user after unbanning
          try {
            await bannedUser.send({
              embeds: [
                createSuccessEmbed({
                  title: `BẠN ĐÃ ĐƯỢC GỠ BAN KHỎI ${message.guild.name.toUpperCase()}`,
                  description: `Bạn đã được gỡ ban khỏi **${message.guild.name}**.`,
                  fields: [
                    {
                      name: 'Máy chủ',
                      value: message.guild.name,
                      inline: true,
                    },
                    { name: 'Lý do gỡ ban', value: reason, inline: false },
                    {
                      name: 'Tham gia lại',
                      value: 'Bạn có thể tham gia lại máy chủ nếu có link mời.',
                      inline: false,
                    },
                  ],
                  thumbnail: message.guild.iconURL(),
                }),
              ],
            });
          } catch (dmError) {
            // User has DMs disabled or blocked the bot - that's okay
            console.log('[UNBAN] Could not DM user:', dmError.message);
          }

          await interaction.update({
            embeds: [
              createSuccessEmbed({
                title: ADMIN_MESSAGES.UNBAN.SUCCESS.TITLE,
                description:
                  ADMIN_MESSAGES.UNBAN.SUCCESS.DESCRIPTION(displayName),
                fields: [
                  {
                    name: ADMIN_MESSAGES.UNBAN.SUCCESS.USER_FIELD,
                    value: userTag,
                    inline: true,
                  },
                  {
                    name: ADMIN_MESSAGES.UNBAN.SUCCESS.ID_FIELD,
                    value: bannedUser.id,
                    inline: true,
                  },
                  {
                    name: 'Lý do ban trước đó',
                    value: previousReason,
                    inline: false,
                  },
                  { name: 'Lý do gỡ ban', value: reason, inline: false },
                  {
                    name: 'Tham gia lại',
                    value:
                      'Thành viên có thể tham gia lại máy chủ bằng link mời.',
                    inline: false,
                  },
                ],
                footer: {
                  text: `Bởi ${message.author.tag}`,
                  iconURL: message.author.displayAvatarURL(),
                },
                hasTimestamp: true,
                thumbnail: bannedUser.displayAvatarURL(),
              }),
            ],
            components: [],
          });
        } catch (err) {
          console.error('[UNBAN] Execution error:', err);
          await interaction.update({
            embeds: [
              createErrorEmbed({
                title: 'LỖI',
                description:
                  `Không thể gỡ ban **${displayName}**. Vui lòng thử lại sau.\n\n` +
                  `**Chi tiết lỗi:** ${err.message}`,
              }),
            ],
            components: [],
          });
        }
      });

      collector.on('end', async (_, endReason) => {
        if (endReason === 'time') {
          await confirmMsg
            .edit({
              embeds: [
                createWarningEmbed({
                  title: 'HẾT THỜI GIAN',
                  description:
                    'Bạn đã không phản hồi trong 30 giây. Lệnh đã bị hủy.',
                }),
              ],
              components: [],
            })
            .catch(() => {});
        }
      });
    } catch (err) {
      console.error('[UNBAN] Command error:', err);

      const replyMethod =
        message.replied || message.deferred ? 'followUp' : 'reply';
      await message[replyMethod]({
        embeds: [
          createErrorEmbed({
            title: ADMIN_MESSAGES.SYSTEM.ERROR.TITLE,
            description: ADMIN_MESSAGES.SYSTEM.ERROR.DESCRIPTION,
          }),
        ],
      }).catch(() => {});
    }
  },
};
