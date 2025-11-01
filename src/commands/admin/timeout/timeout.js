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
const MAX_TIMEOUT_DURATION = 28 * 24 * 60 * 60 * 1000; // 28 ngày (giới hạn Discord)

/**
 * Parse duration string với format linh hoạt
 * Hỗ trợ: 1d, 12h, 30m, 45s, 1d12h, 1d12h30m45s, v.v.
 * @param {string} input - Chuỗi thời gian
 * @returns {number|null} - Milliseconds hoặc null nếu không hợp lệ
 */
const parseDuration = (input) => {
  if (!input || typeof input !== 'string') return null;

  const timeString = input.toLowerCase().trim();

  // Regex để match các phần: số + đơn vị (d/h/m/s)
  const regex = /(\d+)\s*(d|h|m|s)/g;
  const matches = [...timeString.matchAll(regex)];

  if (matches.length === 0) return null;

  let totalMs = 0;

  for (const match of matches) {
    const value = parseInt(match[1], 10);
    const unit = match[2];

    if (isNaN(value) || value <= 0) return null;

    switch (unit) {
      case 'd': // days
        totalMs += value * 24 * 60 * 60 * 1000;
        break;
      case 'h': // hours
        totalMs += value * 60 * 60 * 1000;
        break;
      case 'm': // minutes
        totalMs += value * 60 * 1000;
        break;
      case 's': // seconds
        totalMs += value * 1000;
        break;
    }
  }

  // Kiểm tra giới hạn Discord (28 ngày)
  if (totalMs > MAX_TIMEOUT_DURATION) return null;

  // Kiểm tra thời gian tối thiểu (1 giây)
  if (totalMs < 1000) return null;

  return totalMs;
};

/**
 * Format duration từ milliseconds sang văn bản dễ đọc
 * @param {number} ms - Milliseconds
 * @returns {string} - Chuỗi đã format
 */
const formatDuration = (ms) => {
  const seconds = Math.floor(ms / 1000);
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
  name: 'timeout',
  aliases: ['to', 'mute', 'hanche'],

  async execute(message, args) {
    try {
      // Early permission validation
      if (!hasModerateMembersPermission(message.member)) {
        return message.reply({
          embeds: [
            createErrorEmbed({
              title: 'THIẾU QUYỀN',
              description:
                'Bạn cần có quyền **Hạn chế thành viên** để thực hiện lệnh này.',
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
              description:
                'Bot cần có quyền **Hạn chế thành viên** để thực hiện lệnh này.',
            }),
          ],
        });
      }

      // Parse and validate target
      const targetUser = message.mentions.users.first();
      if (!targetUser || args.length < 2) {
        return message.reply({
          embeds: [
            createErrorEmbed({
              title: 'SAI CÚ PHÁP',
              description:
                `**Cách dùng:** \`${DEFAULT_PREFIX}timeout @user <thời_gian> [lý_do]\`\n\n` +
                `**Định dạng thời gian:**\n` +
                `• \`1d\` - 1 ngày\n` +
                `• \`12h\` - 12 giờ\n` +
                `• \`30m\` - 30 phút\n` +
                `• \`45s\` - 45 giây\n` +
                `• \`1d12h\` - 1 ngày 12 giờ\n` +
                `• \`1d12h30m45s\` - 1 ngày 12 giờ 30 phút 45 giây\n\n` +
                `**Ví dụ:** \`${DEFAULT_PREFIX}timeout @user 2h30m Spam tin nhắn\``,
            }),
          ],
        });
      }

      const duration = parseDuration(args[1]);
      if (!duration) {
        return message.reply({
          embeds: [
            createErrorEmbed({
              title: 'KHÔNG HỢP LỆ',
              description:
                `Thời gian **${args[1]}** không hợp lệ.\n\n` +
                `**Định dạng hợp lệ:** 1d, 12h, 30m, 45s, 1d12h30m, v.v.\n` +
                `**Giới hạn:** Tối đa 28 ngày, tối thiểu 1 giây`,
            }),
          ],
        });
      }

      if (targetUser.bot) {
        return message.reply({
          embeds: [
            createErrorEmbed({
              title: 'KHÔNG HỢP LỆ',
              description: 'Không thể hạn chế bot.',
            }),
          ],
        });
      }

      if (targetUser.id === message.author.id) {
        return message.reply({
          embeds: [
            createErrorEmbed({
              title: 'KHÔNG HỢP LỆ',
              description: 'Không thể hạn chế chính mình.',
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
                'Không thể hạn chế thành viên có vai trò cao hơn hoặc bằng bạn.',
            }),
          ],
        });
      }

      if (!targetMember.moderatable) {
        return message.reply({
          embeds: [
            createErrorEmbed({
              title: 'THIẾU QUYỀN',
              description: 'Bot không thể hạn chế thành viên này.',
            }),
          ],
        });
      }

      if (targetMember.communicationDisabledUntilTimestamp > Date.now()) {
        return message.reply({
          embeds: [
            createErrorEmbed({
              title: 'KHÔNG HỢP LỆ',
              description:
                'Thành viên đã bị hạn chế. Vui lòng gỡ hạn chế trước.',
            }),
          ],
        });
      }

      // Prepare timeout data
      const reason = args.slice(2).join(' ') || 'Không có lý do';
      const displayName =
        targetMember.nickname || targetUser.displayName || targetUser.username;
      const userTag = `${displayName} (${targetUser.tag})`;
      const durationText = formatDuration(duration);

      // Send confirmation
      const confirmMsg = await message.reply({
        embeds: [
          createWarningEmbed({
            title: 'XÁC NHẬN HẠN CHẾ',
            description: `**${displayName}** sẽ không thể gửi tin nhắn, phản ứng hoặc tham gia kênh thoại trong **${durationText}**.`,
            fields: [
              { name: 'Thành viên', value: userTag, inline: true },
              { name: 'Thời gian', value: durationText, inline: true },
              { name: 'Lý do', value: reason, inline: false },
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
              .setCustomId('timeout_confirm')
              .setLabel('Đồng ý')
              .setStyle(ButtonStyle.Danger),
            new ButtonBuilder()
              .setCustomId('timeout_cancel')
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
        if (interaction.customId === 'timeout_cancel') {
          return interaction.update({
            embeds: [
              createWarningEmbed({
                title: 'ĐÃ HỦY',
                description: `Đã hủy lệnh hạn chế **${displayName}**.`,
              }),
            ],
            components: [],
          });
        }

        // Execute timeout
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

          if (freshMember.communicationDisabledUntilTimestamp > Date.now()) {
            return interaction.update({
              embeds: [
                createErrorEmbed({
                  title: 'KHÔNG HỢP LỆ',
                  description: 'Thành viên đã bị hạn chế bởi người khác.',
                }),
              ],
              components: [],
            });
          }

          await freshMember.timeout(
            duration,
            `${reason} | Bởi: ${message.author.tag}`
          );

          const expiresAt = Math.floor((Date.now() + duration) / 1000);

          await interaction.update({
            embeds: [
              createSuccessEmbed({
                title: 'ĐÃ HẠN CHẾ',
                description: `**${displayName}** đã bị hạn chế đến <t:${expiresAt}:f>`,
                fields: [
                  { name: 'Thành viên', value: userTag, inline: true },
                  { name: 'Thời gian', value: durationText, inline: true },
                  {
                    name: 'Kết thúc',
                    value: `<t:${expiresAt}:R>`,
                    inline: true,
                  },
                  { name: 'Lý do', value: reason, inline: false },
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
          console.error('[TIMEOUT] Execution error:', err);
          await interaction.update({
            embeds: [
              createErrorEmbed({
                title: 'LỖI',
                description: `Không thể hạn chế **${displayName}**. Vui lòng thử lại sau.`,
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
      console.error('[TIMEOUT] Command error:', err);

      const replyMethod =
        message.replied || message.deferred ? 'followUp' : 'reply';
      await message[replyMethod]({
        embeds: [
          createErrorEmbed({
            title: 'LỖI HỆ THỐNG',
            description:
              'Đã xảy ra lỗi không mong muốn khi xử lý lệnh.\n\nVui lòng thử lại hoặc liên hệ **Quản trị viên** để được hỗ trợ.',
          }),
        ],
      }).catch(() => {});
    }
  },
};
