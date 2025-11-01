import { ActionRowBuilder, ButtonBuilder, ButtonStyle } from 'discord.js';
import { hasBanMembersPermission } from '../../../utils/checkPermissions.js';
import { getMemberById } from '../../../utils/findMember.js';
import {
  createErrorEmbed,
  createSuccessEmbed,
  createWarningEmbed,
} from '../../../utils/createEmbed.js';
import { DEFAULT_PREFIX } from '../../../config/bot.js';
import { ADMIN_CONFIG } from '../../../config/admin.js';
import { ADMIN_MESSAGES } from '../../../messages/admin.js';

export default {
  name: 'ban',
  aliases: ['cam', 'chan', 'block'],

  async execute(message, args) {
    try {
      // Early permission validation
      if (!hasBanMembersPermission(message.member)) {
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
      const targetUser = message.mentions.users.first();
      if (!targetUser) {
        return message.reply({
          embeds: [
            createErrorEmbed({
              title: ADMIN_MESSAGES.VALIDATION.INVALID_SYNTAX.TITLE,
              description: ADMIN_MESSAGES.VALIDATION.INVALID_SYNTAX.DESCRIPTION(
                `\`${DEFAULT_PREFIX}ban @user [lý_do]\``,
                `\`${DEFAULT_PREFIX}ban @user Vi phạm nghiêm trọng\``
              ),
            }),
          ],
        });
      }

      if (targetUser.bot) {
        return message.reply({
          embeds: [
            createErrorEmbed({
              title: ADMIN_MESSAGES.VALIDATION.INVALID_TARGET.TITLE,
              description:
                ADMIN_MESSAGES.VALIDATION.INVALID_TARGET.DESCRIPTION(
                  'Không thể cấm bot.'
                ),
            }),
          ],
        });
      }

      if (targetUser.id === message.author.id) {
        return message.reply({
          embeds: [
            createErrorEmbed({
              title: ADMIN_MESSAGES.VALIDATION.INVALID_TARGET.TITLE,
              description: ADMIN_MESSAGES.VALIDATION.INVALID_TARGET.DESCRIPTION(
                'Không thể cấm chính mình.'
              ),
            }),
          ],
        });
      }

      if (targetUser.id === message.guild.ownerId) {
        return message.reply({
          embeds: [
            createErrorEmbed({
              title: ADMIN_MESSAGES.VALIDATION.INVALID_TARGET.TITLE,
              description: ADMIN_MESSAGES.VALIDATION.INVALID_TARGET.DESCRIPTION(
                'Không thể cấm chủ sở hữu máy chủ.'
              ),
            }),
          ],
        });
      }

      // Check if user is already banned
      try {
        const banList = await message.guild.bans.fetch();
        if (banList.has(targetUser.id)) {
          return message.reply({
            embeds: [
              createErrorEmbed({
                title: ADMIN_MESSAGES.VALIDATION.ALREADY_BANNED.TITLE,
                description:
                  ADMIN_MESSAGES.VALIDATION.ALREADY_BANNED.DESCRIPTION,
              }),
            ],
          });
        }
      } catch (err) {
        console.error('[BAN] Error checking ban list:', err);
      }

      const targetMember = getMemberById(targetUser.id, message);

      // If member is in server, validate hierarchy
      if (targetMember) {
        // Role hierarchy validation
        if (
          targetMember.roles.highest.position >=
          message.member.roles.highest.position
        ) {
          return message.reply({
            embeds: [
              createErrorEmbed({
                title: ADMIN_MESSAGES.VALIDATION.ROLE_HIERARCHY.TITLE,
                description:
                  ADMIN_MESSAGES.VALIDATION.ROLE_HIERARCHY.DESCRIPTION('cấm'),
              }),
            ],
          });
        }

        if (
          targetMember.roles.highest.position >=
          message.guild.members.me.roles.highest.position
        ) {
          return message.reply({
            embeds: [
              createErrorEmbed({
                title: ADMIN_MESSAGES.VALIDATION.BOT_ROLE_HIERARCHY.TITLE,
                description:
                  ADMIN_MESSAGES.VALIDATION.BOT_ROLE_HIERARCHY.DESCRIPTION(
                    'cấm'
                  ),
              }),
            ],
          });
        }

        if (!targetMember.bannable) {
          return message.reply({
            embeds: [
              createErrorEmbed({
                title: ADMIN_MESSAGES.VALIDATION.BOT_CANNOT_TARGET.TITLE,
                description:
                  ADMIN_MESSAGES.VALIDATION.BOT_CANNOT_TARGET.DESCRIPTION(
                    'cấm'
                  ),
              }),
            ],
          });
        }
      }

      // Prepare ban data
      const reason = args.slice(1).join(' ') || 'Không có lý do';
      const displayName = targetMember
        ? targetMember.nickname || targetUser.displayName || targetUser.username
        : targetUser.displayName || targetUser.username;
      const userTag = `${displayName} (${targetUser.tag})`;

      // Get member info for confirmation (if in server)
      const memberSince = targetMember?.joinedAt
        ? `<t:${Math.floor(targetMember.joinedAt.getTime() / 1000)}:R>`
        : 'Không trong máy chủ';

      const roleCount = targetMember ? targetMember.roles.cache.size - 1 : 0;

      const topRole = targetMember
        ? targetMember.roles.highest.id === message.guild.id
          ? 'Không có'
          : `<@&${targetMember.roles.highest.id}>`
        : 'Không có';

      const memberStatus = targetMember
        ? 'Đang trong máy chủ'
        : 'Không trong máy chủ';

      // Send confirmation
      const confirmMsg = await message.reply({
        embeds: [
          createWarningEmbed({
            title: ADMIN_MESSAGES.BAN.CONFIRMATION.TITLE,
            description:
              ADMIN_MESSAGES.BAN.CONFIRMATION.DESCRIPTION(displayName),
            fields: [
              {
                name: ADMIN_MESSAGES.BAN.CONFIRMATION.MEMBER_FIELD,
                value: userTag,
                inline: true,
              },
              { name: 'Trạng thái', value: memberStatus, inline: true },
              {
                name: ADMIN_MESSAGES.BAN.CONFIRMATION.ID_FIELD,
                value: targetUser.id,
                inline: true,
              },
              {
                name: ADMIN_MESSAGES.BAN.CONFIRMATION.JOINED_FIELD,
                value: memberSince,
                inline: true,
              },
              {
                name: ADMIN_MESSAGES.BAN.CONFIRMATION.TOP_ROLE_FIELD,
                value: topRole,
                inline: true,
              },
              {
                name: ADMIN_MESSAGES.BAN.CONFIRMATION.ROLE_COUNT_FIELD,
                value: `${roleCount} vai trò`,
                inline: true,
              },
              {
                name: ADMIN_MESSAGES.BAN.CONFIRMATION.REASON_FIELD,
                value: reason,
                inline: false,
              },
            ],
            footer: {
              text: `Yêu cầu bởi ${message.author.tag}`,
              iconURL: message.author.displayAvatarURL(),
            },
            hasTimestamp: true,
            avatar: targetUser.displayAvatarURL(),
          }),
        ],
        components: [
          new ActionRowBuilder().addComponents(
            new ButtonBuilder()
              .setCustomId('ban_confirm')
              .setLabel(ADMIN_MESSAGES.BUTTONS.CONFIRM)
              .setStyle(ButtonStyle.Danger),
            new ButtonBuilder()
              .setCustomId('ban_cancel')
              .setLabel(ADMIN_MESSAGES.BUTTONS.CANCEL)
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
        if (interaction.customId === 'ban_cancel') {
          return interaction.update({
            embeds: [
              createWarningEmbed({
                title: ADMIN_MESSAGES.BAN.CANCELLED.TITLE,
                description:
                  ADMIN_MESSAGES.BAN.CANCELLED.DESCRIPTION(displayName),
              }),
            ],
            components: [],
          });
        }

        // Execute ban
        try {
          // Check if already banned (double-check)
          const currentBans = await message.guild.bans.fetch();
          if (currentBans.has(targetUser.id)) {
            return interaction.update({
              embeds: [
                createErrorEmbed({
                  title: ADMIN_MESSAGES.VALIDATION.ALREADY_BANNED.TITLE,
                  description: 'Thành viên này đã bị cấm bởi người khác.',
                }),
              ],
              components: [],
            });
          }

          // Try to DM user before banning
          try {
            await targetUser.send({
              embeds: [
                createErrorEmbed({
                  title: ADMIN_MESSAGES.BAN.DM_MESSAGE.TITLE(
                    message.guild.name
                  ),
                  description: ADMIN_MESSAGES.BAN.DM_MESSAGE.DESCRIPTION(
                    message.guild.name
                  ),
                  fields: [
                    {
                      name: ADMIN_MESSAGES.BAN.DM_MESSAGE.GUILD_FIELD,
                      value: message.guild.name,
                      inline: true,
                    },
                    {
                      name: ADMIN_MESSAGES.BAN.DM_MESSAGE.REASON_FIELD,
                      value: reason,
                      inline: false,
                    },
                    {
                      name: ADMIN_MESSAGES.BAN.DM_MESSAGE.APPEAL_FIELD,
                      value: ADMIN_MESSAGES.BAN.DM_MESSAGE.APPEAL_VALUE,
                      inline: false,
                    },
                  ],
                }),
              ],
            });
          } catch (dmError) {
            // User has DMs disabled or blocked the bot - continue with ban
            console.log('[BAN] Could not DM user:', dmError.message);
          }

          // Perform the ban
          await message.guild.members.ban(targetUser.id, {
            reason: reason,
            deleteMessageSeconds: 0, // Don't delete any messages by default
          });

          await interaction.update({
            embeds: [
              createSuccessEmbed({
                title: ADMIN_MESSAGES.BAN.SUCCESS.TITLE,
                description:
                  ADMIN_MESSAGES.BAN.SUCCESS.DESCRIPTION(displayName),
                fields: [
                  {
                    name: ADMIN_MESSAGES.BAN.SUCCESS.MEMBER_FIELD,
                    value: userTag,
                    inline: true,
                  },
                  {
                    name: ADMIN_MESSAGES.BAN.SUCCESS.ID_FIELD,
                    value: targetUser.id,
                    inline: true,
                  },
                  {
                    name: ADMIN_MESSAGES.BAN.SUCCESS.JOINED_FIELD,
                    value: memberSince,
                    inline: true,
                  },
                  {
                    name: ADMIN_MESSAGES.BAN.SUCCESS.REASON_FIELD,
                    value: reason,
                    inline: false,
                  },
                ],
                footer: {
                  text: `Bởi ${message.author.tag}`,
                  iconURL: message.author.displayAvatarURL(),
                },
                hasTimestamp: true,
                thumbnail: targetUser.displayAvatarURL(),
              }),
            ],
            components: [],
          });
        } catch (err) {
          console.error('[BAN] Execution error:', err);
          await interaction.update({
            embeds: [
              createErrorEmbed({
                title: ADMIN_MESSAGES.BAN.EXECUTION_ERROR.TITLE,
                description:
                  ADMIN_MESSAGES.BAN.EXECUTION_ERROR.DESCRIPTION(displayName),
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
                  title: ADMIN_MESSAGES.BAN.TIMEOUT.TITLE,
                  description: ADMIN_MESSAGES.BAN.TIMEOUT.DESCRIPTION,
                }),
              ],
              components: [],
            })
            .catch(() => {});
        }
      });
    } catch (err) {
      console.error('[BAN] Command error:', err);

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
