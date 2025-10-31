import { ActionRowBuilder, ButtonBuilder, ButtonStyle } from 'discord.js';
import { hasBanMembersPermission } from '../../utils/checkPermissions.js';
import { getMemberById } from '../../utils/findMember.js';
import {
  createErrorEmbed,
  createSuccessEmbed,
  createWarningEmbed,
} from '../../utils/createEmbed.js';
import { DEFAULT_PREFIX } from '../constants/config.js';

const CONFIRMATION_TIMEOUT = 30_000;

export default {
  name: 'ban',
  aliases: ['cam', 'chan', 'block'],

  async execute(message, args) {
    try {
      // Early permission validation
      if (!hasBanMembersPermission(message.member)) {
        return message.reply({
          embeds: [
            createErrorEmbed(
              'THIẾU QUYỀN',
              'Bạn cần có quyền **Quản lý thành viên** hoặc **Ban thành viên** để thực hiện lệnh này.'
            ),
          ],
        });
      }

      const bot = message.guild.members.me;
      if (!bot.permissions.has('BanMembers')) {
        return message.reply({
          embeds: [
            createErrorEmbed(
              'THIẾU QUYỀN',
              'Bot cần có quyền **Ban thành viên** để thực hiện lệnh này.'
            ),
          ],
        });
      }

      // Parse and validate target
      const targetUser = message.mentions.users.first();
      if (!targetUser) {
        return message.reply({
          embeds: [
            createErrorEmbed(
              'SAI CÚ PHÁP',
              `**Cách dùng:** \`${DEFAULT_PREFIX}ban @user [lý_do]\`\n\n` +
                `**Ví dụ:** \`${DEFAULT_PREFIX}ban @user Vi phạm nghiêm trọng\``
            ),
          ],
        });
      }

      if (targetUser.bot) {
        return message.reply({
          embeds: [createErrorEmbed('KHÔNG HỢP LỆ', 'Không thể ban bot.')],
        });
      }

      if (targetUser.id === message.author.id) {
        return message.reply({
          embeds: [
            createErrorEmbed('KHÔNG HỢP LỆ', 'Không thể ban chính mình.'),
          ],
        });
      }

      if (targetUser.id === message.guild.ownerId) {
        return message.reply({
          embeds: [
            createErrorEmbed(
              'KHÔNG HỢP LỆ',
              'Không thể ban chủ sở hữu máy chủ.'
            ),
          ],
        });
      }

      // Check if user is already banned
      try {
        const banList = await message.guild.bans.fetch();
        if (banList.has(targetUser.id)) {
          return message.reply({
            embeds: [
              createErrorEmbed(
                'KHÔNG HỢP LỆ',
                'Thành viên này đã bị ban trước đó.'
              ),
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
              createErrorEmbed(
                'THIẾU QUYỀN',
                'Không thể ban thành viên có vai trò cao hơn hoặc bằng bạn.'
              ),
            ],
          });
        }

        if (
          targetMember.roles.highest.position >=
          message.guild.members.me.roles.highest.position
        ) {
          return message.reply({
            embeds: [
              createErrorEmbed(
                'THIẾU QUYỀN',
                'Bot không thể ban thành viên có vai trò cao hơn hoặc bằng bot.'
              ),
            ],
          });
        }

        if (!targetMember.bannable) {
          return message.reply({
            embeds: [
              createErrorEmbed(
                'THIẾU QUYỀN',
                'Bot không thể ban thành viên này.'
              ),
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
        ? '✅ Đang trong máy chủ'
        : '⚠️ Không trong máy chủ';

      // Send confirmation
      const confirmMsg = await message.reply({
        embeds: [
          createWarningEmbed(
            'XÁC NHẬN BAN',
            `**${displayName}** sẽ bị ban vĩnh viễn khỏi máy chủ và KHÔNG thể tham gia lại kể cả có link mời.`,
            [
              { name: 'Thành viên', value: userTag, inline: true },
              { name: 'Trạng thái', value: memberStatus, inline: true },
              { name: 'ID', value: targetUser.id, inline: true },
              { name: 'Tham gia', value: memberSince, inline: true },
              { name: 'Vai trò cao nhất', value: topRole, inline: true },
              {
                name: 'Số vai trò',
                value: `${roleCount} vai trò`,
                inline: true,
              },
              { name: 'Lý do', value: reason, inline: false },
              {
                name: '⚠️ CẢNH BÁO',
                value: 'Hành động này là **VĨNh VIỄN**. Cần unban để gỡ.',
                inline: false,
              },
            ],
            {
              text: `Yêu cầu bởi ${message.author.tag}`,
              iconURL: message.author.displayAvatarURL(),
            },
            true,
            targetUser.displayAvatarURL()
          ),
        ],
        components: [
          new ActionRowBuilder().addComponents(
            new ButtonBuilder()
              .setCustomId('ban_confirm')
              .setLabel('Xác nhận Ban')
              .setStyle(ButtonStyle.Danger),
            new ButtonBuilder()
              .setCustomId('ban_cancel')
              .setLabel('Hủy')
              .setStyle(ButtonStyle.Secondary)
          ),
        ],
      });

      // Handle user interaction
      const collector = confirmMsg.createMessageComponentCollector({
        filter: (i) => i.user.id === message.author.id,
        time: CONFIRMATION_TIMEOUT,
        max: 1,
      });

      collector.on('collect', async (interaction) => {
        if (interaction.customId === 'ban_cancel') {
          return interaction.update({
            embeds: [
              createWarningEmbed(
                'ĐÃ HỦY',
                `Đã hủy lệnh ban **${displayName}**.`
              ),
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
                createErrorEmbed(
                  'KHÔNG HỢP LỆ',
                  'Thành viên này đã bị ban bởi người khác.'
                ),
              ],
              components: [],
            });
          }

          // Try to DM user before banning
          try {
            await targetUser.send({
              embeds: [
                createErrorEmbed(
                  `BẠN ĐÃ BỊ BAN KHỎI ${message.guild.name.toUpperCase()}`,
                  `Bạn đã bị ban vĩnh viễn khỏi **${message.guild.name}** bởi moderator.`,
                  [
                    {
                      name: 'Máy chủ',
                      value: message.guild.name,
                      inline: true,
                    },
                    {
                      name: 'Moderator',
                      value: message.author.tag,
                      inline: true,
                    },
                    { name: 'Lý do', value: reason, inline: false },
                    {
                      name: '⚠️ Lưu ý',
                      value:
                        'Đây là lệnh ban **vĩnh viễn**. Bạn không thể tham gia lại máy chủ này kể cả có link mời. Liên hệ ban quản trị nếu bạn cho rằng đây là nhầm lẫn.',
                      inline: false,
                    },
                  ]
                ),
              ],
            });
          } catch (dmError) {
            // User has DMs disabled or blocked the bot - continue with ban
            console.log('[BAN] Could not DM user:', dmError.message);
          }

          // Perform the ban
          await message.guild.members.ban(targetUser.id, {
            reason: `${reason} | Bởi: ${message.author.tag}`,
            deleteMessageSeconds: 0, // Don't delete any messages by default
          });

          await interaction.update({
            embeds: [
              createSuccessEmbed(
                'ĐÃ BAN',
                `**${displayName}** đã bị ban vĩnh viễn khỏi máy chủ.`,
                [
                  { name: 'Thành viên', value: userTag, inline: true },
                  { name: 'ID', value: targetUser.id, inline: true },
                  { name: 'Đã tham gia', value: memberSince, inline: true },
                  { name: 'Lý do', value: reason, inline: false },
                  {
                    name: 'Gỡ ban',
                    value: `Sử dụng \`${DEFAULT_PREFIX}unban ${targetUser.id}\` để gỡ ban.`,
                    inline: false,
                  },
                ],
                {
                  text: `Bởi ${message.author.tag}`,
                  iconURL: message.author.displayAvatarURL(),
                },
                true,
                targetUser.displayAvatarURL()
              ),
            ],
            components: [],
          });
        } catch (err) {
          console.error('[BAN] Execution error:', err);
          await interaction.update({
            embeds: [
              createErrorEmbed(
                'LỖI',
                `Không thể ban **${displayName}**. Vui lòng thử lại sau.\n\n` +
                  `**Chi tiết lỗi:** ${err.message}`
              ),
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
                createWarningEmbed(
                  'HẾT THỜI GIAN',
                  'Bạn đã không phản hồi trong 30 giây. Lệnh đã bị hủy.'
                ),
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
          createErrorEmbed(
            'LỖI HỆ THỐNG',
            'Đã xảy ra lỗi không mong muốn khi xử lý lệnh.\n\nVui lòng thử lại hoặc liên hệ Admin để được hỗ trợ.'
          ),
        ],
      }).catch(() => {});
    }
  },
};
