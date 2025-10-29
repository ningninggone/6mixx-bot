import { EmbedBuilder, MessageFlags } from 'discord.js';
import { WerewolfGame } from '../../../database/models/WerewolfGame.js';

/**
 * Xử lý Guard action
 * @param {ButtonInteraction} interaction
 */
export async function handleGuardAction(interaction) {
  try {
    const [, , target, gameId] = interaction.customId.split('_');

    const game = await WerewolfGame.findById(gameId);
    if (!game || game.status !== 'night') {
      await interaction.reply({
        content: '❌ Game không hợp lệ hoặc không phải thời điểm đêm!',
        flags: [MessageFlags.Ephemeral],
      });
      return;
    }

    // Kiểm tra user có phải Guard không
    const player = game.players.find(
      (p) => p.userId === interaction.user.id && p.role === 'guard' && p.isAlive
    );

    if (!player) {
      await interaction.reply({
        content: '❌ Bạn không có quyền thực hiện hành động này!',
        flags: [MessageFlags.Ephemeral],
      });
      return;
    }

    // Lưu action
    const targetUserId = target === 'none' ? null : target;
    game.currentNightActions.guardProtected = targetUserId;
    game.currentNightActions.guardLastProtected = targetUserId; // Lưu để không bảo vệ lại đêm sau

    await game.save();

    const targetName = target === 'none' ? 'không ai' : `<@${target}>`;

    await interaction.reply({
      embeds: [
        new EmbedBuilder()
          .setColor('#3498DB')
          .setDescription(`✅ Bạn đã chọn bảo vệ ${targetName}.`),
      ],
      flags: [MessageFlags.Ephemeral],
    });

    // Disable buttons
    await interaction.message.edit({ components: [] });
  } catch (error) {
    console.error('❌ Lỗi handleGuardAction:', error);
    await interaction
      .reply({
        content: '❌ Có lỗi xảy ra!',
        flags: [MessageFlags.Ephemeral],
      })
      .catch(() => {});
  }
}

/**
 * Xử lý Seer action
 * @param {ButtonInteraction} interaction
 */
export async function handleSeerAction(interaction) {
  try {
    const [, , target, gameId] = interaction.customId.split('_');

    const game = await WerewolfGame.findById(gameId);
    if (!game || game.status !== 'night') {
      await interaction.reply({
        content: '❌ Game không hợp lệ hoặc không phải thời điểm đêm!',
        flags: [MessageFlags.Ephemeral],
      });
      return;
    }

    const player = game.players.find(
      (p) => p.userId === interaction.user.id && p.role === 'seer' && p.isAlive
    );

    if (!player) {
      await interaction.reply({
        content: '❌ Bạn không có quyền thực hiện hành động này!',
        flags: [MessageFlags.Ephemeral],
      });
      return;
    }

    if (target === 'none') {
      await interaction.reply({
        embeds: [
          new EmbedBuilder()
            .setColor('#9B59B6')
            .setDescription('✅ Bạn đã chọn không soi ai.'),
        ],
        flags: [MessageFlags.Ephemeral],
      });

      await interaction.message.edit({ components: [] });
      return;
    }

    // Kiểm tra target có phải sói không
    const targetPlayer = game.players.find((p) => p.userId === target);
    const isWolf = ['werewolf', 'sleep_wolf', 'curse_wolf'].includes(
      targetPlayer.role
    );

    game.currentNightActions.seerChecked = target;
    await game.save();

    const result = isWolf ? 'là **Sói**! 🐺' : 'không phải Sói (Dân làng) 👤';

    await interaction.reply({
      embeds: [
        new EmbedBuilder()
          .setColor(isWolf ? '#FF0000' : '#00FF00')
          .setDescription(`🔮 <@${target}> ${result}`),
      ],
      flags: [MessageFlags.Ephemeral],
    });

    await interaction.message.edit({ components: [] });
  } catch (error) {
    console.error('❌ Lỗi handleSeerAction:', error);
    await interaction
      .reply({
        content: '❌ Có lỗi xảy ra!',
        flags: [MessageFlags.Ephemeral],
      })
      .catch(() => {});
  }
}

/**
 * Xử lý Sleep Wolf action
 * @param {ButtonInteraction} interaction
 */
export async function handleSleepWolfAction(interaction) {
  try {
    const [, , target, gameId] = interaction.customId.split('_');

    const game = await WerewolfGame.findById(gameId);
    if (!game || game.status !== 'night') {
      await interaction.reply({
        content: '❌ Game không hợp lệ hoặc không phải thời điểm đêm!',
        flags: [MessageFlags.Ephemeral],
      });
      return;
    }

    const player = game.players.find(
      (p) =>
        p.userId === interaction.user.id && p.role === 'sleep_wolf' && p.isAlive
    );

    if (!player) {
      await interaction.reply({
        content: '❌ Bạn không có quyền thực hiện hành động này!',
        flags: [MessageFlags.Ephemeral],
      });
      return;
    }

    const targetUserId = target === 'none' ? null : target;
    game.currentNightActions.sleepWolfMuted = targetUserId;
    game.currentNightActions.sleepWolfLastMuted = targetUserId;

    await game.save();

    const targetName = target === 'none' ? 'không ai' : `<@${target}>`;

    await interaction.reply({
      embeds: [
        new EmbedBuilder()
          .setColor('#4B0082')
          .setDescription(`✅ Bạn đã chọn gây mê ${targetName}.`),
      ],
      flags: [MessageFlags.Ephemeral],
    });

    await interaction.message.edit({ components: [] });
  } catch (error) {
    console.error('❌ Lỗi handleSleepWolfAction:', error);
    await interaction
      .reply({
        content: '❌ Có lỗi xảy ra!',
        flags: [MessageFlags.Ephemeral],
      })
      .catch(() => {});
  }
}

/**
 * Xử lý Wolves action (voting)
 * @param {ButtonInteraction} interaction
 */
export async function handleWolvesAction(interaction) {
  try {
    const [, , target, gameId] = interaction.customId.split('_');

    const game = await WerewolfGame.findById(gameId);
    if (!game || game.status !== 'night') {
      await interaction.reply({
        content: '❌ Game không hợp lệ hoặc không phải thời điểm đêm!',
        flags: [MessageFlags.Ephemeral],
      });
      return;
    }

    const player = game.players.find(
      (p) =>
        p.userId === interaction.user.id &&
        ['werewolf', 'sleep_wolf', 'curse_wolf'].includes(p.role) &&
        p.isAlive
    );

    if (!player) {
      await interaction.reply({
        content: '❌ Bạn không có quyền thực hiện hành động này!',
        flags: [MessageFlags.Ephemeral],
      });
      return;
    }

    // Tạo voting map nếu chưa có
    if (!game.wolvesVotes) {
      game.wolvesVotes = new Map();
    }

    // Lưu vote
    game.wolvesVotes.set(interaction.user.id, target);

    // Đếm votes
    const voteCounts = {};
    for (const [, candidate] of game.wolvesVotes.entries()) {
      voteCounts[candidate] = (voteCounts[candidate] || 0) + 1;
    }

    // Tìm người có nhiều vote nhất
    let maxVotes = 0;
    let targetUserId = null;
    for (const [candidateId, count] of Object.entries(voteCounts)) {
      if (count > maxVotes) {
        maxVotes = count;
        targetUserId = candidateId;
      }
    }

    // Nếu hòa, random
    const topCandidates = Object.entries(voteCounts)
      .filter(([, count]) => count === maxVotes)
      .map(([id]) => id);

    if (topCandidates.length > 1) {
      targetUserId =
        topCandidates[Math.floor(Math.random() * topCandidates.length)];
    }

    game.currentNightActions.wolvesTarget = targetUserId;

    await game.save();

    await interaction.reply({
      embeds: [
        new EmbedBuilder()
          .setColor('#8B0000')
          .setDescription(
            `✅ Bạn đã vote <@${target}>.\n\nHiện tại: <@${targetUserId}> đang dẫn đầu.`
          ),
      ],
      flags: [MessageFlags.Ephemeral],
    });

    // Update embed để show current leading
    await interaction.message.edit({
      embeds: [
        new EmbedBuilder()
          .setColor('#8B0000')
          .setDescription(
            `Đêm nay, các Sói muốn chọn ai để giết?\n\nMỗi sói vote 1 người, người có nhiều vote nhất sẽ bị chọn.\n\n` +
              `**Hiện tại:** <@${targetUserId}> (${maxVotes} vote)`
          ),
      ],
    });
  } catch (error) {
    console.error('❌ Lỗi handleWolvesAction:', error);
    await interaction
      .reply({
        content: '❌ Có lỗi xảy ra!',
        flags: [MessageFlags.Ephemeral],
      })
      .catch(() => {});
  }
}

/**
 * Xử lý Curse Wolf action
 * @param {ButtonInteraction} interaction
 */
export async function handleCurseWolfAction(interaction) {
  try {
    const [, , decision, gameId] = interaction.customId.split('_');

    const game = await WerewolfGame.findById(gameId);
    if (!game || game.status !== 'night') {
      await interaction.reply({
        content: '❌ Game không hợp lệ hoặc không phải thời điểm đêm!',
        flags: [MessageFlags.Ephemeral],
      });
      return;
    }

    const player = game.players.find(
      (p) =>
        p.userId === interaction.user.id && p.role === 'curse_wolf' && p.isAlive
    );

    if (!player) {
      await interaction.reply({
        content: '❌ Bạn không có quyền thực hiện hành động này!',
        flags: [MessageFlags.Ephemeral],
      });
      return;
    }

    if (decision === 'yes') {
      game.currentNightActions.curseWolfTarget =
        game.currentNightActions.wolvesTarget;
      game.currentNightActions.curseWolfUsed = true;

      await game.save();

      await interaction.reply({
        embeds: [
          new EmbedBuilder()
            .setColor('#1C1C1C')
            .setDescription(
              `✅ Bạn đã nguyền <@${game.currentNightActions.wolvesTarget}>. Họ sẽ trở thành Sói!`
            ),
        ],
        flags: [MessageFlags.Ephemeral],
      });
    } else {
      await interaction.reply({
        embeds: [
          new EmbedBuilder()
            .setColor('#808080')
            .setDescription('✅ Bạn đã chọn không nguyền ai.'),
        ],
        flags: [MessageFlags.Ephemeral],
      });
    }

    await interaction.message.edit({ components: [] });
  } catch (error) {
    console.error('❌ Lỗi handleCurseWolfAction:', error);
    await interaction
      .reply({
        content: '❌ Có lỗi xảy ra!',
        flags: [MessageFlags.Ephemeral],
      })
      .catch(() => {});
  }
}

/**
 * Xử lý Witch action
 * @param {ButtonInteraction} interaction
 */
export async function handleWitchAction(interaction) {
  try {
    const parts = interaction.customId.split('_');
    const action = parts[2]; // save hoặc poison
    const target = parts[3]; // yes/no/userId/none

    const gameId = parts[parts.length - 1];

    const game = await WerewolfGame.findById(gameId);
    if (!game || game.status !== 'night') {
      await interaction.reply({
        content: '❌ Game không hợp lệ hoặc không phải thời điểm đêm!',
        flags: [MessageFlags.Ephemeral],
      });
      return;
    }

    const player = game.players.find(
      (p) => p.userId === interaction.user.id && p.role === 'witch' && p.isAlive
    );

    if (!player) {
      await interaction.reply({
        content: '❌ Bạn không có quyền thực hiện hành động này!',
        flags: [MessageFlags.Ephemeral],
      });
      return;
    }

    if (action === 'save') {
      if (target === 'yes') {
        game.currentNightActions.witchSaveTarget =
          game.currentNightActions.wolvesTarget;
        game.currentNightActions.witchSaveUsed = true;

        await game.save();

        await interaction.reply({
          embeds: [
            new EmbedBuilder()
              .setColor('#00FF00')
              .setDescription(
                `✅ Bạn đã cứu <@${game.currentNightActions.wolvesTarget}>.`
              ),
          ],
          flags: [MessageFlags.Ephemeral],
        });
      } else {
        await interaction.reply({
          embeds: [
            new EmbedBuilder()
              .setColor('#808080')
              .setDescription('✅ Bạn đã chọn không cứu.'),
          ],
          flags: [MessageFlags.Ephemeral],
        });
      }

      await interaction.message.edit({ components: [] });
    } else if (action === 'poison') {
      if (target === 'none') {
        await interaction.reply({
          embeds: [
            new EmbedBuilder()
              .setColor('#808080')
              .setDescription('✅ Bạn đã chọn không độc ai.'),
          ],
          flags: [MessageFlags.Ephemeral],
        });

        await interaction.message.edit({ components: [] });
        return;
      }

      game.currentNightActions.witchPoisonTarget = target;
      game.currentNightActions.witchPoisonUsed = true;

      await game.save();

      await interaction.reply({
        embeds: [
          new EmbedBuilder()
            .setColor('#8B008B')
            .setDescription(`✅ Bạn đã độc <@${target}>.`),
        ],
        flags: [MessageFlags.Ephemeral],
      });

      await interaction.message.edit({ components: [] });
    }
  } catch (error) {
    console.error('❌ Lỗi handleWitchAction:', error);
    await interaction
      .reply({
        content: '❌ Có lỗi xảy ra!',
        flags: [MessageFlags.Ephemeral],
      })
      .catch(() => {});
  }
}

/**
 * Xử lý Hunter action (khi bị chết)
 * @param {ButtonInteraction} interaction
 */
export async function handleHunterAction(interaction) {
  try {
    const [, , target, gameId] = interaction.customId.split('_');

    const game = await WerewolfGame.findById(gameId);
    if (!game) {
      await interaction.reply({
        content: '❌ Game không hợp lệ!',
        flags: [MessageFlags.Ephemeral],
      });
      return;
    }

    const player = game.players.find(
      (p) => p.userId === interaction.user.id && p.role === 'hunter'
    );

    if (!player) {
      await interaction.reply({
        content: '❌ Bạn không có quyền thực hiện hành động này!',
        flags: [MessageFlags.Ephemeral],
      });
      return;
    }

    const targetUserId = target === 'none' ? null : target;
    game.currentNightActions.hunterShot = targetUserId;

    await game.save();

    const targetName = target === 'none' ? 'không ai' : `<@${target}>`;

    await interaction.reply({
      embeds: [
        new EmbedBuilder()
          .setColor('#8B4513')
          .setDescription(`✅ Bạn đã chọn bắn ${targetName}.`),
      ],
      flags: [MessageFlags.Ephemeral],
    });

    await interaction.message.edit({ components: [] });
  } catch (error) {
    console.error('❌ Lỗi handleHunterAction:', error);
    await interaction
      .reply({
        content: '❌ Có lỗi xảy ra!',
        flags: [MessageFlags.Ephemeral],
      })
      .catch(() => {});
  }
}
