import { ActionRowBuilder, ButtonBuilder, ButtonStyle } from 'discord.js';
import { hasKickMembersPermission } from '../../utils/checkPermissions.js';
import { getMemberById } from '../../utils/findMember.js';
import {
  createErrorEmbed,
  createSuccessEmbed,
  createWarningEmbed,
} from '../../utils/createEmbed.js';
import { DEFAULT_PREFIX } from '../../config/bot.js';
import { ADMIN_CONFIG } from '../../config/admin.js';
import { ADMIN_MESSAGES } from '../../messages/admin.js';

export default {
  name: 'kick',
  aliases: ['da', 'duoi'],

  async execute(message, args) {
    try {
      // Early permission validation
      if (!hasKickMembersPermission(message.member)) {
        return message.reply({
          embeds: [
            createErrorEmbed({
              title: ADMIN_MESSAGES.PERMISSIONS.KICK_MEMBERS.TITLE,
              description: ADMIN_MESSAGES.PERMISSIONS.KICK_MEMBERS.DESCRIPTION,
            }),
          ],
        });
      }

      const bot = message.guild.members.me;
      if (!bot.permissions.has('KickMembers')) {
        return message.reply({
          embeds: [
            createErrorEmbed({
              title: ADMIN_MESSAGES.PERMISSIONS.BOT_KICK_PERMISSION.TITLE,
              description:
                ADMIN_MESSAGES.PERMISSIONS.BOT_KICK_PERMISSION.DESCRIPTION,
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
                `\`${DEFAULT_PREFIX}kick @user [lý_do]\``,
                `\`${DEFAULT_PREFIX}kick @user Vi phạm nội quy\``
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
              description: ADMIN_MESSAGES.VALIDATION.INVALID_TARGET.DESCRIPTION(
                'Không thể kick bot.'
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
                'Không thể kick chính mình.'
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
                'Không thể kick chủ sở hữu máy chủ.'
              ),
            }),
          ],
        });
      }

      const targetMember = getMemberById(targetUser.id, message);
      if (!targetMember) {
        return message.reply({
          embeds: [
            createErrorEmbed({
              title: ADMIN_MESSAGES.VALIDATION.NOT_FOUND.TITLE,
              description: ADMIN_MESSAGES.VALIDATION.NOT_FOUND.DESCRIPTION,
            }),
          ],
        });
      }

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
                ADMIN_MESSAGES.VALIDATION.ROLE_HIERARCHY.DESCRIPTION('kick'),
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
                  'kick'
                ),
            }),
          ],
        });
      }

      if (!targetMember.kickable) {
        return message.reply({
          embeds: [
            createErrorEmbed({
              title: ADMIN_MESSAGES.VALIDATION.BOT_CANNOT_TARGET.TITLE,
              description:
                ADMIN_MESSAGES.VALIDATION.BOT_CANNOT_TARGET.DESCRIPTION('kick'),
            }),
          ],
        });
      }

      // Prepare kick data
      const reason = args.slice(1).join(' ') || 'Không có lý do';
      const displayName =
        targetMember.nickname || targetUser.displayName || targetUser.username;
      const userTag = `${displayName} (${targetUser.tag})`;

      // Get member info for confirmation
      const memberSince = targetMember.joinedAt
        ? `<t:${Math.floor(targetMember.joinedAt.getTime() / 1000)}:R>`
        : 'Không rõ';

      const roleCount = targetMember.roles.cache.size - 1; // Trừ @everyone
      const topRole =
        targetMember.roles.highest.id === message.guild.id
          ? 'Không có'
          : `<@&${targetMember.roles.highest.id}>`;

      // Send confirmation
      const confirmMsg = await message.reply({
        embeds: [
          createWarningEmbed({
            title: ADMIN_MESSAGES.KICK.CONFIRMATION.TITLE,
            description:
              ADMIN_MESSAGES.KICK.CONFIRMATION.DESCRIPTION(displayName),
            fields: [
              {
                name: ADMIN_MESSAGES.KICK.CONFIRMATION.MEMBER_FIELD,
                value: userTag,
                inline: true,
              },
              {
                name: ADMIN_MESSAGES.KICK.CONFIRMATION.JOINED_FIELD,
                value: memberSince,
                inline: true,
              },
              {
                name: ADMIN_MESSAGES.KICK.CONFIRMATION.TOP_ROLE_FIELD,
                value: topRole,
                inline: true,
              },
              {
                name: ADMIN_MESSAGES.KICK.CONFIRMATION.ROLE_COUNT_FIELD,
                value: `${roleCount} vai trò`,
                inline: true,
              },
              {
                name: ADMIN_MESSAGES.KICK.CONFIRMATION.ID_FIELD,
                value: targetUser.id,
                inline: true,
              },
              {
                name: ADMIN_MESSAGES.KICK.CONFIRMATION.REASON_FIELD,
                value: reason,
                inline: false,
              },
            ],
            footer: {
              text: `Yêu cầu bởi ${message.author.tag}`,
              iconURL: message.author.displayAvatarURL(),
            },
            hasTimestamp: true,
            thumbnail: targetUser.displayAvatarURL(),
          }),
        ],
        components: [
          new ActionRowBuilder().addComponents(
            new ButtonBuilder()
              .setCustomId('kick_confirm')
              .setLabel(ADMIN_MESSAGES.BUTTONS.CONFIRM)
              .setStyle(ButtonStyle.Danger),
            new ButtonBuilder()
              .setCustomId('kick_cancel')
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
        if (interaction.customId === 'kick_cancel') {
          return interaction.update({
            embeds: [
              createWarningEmbed({
                title: ADMIN_MESSAGES.KICK.CANCELLED.TITLE,
                description:
                  ADMIN_MESSAGES.KICK.CANCELLED.DESCRIPTION(displayName),
              }),
            ],
            components: [],
          });
        }

        // Execute kick
        try {
          const freshMember = getMemberById(targetUser.id, message);
          if (!freshMember) {
            return interaction.update({
              embeds: [
                createErrorEmbed({
                  title: ADMIN_MESSAGES.VALIDATION.NOT_FOUND.TITLE,
                  description: ADMIN_MESSAGES.VALIDATION.NOT_FOUND.DESCRIPTION,
                }),
              ],
              components: [],
            });
          }

          // Try to DM user before kicking
          try {
            await targetUser.send({
              embeds: [
                createWarningEmbed({
                  title: ADMIN_MESSAGES.KICK.DM_MESSAGE.TITLE(
                    message.guild.name
                  ),
                  description: ADMIN_MESSAGES.KICK.DM_MESSAGE.DESCRIPTION(
                    message.guild.name
                  ),
                  fields: [
                    {
                      name: ADMIN_MESSAGES.KICK.DM_MESSAGE.GUILD_FIELD,
                      value: message.guild.name,
                      inline: true,
                    },
                    {
                      name: ADMIN_MESSAGES.KICK.DM_MESSAGE.MODERATOR_FIELD,
                      value: message.author.tag,
                      inline: true,
                    },
                    {
                      name: ADMIN_MESSAGES.KICK.DM_MESSAGE.REASON_FIELD,
                      value: reason,
                      inline: false,
                    },
                    {
                      name: ADMIN_MESSAGES.KICK.DM_MESSAGE.REJOIN_FIELD,
                      value: ADMIN_MESSAGES.KICK.DM_MESSAGE.REJOIN_VALUE,
                      inline: false,
                    },
                  ],
                  thumbnail: message.guild.iconURL(),
                }),
              ],
            });
          } catch (dmError) {
            // User has DMs disabled or blocked the bot - continue with kick
            console.log('[KICK] Could not DM user:', dmError.message);
          }

          // Perform the kick
          await freshMember.kick(reason);

          await interaction.update({
            embeds: [
              createSuccessEmbed({
                title: ADMIN_MESSAGES.KICK.SUCCESS.TITLE,
                description:
                  ADMIN_MESSAGES.KICK.SUCCESS.DESCRIPTION(displayName),
                fields: [
                  {
                    name: ADMIN_MESSAGES.KICK.SUCCESS.MEMBER_FIELD,
                    value: userTag,
                    inline: true,
                  },
                  {
                    name: ADMIN_MESSAGES.KICK.SUCCESS.ID_FIELD,
                    value: targetUser.id,
                    inline: true,
                  },
                  {
                    name: ADMIN_MESSAGES.KICK.SUCCESS.JOINED_FIELD,
                    value: memberSince,
                    inline: true,
                  },
                  {
                    name: ADMIN_MESSAGES.KICK.SUCCESS.REASON_FIELD,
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
          console.error('[KICK] Execution error:', err);
          await interaction.update({
            embeds: [
              createErrorEmbed({
                title: ADMIN_MESSAGES.KICK.EXECUTION_ERROR.TITLE,
                description:
                  ADMIN_MESSAGES.KICK.EXECUTION_ERROR.DESCRIPTION(displayName),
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
                  title: ADMIN_MESSAGES.KICK.TIMEOUT.TITLE,
                  description: ADMIN_MESSAGES.KICK.TIMEOUT.DESCRIPTION,
                }),
              ],
              components: [],
            })
            .catch(() => {});
        }
      });
    } catch (err) {
      console.error('[KICK] Command error:', err);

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
