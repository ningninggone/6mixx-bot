import { ActionRowBuilder, ButtonBuilder, ButtonStyle } from 'discord.js';
import { isModerationManager } from '../../utils/checkPermissions.js';
import { getMemberById } from '../../utils/findMember.js';
import {
  createErrorEmbed,
  createSuccessEmbed,
  createWarningEmbed,
} from '../../utils/createEmbed.js';
import { DEFAULT_PREFIX } from '../constants/config.js';

const CONFIRMATION_TIMEOUT = 30_000;

export default {
  name: 'kick',
  aliases: ['đá', 'đuổi'],

  async execute(message, args) {
    try {
      // Early permission validation
      if (!isModerationManager(message)) {
        return message.reply({
          embeds: [
            createErrorEmbed(
              'THIẾU QUYỀN',
              'Bạn cần có quyền **Quản lý thành viên** hoặc **Kick thành viên** để thực hiện lệnh này.'
            ),
          ],
        });
      }

      const bot = message.guild.members.me;
      if (!bot.permissions.has('KickMembers')) {
        return message.reply({
          embeds: [
            createErrorEmbed(
              'THIẾU QUYỀN',
              'Bot cần có quyền **Kick thành viên** để thực hiện lệnh này.'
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
              `**Cách dùng:** \`${DEFAULT_PREFIX}kick @user [lý_do]\`\n\n` +
                `**Ví dụ:** \`${DEFAULT_PREFIX}kick @user Vi phạm nội quy\``
            ),
          ],
        });
      }

      if (targetUser.bot) {
        return message.reply({
          embeds: [createErrorEmbed('KHÔNG HỢP LỆ', 'Không thể kick bot.')],
        });
      }

      if (targetUser.id === message.author.id) {
        return message.reply({
          embeds: [
            createErrorEmbed('KHÔNG HỢP LỆ', 'Không thể kick chính mình.'),
          ],
        });
      }

      if (targetUser.id === message.guild.ownerId) {
        return message.reply({
          embeds: [
            createErrorEmbed(
              'KHÔNG HỢP LỆ',
              'Không thể kick chủ sở hữu máy chủ.'
            ),
          ],
        });
      }

      const targetMember = getMemberById(targetUser.id, message);
      if (!targetMember) {
        return message.reply({
          embeds: [
            createErrorEmbed(
              'KHÔNG TÌM THẤY',
              'Thành viên không tồn tại trong máy chủ.'
            ),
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
            createErrorEmbed(
              'THIẾU QUYỀN',
              'Không thể kick thành viên có vai trò cao hơn hoặc bằng bạn.'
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
              'Bot không thể kick thành viên có vai trò cao hơn hoặc bằng bot.'
            ),
          ],
        });
      }

      if (!targetMember.kickable) {
        return message.reply({
          embeds: [
            createErrorEmbed(
              'THIẾU QUYỀN',
              'Bot không thể kick thành viên này.'
            ),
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
          createWarningEmbed(
            'XÁC NHẬN KICK',
            `**${displayName}** sẽ bị kick khỏi máy chủ và có thể tham gia lại bằng link mời.`,
            [
              { name: 'Thành viên', value: userTag, inline: true },
              { name: 'Tham gia', value: memberSince, inline: true },
              { name: 'Vai trò cao nhất', value: topRole, inline: true },
              {
                name: 'Số vai trò',
                value: `${roleCount} vai trò`,
                inline: true,
              },
              { name: 'ID', value: targetUser.id, inline: true },
              { name: 'Lý do', value: reason, inline: false },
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
              .setCustomId('kick_confirm')
              .setLabel('Xác nhận')
              .setStyle(ButtonStyle.Danger),
            new ButtonBuilder()
              .setCustomId('kick_cancel')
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
        if (interaction.customId === 'kick_cancel') {
          return interaction.update({
            embeds: [
              createWarningEmbed(
                'ĐÃ HỦY',
                `Đã hủy lệnh kick **${displayName}**.`
              ),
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
                createErrorEmbed(
                  'KHÔNG TÌM THẤY',
                  'Thành viên không tồn tại trong máy chủ.'
                ),
              ],
              components: [],
            });
          }

          // Try to DM user before kicking
          try {
            await targetUser.send({
              embeds: [
                createWarningEmbed(
                  `BẠN ĐÃ BỊ KICK KHỎI ${message.guild.name.toUpperCase()}`,
                  `Bạn đã bị kick khỏi **${message.guild.name}** bởi moderator.`,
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
                      name: 'Tham gia lại',
                      value: 'Bạn có thể tham gia lại máy chủ nếu có link mời.',
                      inline: false,
                    },
                  ],
                  null,
                  false,
                  message.guild.iconURL()
                ),
              ],
            });
          } catch (dmError) {
            // User has DMs disabled or blocked the bot - continue with kick
            console.log('[KICK] Could not DM user:', dmError.message);
          }

          // Perform the kick
          await freshMember.kick(`${reason} | Bởi: ${message.author.tag}`);

          await interaction.update({
            embeds: [
              createSuccessEmbed(
                'ĐÃ KICK',
                `**${displayName}** đã bị kick khỏi máy chủ thành công.`,
                [
                  { name: 'Thành viên', value: userTag, inline: true },
                  { name: 'ID', value: targetUser.id, inline: true },
                  { name: 'Đã tham gia', value: memberSince, inline: true },
                  { name: 'Lý do', value: reason, inline: false },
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
          console.error('[KICK] Execution error:', err);
          await interaction.update({
            embeds: [
              createErrorEmbed(
                'LỖI',
                `Không thể kick **${displayName}**. Vui lòng thử lại sau.`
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
      console.error('[KICK] Command error:', err);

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
