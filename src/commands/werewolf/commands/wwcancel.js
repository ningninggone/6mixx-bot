/**
 * Command: wwcancel
 * Hủy toàn bộ game Ma Sói đang diễn ra (chỉ admin)
 */

import { hasAdministratorPermission } from '../../../utils/checkPermissions.js';
import { cleanupGameThreads } from '../utils/channelManager.js';
import { gameRepository } from '../repositories/GameRepository.js';
import {
  createErrorEmbed,
  createSuccessEmbed,
  createWarningEmbed
} from '../../../utils/createEmbed.js';
import { WEREWOLF_MESSAGES } from '../utils/messages.js';

export default {
  name: 'wwcancel',
  description: 'Hủy toàn bộ game Ma Sói đang diễn ra (chỉ admin)',
  usage: 'wwcancel',

  async execute(message) {
    try {
      // Validation: Kiểm tra quyền admin (SILENT FAIL)
      if (!hasAdministratorPermission(message.member)) {
        return;
      }

      const guildId = message.guild.id;

      // Validation: Kiểm tra có game nào đang diễn ra không
      const activeGameResult = await gameRepository.findActiveGame(guildId);

      if (!activeGameResult.success || !activeGameResult.data) {
        const embed = createWarningEmbed({
          title: WEREWOLF_MESSAGES.WWCANCEL.NO_ACTIVE_GAME.TITLE,
          description: WEREWOLF_MESSAGES.WWCANCEL.NO_ACTIVE_GAME.DESCRIPTION
        });

        const errorMsg = await message.reply({ embeds: [embed] });
        setTimeout(() => errorMsg.delete().catch(() => {}), 5000);
        return;
      }

      const activeGame = activeGameResult.data;

      // Cleanup threads (archive)
      await cleanupGameThreads(message.guild, activeGame.createdThreads, true);
      console.log(`🗑️ Đã archive threads của game Ma Sói`);

      // Xóa game khỏi database
      await gameRepository.deleteGame(activeGame._id);
      console.log(`🗑️ Đã xóa game Ma Sói khỏi database`);

      // Tạo embed thông báo thành công
      const successEmbed = createSuccessEmbed({
        title: WEREWOLF_MESSAGES.WWCANCEL.SUCCESS.TITLE,
        description: WEREWOLF_MESSAGES.WWCANCEL.SUCCESS.DESCRIPTION(activeGame.hostId),
        fields: [
          {
            name: WEREWOLF_MESSAGES.WWCANCEL.SUCCESS.NEXT_STEP_FIELD.NAME,
            value: WEREWOLF_MESSAGES.WWCANCEL.SUCCESS.NEXT_STEP_FIELD.VALUE,
            inline: false
          }
        ]
      });

      await message.reply({ embeds: [successEmbed] });

      // Xóa lệnh của user
      await message.delete().catch(() => {});
    } catch (error) {
      console.error('❌ Lỗi lệnh wwcancel:', error);

      const errorEmbed = createErrorEmbed({
        title: WEREWOLF_MESSAGES.SYSTEM.ERROR.TITLE,
        description: WEREWOLF_MESSAGES.SYSTEM.ERROR.DESCRIPTION
      });

      const errorMsg = await message.reply({ embeds: [errorEmbed] });
      setTimeout(() => errorMsg.delete().catch(() => {}), 5000);
    }
  }
};

