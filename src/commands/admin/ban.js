import {
  EmbedBuilder,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
} from 'discord.js';
import {
  createErrorEmbed,
  createWarningEmbed,
} from '../../utils/createEmbed.js';

export default {
  name: 'ban',
  description: 'Cấm một thành viên khỏi server với xác nhận',

  async execute(message, args) {
    try {
      // Kiểm tra quyền Manage Members
      if (!message.member.permissions.has('ManageMembers')) {
        const embed = createErrorEmbed(
          'Không đủ quyền!',
          'Bạn cần quyền **Quản lý thành viên** để sử dụng lệnh này.'
        );
        return message.reply({ embeds: [embed] });
      }

      // Kiểm tra syntax
      if (args.length < 1) {
        const embed = createWarningEmbed(
          'Thiếu thông tin!',
          'Cách dùng: `m.ban @user [lý_do]`'
        );
        return message.reply({ embeds: [embed] });
      }

      // Parse user mention
      const targetUser = message.mentions.users.first();
      if (!targetUser) {
        const embed = createWarningEmbed(
          'Thiếu thông tin!',
          'Bạn cần tag người muốn cấm!'
        );
        return message.reply({ embeds: [embed] });
      }

      const targetMember = message.guild.members.cache.get(targetUser.id);
      if (!targetMember) {
        const embed = createWarningEmbed(
          'Không tìm thấy thành viên!',
          'Không tìm thấy thành viên này trong server!'
        );
        return message.reply({ embeds: [embed] });
      }

      // Không cho phép ban bot
      if (targetUser.bot) {
        const embed = createWarningEmbed(
          'Không thể ban bot!',
          'Không thể ban bot!'
        );
        return message.reply({ embeds: [embed] });
      }

      // Không cho phép ban chính mình
      if (targetUser.id === message.author.id) {
        const embed = createWarningEmbed(
          'Không thể ban chính mình!',
          'Bạn không thể ban chính mình!'
        );
        return message.reply({ embeds: [embed] });
      }

      // Check role hierarchy
      if (
        targetMember.roles.highest.position >=
        message.member.roles.highest.position
      ) {
        const embed = createWarningEmbed(
          'Không đủ quyền!',
          'Bạn không thể ban người có vai trò cao hơn hoặc bằng bạn!'
        );
        return message.reply({ embeds: [embed] });
      }

      // Check bot permissions
      if (!message.guild.members.me.permissions.has('BanMembers')) {
        const embed = createErrorEmbed(
          'Bot không đủ quyền!',
          'Bot không có quyền ban thành viên!'
        );
        return message.reply({ embeds: [embed] });
      }

      // Parse lý do (nếu có)
      const reason = args.slice(1).join(' ') || 'Không có lý do';

      // Tạo embed xác nhận
      const confirmEmbed = new EmbedBuilder()
        .setColor('#FF0000')
        .setTitle('Xác nhận ban thành viên')
        .setDescription(
          `Bạn có muốn cấm **${targetUser.tag}** khỏi máy chủ không?\n\n**Lưu ý:** Người này sẽ không thể tham gia lại server.`
        )
        .setThumbnail(targetUser.displayAvatarURL({ dynamic: true }))
        .addFields(
          {
            name: 'Thành viên',
            value: `${targetUser.tag} (${targetUser.id})`,
            inline: true,
          },
          {
            name: 'Lý do',
            value: reason,
            inline: false,
          }
        )
        .setFooter({
          text: `Yêu cầu bởi ${message.author.tag}`,
          iconURL: message.author.displayAvatarURL({ dynamic: true }),
        })
        .setTimestamp();

      // Tạo buttons
      const row = new ActionRowBuilder().addComponents(
        new ButtonBuilder()
          .setCustomId('ban_confirm')
          .setLabel('Đồng ý')
          .setStyle(ButtonStyle.Danger),
        new ButtonBuilder()
          .setCustomId('ban_cancel')
          .setLabel('Hủy')
          .setStyle(ButtonStyle.Secondary)
      );

      const response = await message.reply({
        embeds: [confirmEmbed],
        components: [row],
      });

      // Tạo collector cho buttons
      const collector = response.createMessageComponentCollector({
        filter: (interaction) => interaction.user.id === message.author.id,
        time: 30000, // 30 giây timeout
        max: 1,
      });

      collector.on('collect', async (interaction) => {
        try {
          if (interaction.customId === 'ban_confirm') {
            // Kiểm tra lại quyền trước khi ban (trong trường hợp permissions thay đổi)
            if (!message.guild.members.me.permissions.has('BanMembers')) {
              const embed = createErrorEmbed(
                'Bot không đủ quyền!',
                'Bot không còn quyền ban thành viên!'
              );
              return interaction.update({
                embeds: [embed],
                components: [],
              });
            }

            // Kiểm tra member vẫn còn trong server
            const currentMember = message.guild.members.cache.get(
              targetUser.id
            );
            if (!currentMember) {
              const embed = createWarningEmbed(
                'Thành viên đã rời server!',
                'Thành viên đã rời server!'
              );
              return interaction.update({
                embeds: [embed],
                components: [],
              });
            }

            // Thực hiện ban
            await currentMember.ban({
              reason: reason,
              deleteMessageSeconds: 86400, // Xóa tin nhắn 24h
            });

            // Tạo embed thành công
            const successEmbed = new EmbedBuilder()
              .setColor('#FF0000')
              .setTitle('Thành viên đã bị ban')
              .setThumbnail(targetUser.displayAvatarURL({ dynamic: true }))
              .addFields(
                {
                  name: 'Thành viên',
                  value: `${targetUser.tag} (${targetUser.id})`,
                  inline: true,
                },
                {
                  name: 'Lý do',
                  value: reason,
                  inline: false,
                }
              )
              .setFooter({
                text: `Yêu cầu bởi ${message.author.username}`,
                iconURL: message.author.displayAvatarURL({ dynamic: true }),
              })
              .setTimestamp();

            await interaction.update({
              content: '',
              embeds: [successEmbed],
              components: [],
            });

            // Log thông tin
            console.log(
              `${message.author.tag} đã ban ${targetUser.tag} vì: ${reason}`
            );
          } else if (interaction.customId === 'ban_cancel') {
            // Hủy ban
            const cancelEmbed = new EmbedBuilder()
              .setColor('#FFA500')
              .setTitle('Đã hủy ban')
              .setDescription(`Đã hủy ban **${targetUser.tag}**`);

            await interaction.update({
              content: '',
              embeds: [cancelEmbed],
              components: [],
            });
          }
        } catch (error) {
          console.error('❌ Lỗi khi thực hiện ban:', error);

          if (error.code === 50013) {
            const embed = createErrorEmbed(
              'Bot không đủ quyền!',
              'Bot không có quyền ban thành viên này!'
            );
            return interaction.update({
              embeds: [embed],
              components: [],
            });
          }

          const embed = createErrorEmbed(
            'Có lỗi xảy ra!',
            'Có lỗi xảy ra khi thực hiện ban!'
          );
          await interaction.update({
            embeds: [embed],
            components: [],
          });
        }
      });

      collector.on('end', async (collected, reason) => {
        if (reason === 'time') {
          // Timeout - disable buttons
          const timeoutEmbed = new EmbedBuilder()
            .setColor('#FFA500')
            .setTitle('Thời gian chờ đã hết')
            .setDescription(
              'Lệnh ban đã bị hủy do không có phản hồi trong 30 giây.'
            );

          try {
            await response.edit({
              embeds: [timeoutEmbed],
              components: [],
            });
          } catch {
            // Ignore error if message was deleted
          }
        }
      });
    } catch (error) {
      console.error('❌ Lỗi lệnh ban:', error);
      const errorEmbed = createErrorEmbed(
        'Có lỗi xảy ra!',
        'Vui lòng thử lại hoặc liên hệ Admin nếu lỗi vẫn tiếp tục.'
      );
      await message.reply({ embeds: [errorEmbed] });
    }
  },
};
