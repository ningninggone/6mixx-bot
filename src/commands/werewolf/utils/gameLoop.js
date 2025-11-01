import { ActionRowBuilder, ButtonBuilder, ButtonStyle } from 'discord.js';
import { WerewolfGame } from '../../../database/models/WerewolfGame.js';
import { checkWinCondition } from './winConditionChecker.js';
import { getRoleInfo } from '../../../database/data/werewolf.js';
import {
  createWarningEmbed,
  createSuccessEmbed,
  createInfoEmbed,
} from '../../../utils/createEmbed.js';
import { WEREWOLF_CONFIG } from '../../../config/werewolf.js';
import { WEREWOLF_MESSAGES } from '../../../messages/werewolf.js';

/**
 * Bắt đầu chu kỳ đêm
 * @param {Client} client
 * @param {WerewolfGame} game
 */
export async function startNightPhase(client, game) {
  try {
    const discussionChannel = await client.channels.fetch(
      game.createdChannels.discussionText
    );

    // Gửi thông báo đêm
    await discussionChannel.send({
      embeds: [
        createInfoEmbed({
          title: WEREWOLF_MESSAGES.GAME_LOOP.NIGHT_START.TITLE(game.dayNumber),
          description: WEREWOLF_MESSAGES.GAME_LOOP.NIGHT_START.DESCRIPTION,
          footer: { text: WEREWOLF_MESSAGES.GAME_LOOP.NIGHT_START.FOOTER },
        }),
      ],
    });

    // Reset night actions (giữ lại guardLastProtected và sleepWolfLastMuted từ đêm trước)
    const previousGuardProtected =
      game.currentNightActions.guardLastProtected || null;
    const previousSleepWolfMuted =
      game.currentNightActions.sleepWolfLastMuted || null;

    game.currentNightActions = {
      guardProtected: null,
      guardLastProtected: previousGuardProtected, // Người được bảo vệ đêm trước
      guardVoted: false,
      seerChecked: null,
      seerVoted: false,
      sleepWolfMuted: null,
      sleepWolfLastMuted: previousSleepWolfMuted, // Người bị gây mê đêm trước
      sleepWolfVoted: false,
      wolvesTarget: null,
      wolvesVotes: new Map(),
      wolvesAllVoted: false,
      curseWolfTarget: null,
      curseWolfVoted: false,
      witchSaveTarget: null,
      witchSaveVoted: false,
      witchPoisonTarget: null,
      witchPoisonVoted: false,
      hunterShot: null,
      hunterVoted: false,
    };

    await game.save();

    // Thực hiện các action theo thứ tự
    await executeNightActions(client, game);
  } catch (error) {
    console.error('❌ Lỗi startNightPhase:', error);
  }
}

/**
 * Thực hiện các night actions theo thứ tự
 * @param {Client} client
 * @param {WerewolfGame} game
 */
async function executeNightActions(client, game) {
  const discussionChannel = await client.channels.fetch(
    game.createdChannels.discussionText
  );

  // Action 1: Bảo vệ (nightActionTime)
  if (hasRole(game, WEREWOLF_CONFIG.ROLES.GUARD)) {
    await handleGuardPhase(client, game, discussionChannel);
    await delay(WEREWOLF_CONFIG.TIMING.ACTION_DELAY);
  }

  // Action 2: Tiên tri (nightActionTime)
  if (hasRole(game, WEREWOLF_CONFIG.ROLES.SEER)) {
    await handleSeerPhase(client, game, discussionChannel);
    await delay(WEREWOLF_CONFIG.TIMING.ACTION_DELAY);
  }

  // Action 3: Sói gây mê (nightActionTime)
  if (hasRole(game, WEREWOLF_CONFIG.ROLES.SLEEP_WOLF)) {
    await handleSleepWolfPhase(client, game, discussionChannel);
    await delay(WEREWOLF_CONFIG.TIMING.ACTION_DELAY);
  }

  // Action 4: Đàn sói (wolvesDiscussionTime)
  await handleWolvesPhase(client, game, discussionChannel);
  await delay(WEREWOLF_CONFIG.TIMING.ACTION_DELAY);

  // Action 5: Sói nguyền (nightActionTime)
  if (hasRole(game, WEREWOLF_CONFIG.ROLES.CURSE_WOLF)) {
    await handleCurseWolfPhase(client, game, discussionChannel);
    await delay(WEREWOLF_CONFIG.TIMING.ACTION_DELAY);
  }

  // Action 6: Phù thủy (nightActionTime)
  if (hasRole(game, WEREWOLF_CONFIG.ROLES.WITCH)) {
    await handleWitchPhase(client, game, discussionChannel);
    await delay(WEREWOLF_CONFIG.TIMING.ACTION_DELAY);
  }

  // Kết thúc đêm, chuyển sang ngày
  await startDayPhase(client, game);
}

/**
 * Xử lý phase Bảo vệ
 */
async function handleGuardPhase(client, game, discussionChannel) {
  const guardPlayer = game.players.find(
    (p) => p.role === WEREWOLF_CONFIG.ROLES.GUARD && p.isAlive
  );

  // Luôn thông báo để không lộ role
  await discussionChannel.send({
    embeds: [
      createInfoEmbed({
        description: WEREWOLF_MESSAGES.GAME_LOOP.GUARD_WAKE.DESCRIPTION,
      }),
    ],
  });

  if (!guardPlayer) {
    // Nếu chết, delay để giả lập role vẫn còn sống
    await delay(WEREWOLF_CONFIG.TIMING.DEAD_ROLE_DELAY);
    await discussionChannel.send({
      embeds: [
        createInfoEmbed({
          description:
            WEREWOLF_MESSAGES.GAME_LOOP.GUARD_ACTION.ACTION_COMPLETE
              .DESCRIPTION,
        }),
      ],
    });
    return;
  }

  const guardChannel = await client.channels.fetch(game.createdChannels.guard);

  // Lấy danh sách người có thể bảo vệ (trừ người bảo vệ đêm trước)
  const alivePlayers = game.players.filter((p) => p.isAlive);
  const canProtect = alivePlayers.filter(
    (p) => p.userId !== game.currentNightActions.guardLastProtected
  );

  // Tạo buttons
  const buttons = createPlayerButtons(canProtect, 'ww_guard', game._id);
  buttons.push(
    new ButtonBuilder()
      .setCustomId(`ww_guard_none_${game._id}`)
      .setLabel('Không bảo vệ ai')
      .setStyle(ButtonStyle.Secondary)
  );

  const rows = createButtonRows(buttons);

  await guardChannel.send({
    content: `<@${guardPlayer.userId}>`,
    embeds: [
      createInfoEmbed({
        title: WEREWOLF_MESSAGES.GAME_LOOP.GUARD_ACTION.TITLE,
        description: WEREWOLF_MESSAGES.GAME_LOOP.GUARD_ACTION.DESCRIPTION,
      }),
    ],
    components: rows,
  });

  // Đợi action time hoặc cho đến khi guard vote xong (với countdown trong kênh guard)
  await delayWithSkip(
    game.settings.nightActionTime *
      WEREWOLF_CONFIG.TIMING.STATUS_CHECK_INTERVAL,
    async () => {
      const g = await WerewolfGame.findById(game._id);
      return g?.currentNightActions?.guardVoted || false;
    },
    guardChannel
  );

  // Reload game
  const updatedGame = await WerewolfGame.findById(game._id);
  Object.assign(game, updatedGame);

  // Lưu lại người được bảo vệ cho đêm sau
  game.currentNightActions.guardLastProtected =
    updatedGame.currentNightActions.guardProtected || null;
  await game.save();

  // Thông báo kết quả trong kênh guard
  if (updatedGame.currentNightActions.guardProtected) {
    const protectedPlayer = `<@${updatedGame.currentNightActions.guardProtected}>`;
    await guardChannel.send({
      embeds: [
        createInfoEmbed({
          title: WEREWOLF_MESSAGES.NIGHT_ACTION_HANDLERS.GUARD.RESULT.TITLE,
          description:
            WEREWOLF_MESSAGES.NIGHT_ACTION_HANDLERS.GUARD.RESULT.DESCRIPTION(
              protectedPlayer
            ),
        }),
      ],
    });
  } else {
    await guardChannel.send({
      embeds: [
        createInfoEmbed({
          description:
            WEREWOLF_MESSAGES.NIGHT_ACTION_HANDLERS.GUARD.SKIP.DESCRIPTION,
        }),
      ],
    });
  }

  await discussionChannel.send({
    embeds: [
      createInfoEmbed({
        description: '_Bảo vệ đã hoàn thành nhiệm vụ, mời đi ngủ..._',
      }),
    ],
  });
}

/**
 * Xử lý phase Tiên tri
 */
async function handleSeerPhase(client, game, discussionChannel) {
  const seerPlayer = game.players.find(
    (p) => p.role === WEREWOLF_CONFIG.ROLES.SEER && p.isAlive
  );

  // Luôn thông báo để không lộ role
  await discussionChannel.send({
    embeds: [
      createInfoEmbed({
        description: WEREWOLF_MESSAGES.GAME_LOOP.SEER_WAKE.DESCRIPTION,
      }),
    ],
  });

  if (!seerPlayer) {
    // Nếu chết, delay để giả lập role vẫn còn sống
    await delay(WEREWOLF_CONFIG.TIMING.DEAD_ROLE_DELAY);
    await discussionChannel.send({
      embeds: [
        createInfoEmbed({
          description:
            WEREWOLF_MESSAGES.GAME_LOOP.SEER_ACTION.ACTION_COMPLETE.DESCRIPTION,
        }),
      ],
    });
    return;
  }

  const seerChannel = await client.channels.fetch(game.createdChannels.seer);
  const alivePlayers = game.players.filter(
    (p) => p.isAlive && p.userId !== seerPlayer.userId
  );

  const buttons = createPlayerButtons(alivePlayers, 'ww_seer', game._id);
  buttons.push(
    new ButtonBuilder()
      .setCustomId(`ww_seer_none_${game._id}`)
      .setLabel('Không soi ai')
      .setStyle(ButtonStyle.Secondary)
  );

  const rows = createButtonRows(buttons);

  await seerChannel.send({
    content: `<@${seerPlayer.userId}>`,
    embeds: [
      createInfoEmbed({
        title: WEREWOLF_MESSAGES.GAME_LOOP.SEER_ACTION.TITLE,
        description: WEREWOLF_MESSAGES.GAME_LOOP.SEER_ACTION.DESCRIPTION,
      }),
    ],
    components: rows,
  });

  // Đợi action time hoặc cho đến khi seer vote xong (với countdown trong kênh seer)
  await delayWithSkip(
    game.settings.nightActionTime *
      WEREWOLF_CONFIG.TIMING.STATUS_CHECK_INTERVAL,
    async () => {
      const g = await WerewolfGame.findById(game._id);
      return g?.currentNightActions?.seerVoted || false;
    },
    seerChannel
  );

  const updatedGame = await WerewolfGame.findById(game._id);
  Object.assign(game, updatedGame);

  // Thông báo kết quả trong kênh seer
  if (updatedGame.currentNightActions.seerChecked) {
    const targetPlayer = game.players.find(
      (p) => p.userId === updatedGame.currentNightActions.seerChecked
    );
    const isWolf = [
      WEREWOLF_CONFIG.ROLES.WEREWOLF,
      WEREWOLF_CONFIG.ROLES.SLEEP_WOLF,
      WEREWOLF_CONFIG.ROLES.CURSE_WOLF,
    ].includes(targetPlayer?.role);
    const targetName = `<@${updatedGame.currentNightActions.seerChecked}>`;
    const roleName =
      getRoleInfo(targetPlayer?.role)?.name ||
      targetPlayer?.role ||
      'Không xác định';
    await seerChannel.send({
      embeds: [
        createInfoEmbed({
          title: WEREWOLF_MESSAGES.NIGHT_ACTION_HANDLERS.SEER.RESULT.TITLE,
          description:
            WEREWOLF_MESSAGES.NIGHT_ACTION_HANDLERS.SEER.RESULT.DESCRIPTION(
              targetName,
              isWolf,
              roleName
            ),
        }),
      ],
    });
  } else {
    await seerChannel.send({
      embeds: [
        createInfoEmbed({
          description:
            WEREWOLF_MESSAGES.NIGHT_ACTION_HANDLERS.SEER.SKIP.DESCRIPTION,
        }),
      ],
    });
  }

  await discussionChannel.send({
    embeds: [
      createInfoEmbed({
        description:
          WEREWOLF_MESSAGES.GAME_LOOP.SEER_ACTION.ACTION_COMPLETE.DESCRIPTION,
      }),
    ],
  });
}

/**
 * Xử lý phase Sói gây mê
 */
async function handleSleepWolfPhase(client, game, discussionChannel) {
  const sleepWolfPlayer = game.players.find(
    (p) => p.role === WEREWOLF_CONFIG.ROLES.SLEEP_WOLF && p.isAlive
  );

  // Luôn thông báo để không lộ role
  await discussionChannel.send({
    embeds: [
      createInfoEmbed({
        description: WEREWOLF_MESSAGES.GAME_LOOP.SLEEP_WOLF_WAKE.DESCRIPTION,
      }),
    ],
  });

  if (!sleepWolfPlayer) {
    // Nếu chết, delay để giả lập role vẫn còn sống
    await delay(WEREWOLF_CONFIG.TIMING.DEAD_ROLE_DELAY);
    await discussionChannel.send({
      embeds: [
        createInfoEmbed({
          description:
            WEREWOLF_MESSAGES.GAME_LOOP.SLEEP_WOLF_ACTION.ACTION_COMPLETE
              .DESCRIPTION,
        }),
      ],
    });
    return;
  }

  const sleepWolfChannel = await client.channels.fetch(
    game.createdChannels.sleepWolf
  );
  const alivePlayers = game.players.filter((p) => p.isAlive);
  const canMute = alivePlayers.filter(
    (p) => p.userId !== game.currentNightActions.sleepWolfLastMuted
  );

  const buttons = createPlayerButtons(canMute, 'ww_sleepwolf', game._id);
  buttons.push(
    new ButtonBuilder()
      .setCustomId(`ww_sleepwolf_none_${game._id}`)
      .setLabel('Không gây mê ai')
      .setStyle(ButtonStyle.Secondary)
  );

  const rows = createButtonRows(buttons);

  await sleepWolfChannel.send({
    content: `<@${sleepWolfPlayer.userId}>`,
    embeds: [
      createInfoEmbed({
        title: WEREWOLF_MESSAGES.GAME_LOOP.SLEEP_WOLF_ACTION.TITLE,
        description: WEREWOLF_MESSAGES.GAME_LOOP.SLEEP_WOLF_ACTION.DESCRIPTION,
      }),
    ],
    components: rows,
  });

  // Đợi action time hoặc cho đến khi sleep wolf vote xong (với countdown)
  await delayWithSkip(
    game.settings.nightActionTime *
      WEREWOLF_CONFIG.TIMING.STATUS_CHECK_INTERVAL,
    async () => {
      const g = await WerewolfGame.findById(game._id);
      return g?.currentNightActions?.sleepWolfVoted || false;
    },
    sleepWolfChannel
  );

  const updatedGame = await WerewolfGame.findById(game._id);
  Object.assign(game, updatedGame);

  // Lưu lại người bị gây mê cho đêm sau
  game.currentNightActions.sleepWolfLastMuted =
    updatedGame.currentNightActions.sleepWolfMuted || null;
  await game.save();

  // Thông báo kết quả trong kênh sleep wolf
  if (updatedGame.currentNightActions.sleepWolfMuted) {
    const muted = `<@${updatedGame.currentNightActions.sleepWolfMuted}>`;
    await sleepWolfChannel.send({
      embeds: [
        createInfoEmbed({
          title:
            WEREWOLF_MESSAGES.NIGHT_ACTION_HANDLERS.SLEEP_WOLF.RESULT.TITLE,
          description:
            WEREWOLF_MESSAGES.NIGHT_ACTION_HANDLERS.SLEEP_WOLF.RESULT.DESCRIPTION(
              muted
            ),
        }),
      ],
    });
  }

  await discussionChannel.send({
    embeds: [
      createInfoEmbed({
        description:
          WEREWOLF_MESSAGES.GAME_LOOP.SLEEP_WOLF_ACTION.ACTION_COMPLETE
            .DESCRIPTION,
      }),
    ],
  });
}

/**
 * Xử lý phase Đàn sói
 */
async function handleWolvesPhase(client, game, discussionChannel) {
  const wolves = game.players.filter(
    (p) =>
      [
        WEREWOLF_CONFIG.ROLES.WEREWOLF,
        WEREWOLF_CONFIG.ROLES.SLEEP_WOLF,
        WEREWOLF_CONFIG.ROLES.CURSE_WOLF,
      ].includes(p.role) && p.isAlive
  );

  if (wolves.length === 0) return;

  await discussionChannel.send({
    embeds: [
      createInfoEmbed({
        description: WEREWOLF_MESSAGES.GAME_LOOP.WOLVES_WAKE.DESCRIPTION,
      }),
    ],
  });

  const wolfDen = await client.channels.fetch(game.createdChannels.wolfDen);
  const alivePlayers = game.players.filter((p) => p.isAlive);

  const buttons = createPlayerButtons(alivePlayers, 'ww_wolves', game._id);

  const rows = createButtonRows(buttons);

  await wolfDen.send({
    content: wolves.map((w) => `<@${w.userId}>`).join(' '),
    embeds: [
      createInfoEmbed({
        title: WEREWOLF_MESSAGES.GAME_LOOP.WOLVES_ACTION.TITLE,
        description: WEREWOLF_MESSAGES.GAME_LOOP.WOLVES_ACTION.DESCRIPTION,
      }),
    ],
    components: rows,
  });

  // Đợi discussion time hoặc cho đến khi tất cả sói vote xong
  await delayWithSkip(
    game.settings.wolvesDiscussionTime *
      WEREWOLF_CONFIG.TIMING.STATUS_CHECK_INTERVAL,
    async () => {
      const g = await WerewolfGame.findById(game._id);
      // Check xem tất cả sói đã vote chưa
      const totalWolves = g.players.filter(
        (p) =>
          [
            WEREWOLF_CONFIG.ROLES.WEREWOLF,
            WEREWOLF_CONFIG.ROLES.SLEEP_WOLF,
            WEREWOLF_CONFIG.ROLES.CURSE_WOLF,
          ].includes(p.role) && p.isAlive
      ).length;
      const voteCount =
        g.currentNightActions.wolvesVotes?.size || g.wolvesVotes?.size || 0;
      return voteCount >= totalWolves;
    }
  );

  const updatedGame = await WerewolfGame.findById(game._id);
  Object.assign(game, updatedGame);

  await discussionChannel.send({
    embeds: [
      createInfoEmbed({
        description:
          WEREWOLF_MESSAGES.GAME_LOOP.WOLVES_ACTION.ACTION_COMPLETE.DESCRIPTION,
      }),
    ],
  });
}

/**
 * Xử lý phase Sói nguyền
 */
async function handleCurseWolfPhase(client, game, discussionChannel) {
  const curseWolfPlayer = game.players.find(
    (p) => p.role === WEREWOLF_CONFIG.ROLES.CURSE_WOLF && p.isAlive
  );

  // Luôn thông báo để không lộ role
  await discussionChannel.send({
    embeds: [
      createInfoEmbed({
        description: WEREWOLF_MESSAGES.GAME_LOOP.CURSE_WOLF_WAKE.DESCRIPTION,
      }),
    ],
  });

  // Nếu chết hoặc đã dùng khả năng, delay 10s để giả lập role vẫn còn sống
  if (!curseWolfPlayer || game.currentNightActions.curseWolfUsed) {
    await delay(10000);
    await discussionChannel.send({
      embeds: [
        createInfoEmbed({
          description:
            WEREWOLF_MESSAGES.GAME_LOOP.CURSE_WOLF_ACTION.ACTION_COMPLETE
              .DESCRIPTION,
        }),
      ],
    });
    return;
  }

  const curseWolfChannel = await client.channels.fetch(
    game.createdChannels.curseWolf
  );
  const target = game.currentNightActions.wolvesTarget;

  if (!target) {
    await curseWolfChannel.send({
      embeds: [
        createInfoEmbed({
          title: WEREWOLF_MESSAGES.GAME_LOOP.CURSE_WOLF_ACTION.NO_TARGET.TITLE,
          description:
            WEREWOLF_MESSAGES.GAME_LOOP.CURSE_WOLF_ACTION.NO_TARGET.DESCRIPTION,
        }),
      ],
    });
    await delay(10000);
    await discussionChannel.send({
      embeds: [
        createInfoEmbed({
          description:
            WEREWOLF_MESSAGES.GAME_LOOP.CURSE_WOLF_ACTION.ACTION_COMPLETE
              .DESCRIPTION,
        }),
      ],
    });
    return;
  }

  const targetPlayer = game.players.find((p) => p.userId === target);

  const buttons = [
    new ButtonBuilder()
      .setCustomId(`ww_cursewolf_yes_${game._id}`)
      .setLabel('Nguyền rủa')
      .setStyle(ButtonStyle.Danger),
    new ButtonBuilder()
      .setCustomId(`ww_cursewolf_no_${game._id}`)
      .setLabel('Hủy bỏ')
      .setStyle(ButtonStyle.Secondary),
  ];

  await curseWolfChannel.send({
    content: `<@${curseWolfPlayer.userId}>`,
    embeds: [
      createInfoEmbed({
        title: WEREWOLF_MESSAGES.GAME_LOOP.CURSE_WOLF_ACTION.TITLE,
        description: WEREWOLF_MESSAGES.GAME_LOOP.CURSE_WOLF_ACTION.DESCRIPTION(
          `<@${targetPlayer.userId}>`
        ),
      }),
    ],
    components: [new ActionRowBuilder().addComponents(buttons)],
  });

  // Đợi action time hoặc cho đến khi curse wolf vote xong (với countdown)
  await delayWithSkip(
    game.settings.nightActionTime *
      WEREWOLF_CONFIG.TIMING.STATUS_CHECK_INTERVAL,
    async () => {
      const g = await WerewolfGame.findById(game._id);
      return g?.currentNightActions?.curseWolfVoted || false;
    },
    curseWolfChannel
  );

  const updatedGame = await WerewolfGame.findById(game._id);
  Object.assign(game, updatedGame);

  // Thông báo kết quả trong kênh curse wolf
  if (updatedGame.currentNightActions.cursed) {
    const cursed = `<@${updatedGame.currentNightActions.cursed}>`;
    await curseWolfChannel.send({
      embeds: [
        createInfoEmbed({
          title:
            WEREWOLF_MESSAGES.NIGHT_ACTION_HANDLERS.CURSE_WOLF.RESULT.TITLE,
          description:
            WEREWOLF_MESSAGES.NIGHT_ACTION_HANDLERS.CURSE_WOLF.RESULT.DESCRIPTION(
              cursed
            ),
        }),
      ],
    });
  } else {
    await curseWolfChannel.send({
      embeds: [
        createInfoEmbed({
          description:
            WEREWOLF_MESSAGES.NIGHT_ACTION_HANDLERS.CURSE_WOLF.SKIP.DESCRIPTION,
        }),
      ],
    });
  }

  await discussionChannel.send({
    embeds: [
      createInfoEmbed({
        description:
          WEREWOLF_MESSAGES.GAME_LOOP.CURSE_WOLF_ACTION.ACTION_COMPLETE
            .DESCRIPTION,
      }),
    ],
  });
}

/**
 * Xử lý phase Phù thủy
 */
async function handleWitchPhase(client, game, discussionChannel) {
  const witchPlayer = game.players.find(
    (p) => p.role === WEREWOLF_CONFIG.ROLES.WITCH && p.isAlive
  );

  // Luôn thông báo để không lộ role
  await discussionChannel.send({
    embeds: [
      createInfoEmbed({
        description: WEREWOLF_MESSAGES.GAME_LOOP.WITCH_WAKE.DESCRIPTION,
      }),
    ],
  });

  if (!witchPlayer) {
    // Nếu chết, delay để giả lập role vẫn còn sống
    await delay(WEREWOLF_CONFIG.TIMING.DEAD_ROLE_DELAY);
    await discussionChannel.send({
      embeds: [
        createInfoEmbed({
          description:
            WEREWOLF_MESSAGES.GAME_LOOP.WITCH_ACTION_COMPLETE.DESCRIPTION,
        }),
      ],
    });
    return;
  }

  const witchChannel = await client.channels.fetch(game.createdChannels.witch);
  const target = game.currentNightActions.wolvesTarget;
  const cursedTarget = game.currentNightActions.curseWolfTarget;

  // Bình cứu (nếu chưa dùng trong cả game)
  if (!game.witchSaveUsed) {
    if (target) {
      const buttons = [
        new ButtonBuilder()
          .setCustomId(`ww_witch_save_yes_${game._id}`)
          .setLabel('Cứu')
          .setStyle(ButtonStyle.Success),
        new ButtonBuilder()
          .setCustomId(`ww_witch_save_no_${game._id}`)
          .setLabel('Không cứu')
          .setStyle(ButtonStyle.Secondary),
      ];

      // Không hiển thị người được guard bảo vệ - giữ bí mật

      // Nếu người bị cắn cũng bị nguyền, không cho cứu
      if (target === cursedTarget) {
        await witchChannel.send({
          content: `<@${witchPlayer.userId}>`,
          embeds: [
            createInfoEmbed({
              title: WEREWOLF_MESSAGES.GAME_LOOP.WITCH_SAVE_CURSED.TITLE,
              description:
                WEREWOLF_MESSAGES.GAME_LOOP.WITCH_SAVE_CURSED.DESCRIPTION(
                  `<@${target}>`
                ),
            }),
          ],
        });
        // Auto skip - không cho vote
        game.currentNightActions.witchSaveVoted = true;
        await game.save();
      } else {
        await witchChannel.send({
          content: `<@${witchPlayer.userId}>`,
          embeds: [
            createInfoEmbed({
              title: WEREWOLF_MESSAGES.GAME_LOOP.WITCH_SAVE.TITLE,
              description: WEREWOLF_MESSAGES.GAME_LOOP.WITCH_SAVE.DESCRIPTION(
                `<@${target}>`
              ),
            }),
          ],
          components: [new ActionRowBuilder().addComponents(buttons)],
        });

        // Đợi action time hoặc cho đến khi witch save vote xong (với countdown)
        await delayWithSkip(
          game.settings.nightActionTime *
            WEREWOLF_CONFIG.TIMING.STATUS_CHECK_INTERVAL,
          async () => {
            const g = await WerewolfGame.findById(game._id);
            return g?.currentNightActions?.witchSaveVoted || false;
          },
          witchChannel
        );

        // Reload game
        const updatedGame = await WerewolfGame.findById(game._id);
        Object.assign(game, updatedGame);

        // Thông báo kết quả trong kênh witch
        if (updatedGame.currentNightActions.witchSaved === true) {
          await witchChannel.send({
            embeds: [
              createSuccessEmbed({
                title:
                  WEREWOLF_MESSAGES.NIGHT_ACTION_HANDLERS.WITCH.SAVE_RESULT
                    .TITLE,
                description:
                  WEREWOLF_MESSAGES.NIGHT_ACTION_HANDLERS.WITCH.SAVE_RESULT
                    .DESCRIPTION,
              }),
            ],
          });
        } else {
          await witchChannel.send({
            embeds: [
              createInfoEmbed({
                description:
                  WEREWOLF_MESSAGES.NIGHT_ACTION_HANDLERS.WITCH.SAVE_SKIP
                    .DESCRIPTION,
              }),
            ],
          });
        }
      }
    }
  }

  // Bình độc (nếu chưa dùng trong cả game)
  if (!game.witchPoisonUsed) {
    const alivePlayers = game.players.filter(
      (p) => p.isAlive && p.userId !== witchPlayer.userId
    );
    // Trừ người được cứu (nếu có)
    const canPoison = alivePlayers.filter(
      (p) => p.userId !== game.currentNightActions.witchSaveTarget
    );

    const buttons = createPlayerButtons(canPoison, 'ww_witch_poison', game._id);
    buttons.push(
      new ButtonBuilder()
        .setCustomId(`ww_witch_poison_none_${game._id}`)
        .setLabel('Không độc ai')
        .setStyle(ButtonStyle.Secondary)
    );

    const rows = createButtonRows(buttons);

    await witchChannel.send({
      content: `<@${witchPlayer.userId}>`,
      embeds: [
        createInfoEmbed({
          title: WEREWOLF_MESSAGES.GAME_LOOP.WITCH_POISON.TITLE,
          description: WEREWOLF_MESSAGES.GAME_LOOP.WITCH_POISON.DESCRIPTION,
        }),
      ],
      components: rows,
    });

    // Đợi action time hoặc cho đến khi witch poison vote xong (với countdown)
    await delayWithSkip(
      game.settings.nightActionTime *
        WEREWOLF_CONFIG.TIMING.STATUS_CHECK_INTERVAL,
      async () => {
        const g = await WerewolfGame.findById(game._id);
        return g?.currentNightActions?.witchPoisonVoted || false;
      },
      witchChannel
    );

    const updatedGame2 = await WerewolfGame.findById(game._id);
    Object.assign(game, updatedGame2);

    // Thông báo kết quả trong kênh witch
    if (updatedGame2.currentNightActions.witchPoisoned) {
      const poisoned = `<@${updatedGame2.currentNightActions.witchPoisoned}>`;
      await witchChannel.send({
        embeds: [
          createSuccessEmbed({
            title:
              WEREWOLF_MESSAGES.NIGHT_ACTION_HANDLERS.WITCH.POISON_RESULT.TITLE,
            description:
              WEREWOLF_MESSAGES.NIGHT_ACTION_HANDLERS.WITCH.POISON_RESULT.DESCRIPTION(
                poisoned
              ),
          }),
        ],
      });
    } else {
      await witchChannel.send({
        embeds: [
          createInfoEmbed({
            description:
              WEREWOLF_MESSAGES.NIGHT_ACTION_HANDLERS.WITCH.POISON_SKIP
                .DESCRIPTION,
          }),
        ],
      });
    }
  }

  await discussionChannel.send({
    embeds: [
      createInfoEmbed({
        description:
          WEREWOLF_MESSAGES.GAME_LOOP.WITCH_ACTION_COMPLETE.DESCRIPTION,
      }),
    ],
  });
}

/**
 * Bắt đầu chu kỳ ngày
 */
export async function startDayPhase(client, game) {
  try {
    const discussionChannel = await client.channels.fetch(
      game.createdChannels.discussionText
    );
    const discussionVoice = await client.channels.fetch(
      game.createdChannels.discussionVoice
    );
    const graveyardChannel = await client.channels.fetch(
      game.createdChannels.graveyard
    );

    // Tính toán ai chết
    const deaths = calculateDeaths(game);

    // Cập nhật trạng thái người chết
    for (const userId of deaths) {
      const player = game.players.find((p) => p.userId === userId);
      if (player) {
        player.isAlive = false;

        // Cấp quyền xem nghĩa địa
        await graveyardChannel.permissionOverwrites.create(userId, {
          ViewChannel: true,
          SendMessages: true,
        });

        // Xóa quyền thảo luận
        await discussionChannel.permissionOverwrites.edit(userId, {
          SendMessages: false,
        });

        await discussionVoice.permissionOverwrites.edit(userId, {
          Speak: false,
        });

        // Nếu là sói thì mute khỏi kênh hang-sói
        if (
          [
            WEREWOLF_CONFIG.ROLES.WEREWOLF,
            WEREWOLF_CONFIG.ROLES.SLEEP_WOLF,
            WEREWOLF_CONFIG.ROLES.CURSE_WOLF,
          ].includes(player.role)
        ) {
          const wolfDen = await client.channels.fetch(
            game.createdChannels.wolfDen
          );
          await wolfDen.permissionOverwrites.edit(userId, {
            ViewChannel: true, // Vẫn thấy kênh
            SendMessages: false, // Nhưng không gửi tin nhắn được
          });
        }
      }
    }

    // Áp dụng sói gây mê
    let mutedPlayerInfo = null;
    if (game.currentNightActions.sleepWolfMuted) {
      const mutedPlayer = game.players.find(
        (p) => p.userId === game.currentNightActions.sleepWolfMuted
      );
      if (mutedPlayer && mutedPlayer.isAlive) {
        mutedPlayer.isMuted = true;
        mutedPlayerInfo = mutedPlayer;
        await discussionChannel.permissionOverwrites.edit(mutedPlayer.userId, {
          SendMessages: false,
        });
      }
    }

    game.status = 'day';
    game.phase = `day-${game.dayNumber}`;
    await game.save();

    // Unmute kênh thảo luận (người còn sống)
    const alivePlayers = game.players.filter((p) => p.isAlive && !p.isMuted);
    for (const player of alivePlayers) {
      await discussionChannel.permissionOverwrites.edit(player.userId, {
        SendMessages: true,
      });

      await discussionVoice.permissionOverwrites.edit(player.userId, {
        Speak: true,
      });
    }

    // Gửi thông báo deaths
    if (deaths.length > 0) {
      const deathList = deaths.map((id) => `<@${id}>`).join(', ');
      await discussionChannel.send({
        embeds: [
          createInfoEmbed({
            title: WEREWOLF_MESSAGES.GAME_LOOP.DAY_START_WITH_DEATHS.TITLE(
              game.dayNumber
            ),
            description:
              WEREWOLF_MESSAGES.GAME_LOOP.DAY_START_WITH_DEATHS.DESCRIPTION(
                deathList
              ),
            footer: {
              text: WEREWOLF_MESSAGES.GAME_LOOP.DAY_START_WITH_DEATHS.FOOTER,
            },
          }),
        ],
      });
    } else {
      await discussionChannel.send({
        embeds: [
          createInfoEmbed({
            title: WEREWOLF_MESSAGES.GAME_LOOP.DAY_START_NO_DEATHS.TITLE(
              game.dayNumber
            ),
            description:
              WEREWOLF_MESSAGES.GAME_LOOP.DAY_START_NO_DEATHS.DESCRIPTION,
          }),
        ],
      });
    }

    // Thông báo người bị gây mê
    if (mutedPlayerInfo) {
      await discussionChannel.send({
        embeds: [
          createInfoEmbed({
            title: WEREWOLF_MESSAGES.GAME_LOOP.MUTED_PLAYER_ANNOUNCEMENT.TITLE,
            description:
              WEREWOLF_MESSAGES.GAME_LOOP.MUTED_PLAYER_ANNOUNCEMENT.DESCRIPTION(
                `<@${mutedPlayerInfo.userId}>`
              ),
            footer: {
              text: WEREWOLF_MESSAGES.GAME_LOOP.MUTED_PLAYER_ANNOUNCEMENT
                .FOOTER,
            },
          }),
        ],
      });
    }

    // Kiểm tra thợ săn có chết không
    await handleHunterDeath(client, game, deaths);

    // Reload game sau hunter
    const updatedGame = await WerewolfGame.findById(game._id);
    Object.assign(game, updatedGame);

    // Kiểm tra win condition
    const winner = checkWinCondition(game);
    if (winner) {
      await endGame(client, game, winner);
      return;
    }

    // Bầu thị trưởng (nếu chưa có hoặc thị trưởng chết)
    const currentMayor = game.players.find((p) => p.isMayor && p.isAlive);
    if (!currentMayor) {
      await handleMayorElection(client, game);

      // Reload game
      const updatedGame2 = await WerewolfGame.findById(game._id);
      Object.assign(game, updatedGame2);
    }

    // Thảo luận
    await handleDiscussion(client, game);

    // Voting
    await handleVoting(client, game);
  } catch (error) {
    console.error('❌ Lỗi startDayPhase:', error);
  }
}

/**
 * Tính toán ai chết trong đêm
 */
function calculateDeaths(game) {
  const deaths = new Set();

  // Người bị sói cắn
  const wolvesTarget = game.currentNightActions.wolvesTarget;
  const guardProtected = game.currentNightActions.guardProtected;
  const witchSaved = game.currentNightActions.witchSaveTarget;
  const cursed = game.currentNightActions.curseWolfTarget;

  if (wolvesTarget) {
    // Nếu bị nguyền thì không chết
    if (wolvesTarget === cursed) {
      // Biến thành sói, cập nhật role
      const player = game.players.find((p) => p.userId === wolvesTarget);
      if (player) {
        player.role = WEREWOLF_CONFIG.ROLES.WEREWOLF; // Mất chức năng, thành sói thường
      }
    } else if (wolvesTarget !== guardProtected && wolvesTarget !== witchSaved) {
      deaths.add(wolvesTarget);
    }
  }

  // Người bị phù thủy độc
  const witchPoisoned = game.currentNightActions.witchPoisonTarget;
  if (witchPoisoned) {
    deaths.add(witchPoisoned);
  }

  return Array.from(deaths);
}

/**
 * Xử lý trường hợp thợ săn chết
 */
async function handleHunterDeath(client, game, deaths) {
  const hunterPlayer = game.players.find(
    (p) => p.role === WEREWOLF_CONFIG.ROLES.HUNTER && deaths.includes(p.userId)
  );

  if (!hunterPlayer) return;

  const discussionChannel = await client.channels.fetch(
    game.createdChannels.discussionText
  );
  const hunterChannel = await client.channels.fetch(
    game.createdChannels.hunter
  );

  await discussionChannel.send({
    embeds: [
      createInfoEmbed({
        title: WEREWOLF_MESSAGES.GAME_LOOP.HUNTER_ACTIVATED.TITLE,
        description: WEREWOLF_MESSAGES.GAME_LOOP.HUNTER_ACTIVATED.DESCRIPTION,
      }),
    ],
  });

  const alivePlayers = game.players.filter(
    (p) => p.isAlive && p.userId !== hunterPlayer.userId
  );
  const buttons = createPlayerButtons(alivePlayers, 'ww_hunter', game._id);
  buttons.push(
    new ButtonBuilder()
      .setCustomId(`ww_hunter_none_${game._id}`)
      .setLabel('Không bắn ai')
      .setStyle(ButtonStyle.Secondary)
  );

  const rows = createButtonRows(buttons);

  await hunterChannel.send({
    content: `<@${hunterPlayer.userId}>`,
    embeds: [
      createInfoEmbed({
        title: WEREWOLF_MESSAGES.GAME_LOOP.HUNTER_ACTION.TITLE,
        description: WEREWOLF_MESSAGES.GAME_LOOP.HUNTER_ACTION.DESCRIPTION,
      }),
    ],
    components: rows,
  });

  // Đợi action time hoặc cho đến khi hunter vote xong (với countdown)
  await delayWithSkip(
    game.settings.nightActionTime *
      WEREWOLF_CONFIG.TIMING.STATUS_CHECK_INTERVAL,
    async () => {
      const g = await WerewolfGame.findById(game._id);
      return g?.currentNightActions?.hunterVoted || false;
    },
    hunterChannel
  );

  // Reload game để lấy hunter action
  const updatedGame = await WerewolfGame.findById(game._id);
  Object.assign(game, updatedGame);

  // Thông báo kết quả trong kênh hunter
  if (updatedGame.currentNightActions.hunterShot) {
    const shot = `<@${updatedGame.currentNightActions.hunterShot}>`;
    await hunterChannel.send({
      embeds: [
        createSuccessEmbed({
          title: WEREWOLF_MESSAGES.NIGHT_ACTION_HANDLERS.HUNTER.RESULT.TITLE,
          description:
            WEREWOLF_MESSAGES.NIGHT_ACTION_HANDLERS.HUNTER.RESULT.DESCRIPTION(
              shot
            ),
        }),
      ],
    });
  } else {
    await hunterChannel.send({
      embeds: [
        createInfoEmbed({
          description:
            WEREWOLF_MESSAGES.NIGHT_ACTION_HANDLERS.HUNTER.SKIP.DESCRIPTION,
        }),
      ],
    });
  }

  if (game.currentNightActions.hunterShot) {
    const shotPlayer = game.players.find(
      (p) => p.userId === game.currentNightActions.hunterShot
    );
    if (shotPlayer) {
      shotPlayer.isAlive = false;

      // Nếu là sói thì mute khỏi kênh hang-sói
      if (
        [
          WEREWOLF_CONFIG.ROLES.WEREWOLF,
          WEREWOLF_CONFIG.ROLES.SLEEP_WOLF,
          WEREWOLF_CONFIG.ROLES.CURSE_WOLF,
        ].includes(shotPlayer.role)
      ) {
        const wolfDen = await client.channels.fetch(
          game.createdChannels.wolfDen
        );
        await wolfDen.permissionOverwrites.edit(shotPlayer.userId, {
          ViewChannel: true, // Vẫn thấy kênh
          SendMessages: false, // Nhưng không gửi tin nhắn được
        });
      }

      await discussionChannel.send({
        embeds: [
          createInfoEmbed({
            title: WEREWOLF_MESSAGES.GAME_LOOP.HUNTER_SHOT_ANNOUNCEMENT.TITLE,
            description:
              WEREWOLF_MESSAGES.GAME_LOOP.HUNTER_SHOT_ANNOUNCEMENT.DESCRIPTION(
                `<@${shotPlayer.userId}>`
              ),
          }),
        ],
      });
    }
  }

  await game.save();
}

/**
 * Bầu thị trưởng
 */
async function handleMayorElection(client, game) {
  const discussionChannel = await client.channels.fetch(
    game.createdChannels.discussionText
  );
  const alivePlayers = game.players.filter((p) => p.isAlive);

  game.mayorVotes = new Map();
  await game.save();

  const buttons = createPlayerButtons(alivePlayers, 'ww_mayorvote', game._id);
  const rows = createButtonRows(buttons);

  const mayorMessage = await discussionChannel.send({
    embeds: [
      createInfoEmbed({
        title: WEREWOLF_MESSAGES.GAME_LOOP.MAYOR_ELECTION.TITLE,
        description: WEREWOLF_MESSAGES.GAME_LOOP.MAYOR_ELECTION.DESCRIPTION,
        footer: { text: WEREWOLF_MESSAGES.GAME_LOOP.MAYOR_ELECTION.FOOTER },
      }),
    ],
    components: rows,
  });

  // Đợi action time hoặc cho đến khi tất cả đã vote mayor (với countdown)
  await delayWithSkip(
    game.settings.nightActionTime *
      WEREWOLF_CONFIG.TIMING.STATUS_CHECK_INTERVAL,
    async () => {
      const g = await WerewolfGame.findById(game._id);
      return g?.mayorAllVoted || false;
    },
    discussionChannel
  );

  // Reload game
  const updatedGame = await WerewolfGame.findById(game._id);
  Object.assign(game, updatedGame);

  // Đếm votes
  const voteCounts = {};
  for (const [, candidate] of game.mayorVotes.entries()) {
    voteCounts[candidate] = (voteCounts[candidate] || 0) + 1;
  }

  // Tìm người có nhiều vote nhất
  let maxVotes = 0;
  let mayorId = null;
  for (const [candidateId, count] of Object.entries(voteCounts)) {
    if (count > maxVotes) {
      maxVotes = count;
      mayorId = candidateId;
    }
  }

  if (mayorId) {
    const mayor = game.players.find((p) => p.userId === mayorId);
    mayor.isMayor = true;
    mayor.voteCount = 2;

    await game.save();

    await discussionChannel.send({
      embeds: [
        createInfoEmbed({
          title: WEREWOLF_MESSAGES.GAME_LOOP.MAYOR_ELECTED.TITLE,
          description: WEREWOLF_MESSAGES.GAME_LOOP.MAYOR_ELECTED.DESCRIPTION(
            `<@${mayorId}>`
          ),
        }),
      ],
    });
  }

  // Disable buttons
  await mayorMessage.edit({ components: [] });
}

/**
 * Thảo luận
 */
async function handleDiscussion(client, game) {
  const discussionChannel = await client.channels.fetch(
    game.createdChannels.discussionText
  );

  const discussionTime = game.settings.discussionTime;

  await discussionChannel.send({
    embeds: [
      createInfoEmbed({
        title: WEREWOLF_MESSAGES.GAME_LOOP.DISCUSSION_START.TITLE,
        description:
          WEREWOLF_MESSAGES.GAME_LOOP.DISCUSSION_START.DESCRIPTION(
            discussionTime
          ),
        footer: { text: WEREWOLF_MESSAGES.GAME_LOOP.DISCUSSION_START.FOOTER },
      }),
    ],
  });

  // Countdown
  await delay(
    (discussionTime - WEREWOLF_CONFIG.TIMING.DISCUSSION_WARNING_30S) *
      WEREWOLF_CONFIG.TIMING.STATUS_CHECK_INTERVAL
  );
  await discussionChannel.send({
    embeds: [
      createWarningEmbed({
        description:
          WEREWOLF_MESSAGES.GAME_LOOP.DISCUSSION_WARNING_30S.DESCRIPTION,
      }),
    ],
  });

  await delay(20 * WEREWOLF_CONFIG.TIMING.STATUS_CHECK_INTERVAL);
  await discussionChannel.send({
    embeds: [
      createWarningEmbed({
        description:
          WEREWOLF_MESSAGES.GAME_LOOP.DISCUSSION_WARNING_10S.DESCRIPTION,
      }),
    ],
  });

  await delay(
    WEREWOLF_CONFIG.TIMING.DISCUSSION_WARNING_10S *
      WEREWOLF_CONFIG.TIMING.STATUS_CHECK_INTERVAL
  );
  await discussionChannel.send({
    embeds: [
      createInfoEmbed({
        description: WEREWOLF_MESSAGES.GAME_LOOP.DISCUSSION_END.DESCRIPTION,
      }),
    ],
  });

  // Mute lại kênh
  const alivePlayers = game.players.filter((p) => p.isAlive);
  for (const player of alivePlayers) {
    await discussionChannel.permissionOverwrites.edit(player.userId, {
      SendMessages: false,
    });
  }
}

/**
 * Voting treo cổ
 */
async function handleVoting(client, game) {
  const discussionChannel = await client.channels.fetch(
    game.createdChannels.discussionText
  );
  const alivePlayers = game.players.filter((p) => p.isAlive);

  game.currentDayVotes = new Map();
  await game.save();

  const buttons = createPlayerButtons(alivePlayers, 'ww_dayvote', game._id);
  buttons.push(
    new ButtonBuilder()
      .setCustomId(`ww_dayvote_skip_${game._id}`)
      .setLabel('Bỏ phiếu trắng')
      .setStyle(ButtonStyle.Secondary)
  );

  const rows = createButtonRows(buttons);

  const voteMessage = await discussionChannel.send({
    embeds: [
      createWarningEmbed({
        title: WEREWOLF_MESSAGES.GAME_LOOP.VOTING_START.TITLE,
        description: WEREWOLF_MESSAGES.GAME_LOOP.VOTING_START.DESCRIPTION(
          game.settings.votingTime
        ),
        footer: { text: WEREWOLF_MESSAGES.GAME_LOOP.VOTING_START.FOOTER },
      }),
    ],
    components: rows,
  });

  // Đợi voting time hoặc cho đến khi tất cả đã vote (với countdown)
  await delayWithSkip(
    game.settings.votingTime * WEREWOLF_CONFIG.TIMING.STATUS_CHECK_INTERVAL,
    async () => {
      const g = await WerewolfGame.findById(game._id);
      return g?.dayAllVoted || false;
    },
    discussionChannel
  );

  // Reload game
  const updatedGame = await WerewolfGame.findById(game._id);
  Object.assign(game, updatedGame);

  // Đếm votes (tính vote count của từng người)
  const voteCounts = {};
  for (const [voter, candidate] of game.currentDayVotes.entries()) {
    if (candidate === 'skip') continue;

    const voterPlayer = game.players.find((p) => p.userId === voter);
    const voteWeight = voterPlayer?.voteCount || 1;

    voteCounts[candidate] = (voteCounts[candidate] || 0) + voteWeight;
  }

  // Tìm người bị vote nhiều nhất
  let maxVotes = 0;
  const candidates = [];

  for (const [candidateId, count] of Object.entries(voteCounts)) {
    if (count > maxVotes) {
      maxVotes = count;
      candidates.length = 0;
      candidates.push(candidateId);
    } else if (count === maxVotes && count > 0) {
      candidates.push(candidateId);
    }
  }

  // Disable buttons
  await voteMessage.edit({ components: [] });

  // Xử lý kết quả vote
  if (candidates.length === 0) {
    await discussionChannel.send({
      embeds: [
        createInfoEmbed({
          title: WEREWOLF_MESSAGES.GAME_LOOP.VOTING_NO_RESULT.TITLE,
          description: WEREWOLF_MESSAGES.GAME_LOOP.VOTING_NO_RESULT.DESCRIPTION,
        }),
      ],
    });

    // Chuyển sang đêm tiếp theo
    game.dayNumber++;
    game.status = 'night';
    await game.save();

    setTimeout(() => {
      startNightPhase(client, game);
    }, 3000);
  } else if (candidates.length === 1) {
    // 1 người bị treo cổ
    await executeHanging(client, game, candidates[0]);
  } else {
    // Hòa phiếu - thị trưởng quyết định
    await handleTieVote(client, game, candidates);
  }
}

/**
 * Xử lý hòa phiếu
 */
async function handleTieVote(client, game, candidates) {
  const discussionChannel = await client.channels.fetch(
    game.createdChannels.discussionText
  );
  const mayor = game.players.find((p) => p.isMayor && p.isAlive);

  if (!mayor) {
    // Không có thị trưởng, không treo ai
    await discussionChannel.send({
      embeds: [
        createInfoEmbed({
          title: WEREWOLF_MESSAGES.GAME_LOOP.TIE_VOTE_NO_MAYOR.TITLE,
          description:
            WEREWOLF_MESSAGES.GAME_LOOP.TIE_VOTE_NO_MAYOR.DESCRIPTION(
              candidates.length
            ),
        }),
      ],
    });

    game.dayNumber++;
    game.status = 'night';
    await game.save();

    setTimeout(() => {
      startNightPhase(client, game);
    }, 3000);
    return;
  }

  const candidateList = candidates.map((id) => `<@${id}>`).join(', ');
  await discussionChannel.send({
    embeds: [
      createWarningEmbed({
        title: WEREWOLF_MESSAGES.GAME_LOOP.TIE_VOTE_MAYOR_DECIDE.TITLE,
        description:
          WEREWOLF_MESSAGES.GAME_LOOP.TIE_VOTE_MAYOR_DECIDE.DESCRIPTION(
            candidates.length,
            candidateList,
            `<@${mayor.userId}>`
          ),
        footer: {
          text: WEREWOLF_MESSAGES.GAME_LOOP.TIE_VOTE_MAYOR_DECIDE.FOOTER,
        },
      }),
    ],
  });

  const buttons = candidates.map((userId) => {
    const player = game.players.find((p) => p.userId === userId);
    return new ButtonBuilder()
      .setCustomId(`ww_mayordecide_${userId}_${game._id}`)
      .setLabel(player.displayName || player.username) // Dùng displayName, fallback về username
      .setStyle(ButtonStyle.Danger);
  });

  buttons.push(
    new ButtonBuilder()
      .setCustomId(`ww_mayordecide_skip_${game._id}`)
      .setLabel('Tha')
      .setStyle(ButtonStyle.Secondary)
  );

  const rows = createButtonRows(buttons);

  const decisionMessage = await discussionChannel.send({
    content: `<@${mayor.userId}>`,
    components: rows,
  });

  // Đợi action time hoặc cho đến khi mayor đã quyết định (với countdown)
  await delayWithSkip(
    game.settings.nightActionTime *
      WEREWOLF_CONFIG.TIMING.STATUS_CHECK_INTERVAL,
    async () => {
      const g = await WerewolfGame.findById(game._id);
      return g?.mayorDecisionMade || false;
    },
    discussionChannel
  );

  // Reload game
  const updatedGame = await WerewolfGame.findById(game._id);
  Object.assign(game, updatedGame);

  // Disable buttons
  await decisionMessage.edit({ components: [] });

  // Nếu không có quyết định, không treo ai
  game.dayNumber++;
  game.status = 'night';
  await game.save();

  setTimeout(() => {
    startNightPhase(client, game);
  }, WEREWOLF_CONFIG.TIMING.PHASE_TRANSITION_DELAY);
}

/**
 * Thực hiện treo cổ
 */
async function executeHanging(client, game, userId) {
  const discussionChannel = await client.channels.fetch(
    game.createdChannels.discussionText
  );
  const player = game.players.find((p) => p.userId === userId);

  if (!player) return;

  player.isAlive = false;

  await discussionChannel.send({
    embeds: [
      createInfoEmbed({
        title: WEREWOLF_MESSAGES.GAME_LOOP.HANGING_EXECUTED.TITLE,
        description: WEREWOLF_MESSAGES.GAME_LOOP.HANGING_EXECUTED.DESCRIPTION(
          `<@${userId}>`
        ),
        footer: { text: WEREWOLF_MESSAGES.GAME_LOOP.HANGING_EXECUTED.FOOTER },
      }),
    ],
  });

  // Nếu là sói thì mute khỏi kênh hang-sói
  if (
    [
      WEREWOLF_CONFIG.ROLES.WEREWOLF,
      WEREWOLF_CONFIG.ROLES.SLEEP_WOLF,
      WEREWOLF_CONFIG.ROLES.CURSE_WOLF,
    ].includes(player.role)
  ) {
    const wolfDen = await client.channels.fetch(game.createdChannels.wolfDen);
    await wolfDen.permissionOverwrites.edit(userId, {
      ViewChannel: true, // Vẫn thấy kênh
      SendMessages: false, // Nhưng không gửi tin nhắn được
    });
  }

  // Cấp quyền nghĩa địa
  const graveyardChannel = await client.channels.fetch(
    game.createdChannels.graveyard
  );
  await graveyardChannel.permissionOverwrites.create(userId, {
    ViewChannel: true,
    SendMessages: true,
  });

  await game.save();

  // Nếu là thợ săn
  if (player.role === WEREWOLF_CONFIG.ROLES.HUNTER) {
    await handleHunterDeath(client, game, [userId]);

    const updatedGame = await WerewolfGame.findById(game._id);
    Object.assign(game, updatedGame);
  }

  // Kiểm tra win condition
  const winner = checkWinCondition(game);
  if (winner) {
    await endGame(client, game, winner);
    return;
  }

  // Chuyển sang đêm tiếp theo
  game.dayNumber++;
  game.status = 'night';
  await game.save();

  setTimeout(() => {
    startNightPhase(client, game);
  }, WEREWOLF_CONFIG.TIMING.PHASE_TRANSITION_DELAY);
}

/**
 * Kết thúc game
 */
async function endGame(client, game, winner) {
  const discussionChannel = await client.channels.fetch(
    game.createdChannels.discussionText
  );

  game.status = 'ended';
  game.winner = winner;
  game.endedAt = new Date();
  await game.save();

  const winnerTeam =
    winner === WEREWOLF_CONFIG.WIN_CONDITIONS.VILLAGERS ? 'Dân Làng' : 'Sói';

  // Tạo buttons cho game kết thúc
  const endGameButtons = new ActionRowBuilder().addComponents(
    new ButtonBuilder()
      .setCustomId(`ww_restart_${game._id}`)
      .setLabel('Bắt đầu lại')
      .setStyle(ButtonStyle.Success),
    new ButtonBuilder()
      .setCustomId(`ww_cleanup_${game._id}`)
      .setLabel('Hủy')
      .setStyle(ButtonStyle.Danger)
  );

  const isVillagersWin = winner === WEREWOLF_CONFIG.WIN_CONDITIONS.VILLAGERS;
  await discussionChannel.send({
    embeds: [
      createInfoEmbed({
        title: WEREWOLF_MESSAGES.GAME_LOOP.END_GAME.TITLE(winnerTeam),
        description:
          WEREWOLF_MESSAGES.GAME_LOOP.END_GAME.DESCRIPTION(isVillagersWin),
        fields: [
          {
            name: WEREWOLF_MESSAGES.GAME_LOOP.END_GAME.MODE_FIELD.NAME,
            value: WEREWOLF_MESSAGES.GAME_LOOP.END_GAME.MODE_FIELD.VALUE,
            inline: false,
          },
        ],
        footer: { text: WEREWOLF_MESSAGES.GAME_LOOP.END_GAME.FOOTER },
      }),
    ],
    components: [endGameButtons],
  });
}

// ============================================
// HELPER FUNCTIONS
// ============================================

/**
 * Delay helper
 */
function delay(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * Delay với khả năng skip khi đã vote xong
 * @param {Number} ms - Thời gian tối đa (milliseconds)
 * @param {Function} checkFunction - Function trả về true nếu đã vote xong
 * @param {Channel} channel - Channel để gửi countdown (optional)
 * @returns {Promise}
 */
async function delayWithSkip(ms, checkFunction, channel = null) {
  const checkInterval = 1000; // Check mỗi 1 giây
  const maxIterations = Math.ceil(ms / checkInterval);
  const totalSeconds = Math.floor(ms / 1000);

  for (let i = 0; i < maxIterations; i++) {
    // Check xem đã vote xong chưa
    const isDone = await checkFunction();
    if (isDone) {
      return true; // Skip ngay lập tức - đã vote xong
    }

    const remainingSeconds = totalSeconds - i;

    // Thông báo countdown tại 10s và 5s
    if (channel && (remainingSeconds === 10 || remainingSeconds === 5)) {
      await channel
        .send({
          embeds: [
            createWarningEmbed({
              description: `⏱️ **Còn ${remainingSeconds} giây!**`,
            }),
          ],
        })
        .catch(() => {});
    }

    // Delay 1 giây (hoặc thời gian còn lại nếu < 1s)
    const remainingTime = ms - i * checkInterval;
    await delay(Math.min(checkInterval, remainingTime));
  }

  // Hết giờ - thông báo nếu có channel
  if (channel) {
    await channel
      .send({
        embeds: [
          createInfoEmbed({
            description: '⏰ **Hết giờ bỏ phiếu!**',
          }),
        ],
      })
      .catch(() => {});
  }

  return false; // Timeout - hết giờ
}

/**
 * Kiểm tra xem game có role này không
 */
function hasRole(game, roleId) {
  return game.players.some((p) => p.role === roleId && p.isAlive);
}

/**
 * Tạo player buttons
 */
function createPlayerButtons(players, prefix, gameId) {
  return players.map((p) =>
    new ButtonBuilder()
      .setCustomId(`${prefix}_${p.userId}_${gameId}`)
      .setLabel(p.displayName || p.username) // Dùng displayName, fallback về username
      .setStyle(ButtonStyle.Primary)
  );
}

/**
 * Tạo button rows (max 5 buttons per row)
 */
function createButtonRows(buttons) {
  const rows = [];
  for (let i = 0; i < buttons.length; i += 5) {
    rows.push(new ActionRowBuilder().addComponents(buttons.slice(i, i + 5)));
  }
  return rows;
}
