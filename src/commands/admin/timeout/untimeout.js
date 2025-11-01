import { ActionRowBuilder, ButtonBuilder, ButtonStyle } from 'discord.js';
import { hasModerateMembersPermission } from '../../../utils/checkPermissions.js';
import { getMemberById } from '../../../utils/findMember.js';
import {
  createErrorEmbed,
  createSuccessEmbed,
  createWarningEmbed,
} from '../../../utils/createEmbed.js';
import { DEFAULT_PREFIX } from '../../../config/bot.js';
import { ADMIN_CONFIG } from '../../../config/admin.js';

/**
 * Format thời gian còn lại của timeout
 * @param {number} timestamp - Timestamp kết thúc timeout
 * @returns {string} - Chuỗi đã format
 */
const formatRemainingTime = (timestamp) => {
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
  if (seconds % 60 > 0 && parts.length === 0)
    parts.push(`${seconds % 60} giây`);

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
              title: 'THIẾU QUYỀN',
              description: 'Bạn cần có quyền **Hạn chế thành viên** để thực hiện lệnh này.',
            }),
          ],
        });
      }

      const bot = message.guild.members.me;
      if (!hasModerateMembersPermission(bot)) {
        return message.reply({
          embeds: [
            createErrorEmbed({
              title: 'THIẾU QUYỀN',
              description: 'Bot cần có quyền **Hạn chế thành viên** để thực hiện lệnh này.',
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
              title: 'SAI CÚ PHÁP',
              description:
                `**Cách dùng:** \`${DEFAULT_PREFIX}untimeout @user [lý_do]\`\n\n` +
                `**Ví dụ:** \`${DEFAULT_PREFIX}untimeout @user Đã nhận lỗi\``,
            }),
          ],
        });
      }

      if (targetUser.bot) {
        return message.reply({
          embeds: [
            createErrorEmbed({
              title: 'KHÔNG HỢP LỆ',
              description: 'Bot không thể bị hạn chế.',
            }),
          ],
        });
      }

      if (targetUser.id === message.author.id) {
        return message.reply({
          embeds: [
            createErrorEmbed({
              title: 'KHÔNG HỢP LỆ',
              description: 'Không thể gỡ hạn chế chính mình.',
            }),
          ],
        });
      }

      const targetMember = getMemberById(targetUser.id, message);
      if (!targetMember) {
        return message.reply({
          embeds: [
            createErrorEmbed({
              title: 'KHÔNG TÌM THẤY',
              description: 'Thành viên không tồn tại trong máy chủ.',
            }),
          ],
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
              title: 'KHÔNG HỢP LỆ',
              description: 'Thành viên này không bị hạn chế.',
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
              title: 'THIẾU QUYỀN',
              description:
                'Không thể gỡ hạn chế thành viên có vai trò cao hơn hoặc bằng bạn.',
            }),
          ],
        });
      }

      if (!targetMember.moderatable) {
        return message.reply({
          embeds: [
            createErrorEmbed({
              title: 'THIẾU QUYỀN',
              description: 'Bot không thể gỡ hạn chế thành viên này.',
            }),
          ],
        });
      }

      // Prepare untimeout data
      const reason = args.slice(1).join(' ') || 'Không có lý do';
      const displayName =
        targetMember.nickname || targetUser.displayName || targetUser.username;
      const userTag = `${displayName} (${targetUser.tag})`;
      const remainingTime = formatRemainingTime(
        targetMember.communicationDisabledUntilTimestamp
      );
      const expiresAt = Math.floor(
        targetMember.communicationDisabledUntilTimestamp / 1000
      );

      // Send confirmation
      const confirmMsg = await message.reply({
        embeds: [
          createWarningEmbed({
            title: 'XÁC NHẬN GỠ HẠN CHẾ',
            description: `**${displayName}** sẽ được gỡ hạn chế và có thể gửi tin nhắn, phản ứng và tham gia kênh thoại trở lại.`,
            fields: [
              { name: 'Thành viên', value: userTag, inline: true },
              {
                name: 'Thời gian còn lại',
                value: `${remainingTime} (<t:${expiresAt}:R>)`,
                inline: true,
              },
              { name: 'Lý do gỡ', value: reason, inline: false },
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
              .setCustomId('untimeout_confirm')
              .setLabel('Xác nhận')
              .setStyle(ButtonStyle.Success),
            new ButtonBuilder()
              .setCustomId('untimeout_cancel')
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
        if (interaction.customId === 'untimeout_cancel') {
          return interaction.update({
            embeds: [
              createWarningEmbed({
                title: 'ĐÃ HỦY',
                description: `Đã hủy lệnh gỡ hạn chế **${displayName}**.`,
              }),
            ],
            components: [],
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
                  description: 'Thành viên không tồn tại trong máy chủ.',
                }),
              ],
              components: [],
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
                  description: 'Thành viên này không còn bị hạn chế.',
                }),
              ],
              components: [],
            });
          }

          // Remove timeout by setting it to null
          await freshMember.timeout(
            null,
            `${reason} | Bởi: ${message.author.tag}`
          );

          await interaction.update({
            embeds: [
              createSuccessEmbed({
                title: 'ĐÃ GỠ HẠN CHẾ',
                description: `**${displayName}** đã được gỡ hạn chế thành công.`,
                fields: [
                  { name: 'Thành viên', value: userTag, inline: true },
                  {
                    name: 'Thời gian đã hạn chế',
                    value: remainingTime,
                    inline: true,
                  },
                  { name: 'Lý do gỡ', value: reason, inline: false },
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
          console.error('[UNTIMEOUT] Execution error:', err);
          await interaction.update({
            embeds: [
              createErrorEmbed({
                title: 'LỖI',
                description: `Không thể gỡ hạn chế **${displayName}**. Vui lòng thử lại sau.`,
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
                  description: 'Bạn đã không phản hồi trong 30 giây. Lệnh đã bị hủy.',
                }),
              ],
              components: [],
            })
            .catch(() => {});
        }
      });
    } catch (err) {
      console.error('[UNTIMEOUT] Command error:', err);

      const replyMethod =
        message.replied || message.deferred ? 'followUp' : 'reply';
      await message[replyMethod]({
        embeds: [
          createErrorEmbed({
            title: 'LỖI HỆ THỐNG',
            description:
              'Đã xảy ra lỗi không mong muốn khi xử lý lệnh.\n\nVui lòng thử lại hoặc liên hệ *Quản trị viên* để được hỗ trợ.',
          }),
        ],
      }).catch(() => {});
    }
  },
};
