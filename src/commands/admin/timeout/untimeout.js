import { ActionRowBuilder, ButtonBuilder, ButtonStyle } from 'discord.js';
import { hasModerateMembersPermission } from '../../../utils/checkPermissions.js';
import { getMemberById } from '../../../utils/findMember.js';
import {
  createErrorEmbed,
  createSuccessEmbed,
  createWarningEmbed
} from '../../../utils/createEmbed.js';
import { DEFAULT_PREFIX } from '../../../config/bot.js';
import { ADMIN_CONFIG } from '../../../commands/admin/utils/config.js';
import { MESSAGES } from '../../../commands/admin/utils/messages.js';
import { logger } from '../../../utils/logger.js';

/**
 * Format thời gian còn lại của timeout
 * @param {number} timestamp - Timestamp kết thúc timeout
 * @returns {string} - Chuỗi đã format
 */
const formatRemainingTime = timestamp => {
  const now = Date.now();
  const remaining = timestamp - now;

  if (remaining <= 0) return 'Đã hết hạn';

  const seconds = Math.floor(remaining / 1000);
  const minutes = Math.floor(seconds / 60);
  const hours = Math.floor(minutes / 60);
  const days = Math.floor(hours / 24);

  const parts = [];

  if (days > 0) parts.push(`${days} ngày`);
  if (hours % 24 > 0) parts.push(`${hours % 24} giờ`);
  if (minutes % 60 > 0) parts.push(`${minutes % 60} phút`);
  if (seconds % 60 > 0 && parts.length === 0) parts.push(`${seconds % 60} giây`);

  return parts.join(' ') || '0 giây';
};

export default {
  name: 'untimeout',
  aliases: ['unmute', 'gohanche', 'removetimeout'],

  async execute(message, args) {
    try {
      // Early permission validation
      if (!hasModerateMembersPermission(message.member)) {
        return message.reply({
          embeds: [
            createErrorEmbed({
              title: MESSAGES.PERMISSIONS.NO_PERMISSION.title,
              description: MESSAGES.PERMISSIONS.NO_PERMISSION.description('Quản Lý Thành Viên')
            })
          ]
        });
      }

      const bot = message.guild.members.me;
      if (!hasModerateMembersPermission(bot)) {
        return message.reply({
          embeds: [
            createErrorEmbed({
              title: MESSAGES.PERMISSIONS.BOT_MODERATE_PERMISSION.title,
              description: MESSAGES.PERMISSIONS.BOT_MODERATE_PERMISSION.description
            })
          ]
        });
      }

      // Parse and validate target
      const targetUser = message.mentions.users.first();
      if (!targetUser) {
        return message.reply({
          embeds: [
            createErrorEmbed({
              title: MESSAGES.VALIDATION.INVALID_SYNTAX.title,
              description: MESSAGES.VALIDATION.INVALID_SYNTAX.description(
                `\`${DEFAULT_PREFIX}untimeout @user [lý_do]\``,
                `\`${DEFAULT_PREFIX}untimeout @user Đã nhận lỗi\``
              )
            })
          ]
        });
      }

      if (targetUser.bot) {
        return message.reply({
          embeds: [
            createErrorEmbed({
              title: MESSAGES.VALIDATION.CANNOT_TARGET_BOT.title,
              description: MESSAGES.VALIDATION.CANNOT_TARGET_BOT.description
            })
          ]
        });
      }

      if (targetUser.id === message.author.id) {
        return message.reply({
          embeds: [
            createErrorEmbed({
              title: MESSAGES.VALIDATION.CANNOT_TARGET_SELF.title,
              description: MESSAGES.VALIDATION.CANNOT_TARGET_SELF.description
            })
          ]
        });
      }

      const targetMember = getMemberById(targetUser.id, message);
      if (!targetMember) {
        return message.reply({
          embeds: [
            createErrorEmbed({
              title: MESSAGES.VALIDATION.NOT_FOUND.title,
              description: MESSAGES.VALIDATION.NOT_FOUND.description
            })
          ]
        });
      }

      // Check if member is actually timed out
      if (
        !targetMember.communicationDisabledUntilTimestamp ||
        targetMember.communicationDisabledUntilTimestamp <= Date.now()
      ) {
        return message.reply({
          embeds: [
            createErrorEmbed({
              title: MESSAGES.VALIDATION.NOT_TIMED_OUT.title,
              description: MESSAGES.VALIDATION.NOT_TIMED_OUT.description
            })
          ]
        });
      }

      // Role hierarchy validation
      if (targetMember.roles.highest.position >= message.member.roles.highest.position) {
        return message.reply({
          embeds: [
            createErrorEmbed({
              title: MESSAGES.VALIDATION.ROLE_HIERARCHY('gỡ hạn chế').title,
              description: MESSAGES.VALIDATION.ROLE_HIERARCHY('gỡ hạn chế').description
            })
          ]
        });
      }

      if (!targetMember.moderatable) {
        return message.reply({
          embeds: [
            createErrorEmbed({
              title: MESSAGES.VALIDATION.BOT_CANNOT_TARGET('gỡ hạn chế').title,
              description: MESSAGES.VALIDATION.BOT_CANNOT_TARGET('gỡ hạn chế').description
            })
          ]
        });
      }

      // Prepare untimeout data
      const reason = args.slice(1).join(' ') || 'Không có lý do';
      const userMention = `<@${targetUser.id}>`;
      const remainingTime = formatRemainingTime(targetMember.communicationDisabledUntilTimestamp);

      // Send confirmation
      const confirmMsg = await message.reply({
        embeds: [
          createWarningEmbed({
            title: MESSAGES.UNTIMEOUT.CONFIRMATION.title,
            description: MESSAGES.UNTIMEOUT.CONFIRMATION.description(userMention),
            fields: [
              {
                name: MESSAGES.UNTIMEOUT.CONFIRMATION.MEMBER_FIELD,
                value: userMention,
                inline: true
              },
              {
                name: MESSAGES.UNTIMEOUT.CONFIRMATION.REMAINING_TIME_FIELD,
                value: `${remainingTime}`,
                inline: true
              },
              { name: MESSAGES.UNTIMEOUT.CONFIRMATION.REASON_FIELD, value: reason, inline: false }
            ],
            footer: {
              text: `Yêu cầu bởi ${message.author.tag}`,
              iconURL: message.author.displayAvatarURL()
            },
            hasTimestamp: true,
            thumbnail: targetUser.displayAvatarURL()
          })
        ],
        components: [
          new ActionRowBuilder().addComponents(
            new ButtonBuilder()
              .setCustomId('untimeout_confirm')
              .setLabel('Xác nhận')
              .setStyle(ButtonStyle.Success),
            new ButtonBuilder()
              .setCustomId('untimeout_cancel')
              .setLabel('Hủy')
              .setStyle(ButtonStyle.Secondary)
          )
        ]
      });

      // Handle user interaction
      const collector = confirmMsg.createMessageComponentCollector({
        filter: i => i.user.id === message.author.id,
        time: ADMIN_CONFIG.CONFIRMATION_TIMEOUT,
        max: 1
      });

      collector.on('collect', async interaction => {
        if (interaction.customId === 'untimeout_cancel') {
          return interaction.update({
            embeds: [
              createWarningEmbed({
                title: MESSAGES.UNTIMEOUT.CANCELLED.title,
                description: MESSAGES.UNTIMEOUT.CANCELLED.description(userMention)
              })
            ],
            components: []
          });
        }

        // Execute untimeout
        try {
          const freshMember = getMemberById(targetUser.id, message);
          if (!freshMember) {
            return interaction.update({
              embeds: [
                createErrorEmbed({
                  title: 'KHÔNG TÌM THẤY',
                  description: 'Thành viên không tồn tại trong máy chủ.'
                })
              ],
              components: []
            });
          }

          // Check if still timed out
          if (
            !freshMember.communicationDisabledUntilTimestamp ||
            freshMember.communicationDisabledUntilTimestamp <= Date.now()
          ) {
            return interaction.update({
              embeds: [
                createErrorEmbed({
                  title: 'KHÔNG HỢP LỆ',
                  description: 'Thành viên này không còn bị hạn chế.'
                })
              ],
              components: []
            });
          }

          // Remove timeout by setting it to null
          await freshMember.timeout(null, reason);

          await interaction.update({
            embeds: [
              createSuccessEmbed({
                title: MESSAGES.UNTIMEOUT.SUCCESS.title,
                description: MESSAGES.UNTIMEOUT.SUCCESS.description(userMention),
                fields: [
                  {
                    name: MESSAGES.UNTIMEOUT.SUCCESS.MEMBER_FIELD,
                    value: userMention,
                    inline: true
                  },
                  {
                    name: MESSAGES.UNTIMEOUT.SUCCESS.TIMED_OUT_DURATION_FIELD,
                    value: remainingTime,
                    inline: true
                  },
                  { name: MESSAGES.UNTIMEOUT.SUCCESS.REASON_FIELD, value: reason, inline: false }
                ],
                footer: {
                  text: `Bởi ${message.author.tag}`,
                  iconURL: message.author.displayAvatarURL()
                },
                hasTimestamp: true,
                thumbnail: targetUser.displayAvatarURL()
              })
            ],
            components: []
          });
        } catch (err) {
          logger.error('[UNTIMEOUT] Execution error', err, {
            module: 'UntimeoutCommand',
            function: 'execute',
            user: message.author?.id,
            targetUser: targetUser?.id
          });
          await interaction.update({
            embeds: [
              createErrorEmbed({
                title: MESSAGES.UNTIMEOUT.EXECUTION_ERROR.title,
                description: MESSAGES.UNTIMEOUT.EXECUTION_ERROR.description(
                  userMention,
                  err.message
                )
              })
            ],
            components: []
          });
        }
      });

      collector.on('end', async (_, endReason) => {
        if (endReason === 'time') {
          await confirmMsg
            .edit({
              embeds: [
                createWarningEmbed({
                  title: MESSAGES.UNTIMEOUT.TIMEOUT.title,
                  description: MESSAGES.UNTIMEOUT.TIMEOUT.description
                })
              ],
              components: []
            })
            .catch(() => {});
        }
      });
    } catch (err) {
      logger.error('[UNTIMEOUT] Command error', err, {
        module: 'UntimeoutCommand',
        function: 'execute',
        user: message.author?.id
      });

      const replyMethod = message.replied || message.deferred ? 'followUp' : 'reply';
      await message[replyMethod]({
        embeds: [
          createErrorEmbed({
            title: MESSAGES.SYSTEM.ERROR.title,
            description: MESSAGES.SYSTEM.ERROR.description
          })
        ]
      }).catch(() => {});
    }
  }
};
