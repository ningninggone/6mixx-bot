import {
  EmbedBuilder,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
} from 'discord.js';
import { WerewolfGame } from '../../../database/models/WerewolfGame.js';
import { checkWinCondition } from './winConditionChecker.js';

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
        new EmbedBuilder()
          .setColor('#000033')
          .setTitle(`🌙 Đêm thứ ${game.dayNumber}`)
          .setDescription(
            'Đêm buông xuống, cả ngôi làng chìm vào giấc ngủ. Mọi người cùng nhắm mắt lại…'
          ),
      ],
    });

    // Reset night actions
    game.currentNightActions = {
      guardProtected: null,
      seerChecked: null,
      sleepWolfMuted: null,
      wolvesTarget: null,
      curseWolfTarget: null,
      witchSaveTarget: null,
      witchPoisonTarget: null,
      hunterShot: null,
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

  // Action 1: Bảo vệ (30s)
  if (hasRole(game, 'guard')) {
    await handleGuardPhase(client, game, discussionChannel);
    await delay(1000);
  }

  // Action 2: Tiên tri (30s)
  if (hasRole(game, 'seer')) {
    await handleSeerPhase(client, game, discussionChannel);
    await delay(1000);
  }

  // Action 3: Sói gây mê (30s)
  if (hasRole(game, 'sleep_wolf')) {
    await handleSleepWolfPhase(client, game, discussionChannel);
    await delay(1000);
  }

  // Action 4: Đàn sói (60s)
  await handleWolvesPhase(client, game, discussionChannel);
  await delay(1000);

  // Action 5: Sói nguyền (30s)
  if (hasRole(game, 'curse_wolf')) {
    await handleCurseWolfPhase(client, game, discussionChannel);
    await delay(1000);
  }

  // Action 6: Phù thủy (30s)
  if (hasRole(game, 'witch')) {
    await handleWitchPhase(client, game, discussionChannel);
    await delay(1000);
  }

  // Kết thúc đêm, chuyển sang ngày
  await startDayPhase(client, game);
}

/**
 * Xử lý phase Bảo vệ
 */
async function handleGuardPhase(client, game, discussionChannel) {
  const guardPlayer = game.players.find((p) => p.role === 'guard' && p.isAlive);
  if (!guardPlayer) return;

  await discussionChannel.send('🛡️ Bảo vệ ơi, hãy tỉnh dậy…');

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
      new EmbedBuilder()
        .setColor('#3498DB')
        .setDescription(
          'Đêm nay bạn muốn bảo vệ ai? Bạn có thể bảo vệ chính mình, nhưng không được bảo vệ cùng một người hai đêm liên tiếp.'
        ),
    ],
    components: rows,
  });

  // Đợi 30s
  await delay(30000);

  // Reload game
  const updatedGame = await WerewolfGame.findById(game._id);
  Object.assign(game, updatedGame);

  await discussionChannel.send('🛡️ Bảo vệ đã chọn xong, mời đi ngủ.');
}

/**
 * Xử lý phase Tiên tri
 */
async function handleSeerPhase(client, game, discussionChannel) {
  const seerPlayer = game.players.find((p) => p.role === 'seer' && p.isAlive);
  if (!seerPlayer) {
    await delay(10000);
    await discussionChannel.send('🔮 Tiên tri đã đi ngủ sâu…');
    return;
  }

  await discussionChannel.send('🔮 Tiên tri ơi, hãy tỉnh dậy…');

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
      new EmbedBuilder()
        .setColor('#9B59B6')
        .setDescription(
          'Đêm nay, bạn muốn soi ai để biết người đó có phải là Sói hay không?'
        ),
    ],
    components: rows,
  });

  await delay(30000);

  const updatedGame = await WerewolfGame.findById(game._id);
  Object.assign(game, updatedGame);

  await discussionChannel.send('🔮 Tiên tri đã chọn xong, mời đi ngủ.');
}

/**
 * Xử lý phase Sói gây mê
 */
async function handleSleepWolfPhase(client, game, discussionChannel) {
  const sleepWolfPlayer = game.players.find(
    (p) => p.role === 'sleep_wolf' && p.isAlive
  );
  if (!sleepWolfPlayer) {
    await delay(10000);
    await discussionChannel.send('😴 Sói gây mê đang ngủ say…');
    return;
  }

  await discussionChannel.send('😴 Sói Gây Mê ơi, hãy tỉnh dậy…');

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
      new EmbedBuilder()
        .setColor('#4B0082')
        .setDescription(
          'Đêm nay bạn muốn gây mê ai? Người đó sẽ không thể nói vào buổi sáng.'
        ),
    ],
    components: rows,
  });

  await delay(30000);

  const updatedGame = await WerewolfGame.findById(game._id);
  Object.assign(game, updatedGame);

  await discussionChannel.send('😴 Sói gây mê đã chọn xong, mời đi ngủ.');
}

/**
 * Xử lý phase Đàn sói
 */
async function handleWolvesPhase(client, game, discussionChannel) {
  const wolves = game.players.filter(
    (p) =>
      ['werewolf', 'sleep_wolf', 'curse_wolf'].includes(p.role) && p.isAlive
  );

  if (wolves.length === 0) return;

  await discussionChannel.send('🐺 Đàn sói ơi, hãy tỉnh dậy…');

  const wolfDen = await client.channels.fetch(game.createdChannels.wolfDen);
  const alivePlayers = game.players.filter((p) => p.isAlive);

  const buttons = createPlayerButtons(alivePlayers, 'ww_wolves', game._id);

  const rows = createButtonRows(buttons);

  await wolfDen.send({
    content: wolves.map((w) => `<@${w.userId}>`).join(' '),
    embeds: [
      new EmbedBuilder()
        .setColor('#8B0000')
        .setDescription(
          'Đêm nay, các Sói muốn chọn ai để giết?\n\nMỗi sói vote 1 người, người có nhiều vote nhất sẽ bị chọn.'
        ),
    ],
    components: rows,
  });

  await delay(60000);

  const updatedGame = await WerewolfGame.findById(game._id);
  Object.assign(game, updatedGame);

  await discussionChannel.send('🐺 Đàn sói đã chọn xong con mồi, mời đi ngủ.');
}

/**
 * Xử lý phase Sói nguyền
 */
async function handleCurseWolfPhase(client, game, discussionChannel) {
  const curseWolfPlayer = game.players.find(
    (p) => p.role === 'curse_wolf' && p.isAlive
  );
  if (!curseWolfPlayer || game.currentNightActions.curseWolfUsed) {
    await delay(10000);
    await discussionChannel.send('🌙 Sói nguyền đang yên nghỉ…');
    return;
  }

  await discussionChannel.send('🌙 Sói Nguyền ơi, hãy tỉnh dậy…');

  const curseWolfChannel = await client.channels.fetch(
    game.createdChannels.curseWolf
  );
  const target = game.currentNightActions.wolvesTarget;

  if (!target) {
    await curseWolfChannel.send({
      embeds: [
        new EmbedBuilder()
          .setColor('#1C1C1C')
          .setDescription('Không có người bị cắn đêm nay.'),
      ],
    });
    await delay(10000);
    await discussionChannel.send('🌙 Sói nguyền đã chọn xong, mời đi ngủ.');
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
      new EmbedBuilder()
        .setColor('#1C1C1C')
        .setDescription(
          `Bạn có muốn nguyền <@${targetPlayer.userId}> để biến họ thành Sói hay không?\n\n⚠️ **Lưu ý:** Bạn chỉ có 1 lần nguyền duy nhất!`
        ),
    ],
    components: [new ActionRowBuilder().addComponents(buttons)],
  });

  await delay(30000);

  const updatedGame = await WerewolfGame.findById(game._id);
  Object.assign(game, updatedGame);

  await discussionChannel.send('🌙 Sói nguyền đã chọn xong, mời đi ngủ.');
}

/**
 * Xử lý phase Phù thủy
 */
async function handleWitchPhase(client, game, discussionChannel) {
  const witchPlayer = game.players.find((p) => p.role === 'witch' && p.isAlive);
  if (!witchPlayer) {
    await delay(10000);
    await discussionChannel.send('🧙 Phù thủy đang mơ màng…');
    return;
  }

  await discussionChannel.send('🧙 Phù thủy ơi, hãy tỉnh dậy…');

  const witchChannel = await client.channels.fetch(game.createdChannels.witch);
  const target = game.currentNightActions.wolvesTarget;
  const cursedTarget = game.currentNightActions.curseWolfTarget;

  // Bình cứu (nếu chưa dùng)
  if (!game.currentNightActions.witchSaveUsed) {
    if (target && target !== cursedTarget) {
      const targetPlayer = game.players.find((p) => p.userId === target);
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

      await witchChannel.send({
        content: `<@${witchPlayer.userId}>`,
        embeds: [
          new EmbedBuilder()
            .setColor('#E91E63')
            .setDescription(
              `Đêm nay, người bị Sói tấn công là <@${targetPlayer.userId}>. Bạn có muốn cứu người này không?`
            ),
        ],
        components: [new ActionRowBuilder().addComponents(buttons)],
      });

      await delay(15000);

      // Reload game
      const updatedGame = await WerewolfGame.findById(game._id);
      Object.assign(game, updatedGame);
    }
  }

  // Bình độc (nếu chưa dùng)
  if (!game.currentNightActions.witchPoisonUsed) {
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
        new EmbedBuilder()
          .setColor('#E91E63')
          .setDescription(
            'Bạn có muốn dùng bình độc để giết một người khác không?'
          ),
      ],
      components: rows,
    });

    await delay(15000);

    const updatedGame2 = await WerewolfGame.findById(game._id);
    Object.assign(game, updatedGame2);
  }

  await discussionChannel.send('🧙 Phù thủy đã chọn xong, mời đi ngủ.');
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
      }
    }

    // Áp dụng sói gây mê
    if (game.currentNightActions.sleepWolfMuted) {
      const mutedPlayer = game.players.find(
        (p) => p.userId === game.currentNightActions.sleepWolfMuted
      );
      if (mutedPlayer && mutedPlayer.isAlive) {
        mutedPlayer.isMuted = true;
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
          new EmbedBuilder()
            .setColor('#FF0000')
            .setTitle('☀️ Bình minh đến...')
            .setDescription(
              `Đêm qua đã có những người này chết:\n${deathList}`
            ),
        ],
      });
    } else {
      await discussionChannel.send({
        embeds: [
          new EmbedBuilder()
            .setColor('#00FF00')
            .setTitle('☀️ Bình minh đến...')
            .setDescription('Đêm qua không ai chết!'),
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
        player.role = 'werewolf'; // Mất chức năng, thành sói thường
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
    (p) => p.role === 'hunter' && deaths.includes(p.userId)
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
      new EmbedBuilder()
        .setColor('#8B4513')
        .setDescription(
          '🏹 Thợ Săn đã bị chết! Hãy kéo theo một người đi xuống địa ngục cùng bạn.'
        ),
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
      new EmbedBuilder()
        .setColor('#8B4513')
        .setDescription(
          'Thợ Săn ơi, bạn có 20 giây để bắn một người trước khi ra đi.'
        ),
    ],
    components: rows,
  });

  await delay(20000);

  // Reload game để lấy hunter action
  const updatedGame = await WerewolfGame.findById(game._id);
  Object.assign(game, updatedGame);

  if (game.currentNightActions.hunterShot) {
    const shotPlayer = game.players.find(
      (p) => p.userId === game.currentNightActions.hunterShot
    );
    if (shotPlayer) {
      shotPlayer.isAlive = false;
      await discussionChannel.send({
        embeds: [
          new EmbedBuilder()
            .setColor('#FF0000')
            .setDescription(`<@${shotPlayer.userId}> đã bị bắn bởi Thợ Săn!`),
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
      new EmbedBuilder()
        .setColor('#FFD700')
        .setTitle('👑 Bầu Thị Trưởng')
        .setDescription(
          'Sáng nay, dân làng sẽ bầu ra Thị Trưởng – người có 2 phiếu biểu quyết.\n\nMọi người có 30 giây để bỏ phiếu.'
        ),
    ],
    components: rows,
  });

  await delay(30000);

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
        new EmbedBuilder()
          .setColor('#FFD700')
          .setDescription(`👑 <@${mayorId}> đã trở thành Thị Trưởng!`),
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
      new EmbedBuilder()
        .setColor('#00BFFF')
        .setTitle('💬 Thời gian thảo luận')
        .setDescription(
          `Mọi người có **${discussionTime} giây** để thảo luận.`
        ),
    ],
  });

  // Countdown
  await delay((discussionTime - 30) * 1000);
  await discussionChannel.send('⏱️ Còn 30 giây!');

  await delay(20000);
  await discussionChannel.send('⏱️ Còn 10 giây!');

  await delay(10000);
  await discussionChannel.send('⏱️ Hết thời gian thảo luận!');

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
      new EmbedBuilder()
        .setColor('#FFA500')
        .setTitle('🗳️ Bỏ phiếu treo cổ')
        .setDescription(
          `Mọi người muốn treo cổ ai? Bạn có **${game.settings.votingTime} giây** để quyết định.`
        ),
    ],
    components: rows,
  });

  await delay(game.settings.votingTime * 1000);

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
        new EmbedBuilder()
          .setColor('#808080')
          .setDescription('Không ai bị treo cổ ngày hôm nay.'),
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
        new EmbedBuilder()
          .setColor('#808080')
          .setDescription(
            'Hòa phiếu và không có Thị Trưởng để quyết định. Không ai bị treo cổ.'
          ),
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
      new EmbedBuilder()
        .setColor('#FFA500')
        .setDescription(
          `Có ${candidates.length} người bị lên thớt vì có cùng số lượng phiếu:\n${candidateList}\n\n` +
            `Thị trưởng <@${mayor.userId}> có 30 giây để chọn ai sẽ bị treo cổ hoặc tha.`
        ),
    ],
  });

  const buttons = candidates.map((userId) => {
    const player = game.players.find((p) => p.userId === userId);
    return new ButtonBuilder()
      .setCustomId(`ww_mayordecide_${userId}_${game._id}`)
      .setLabel(player.username)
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

  await delay(30000);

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
  }, 3000);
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
      new EmbedBuilder()
        .setColor('#FF0000')
        .setDescription(`<@${userId}> đã bị treo cổ!`),
    ],
  });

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
  if (player.role === 'hunter') {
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
  }, 3000);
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

  const winnerTeam = winner === 'villagers' ? 'Dân Làng' : 'Sói';
  const color = winner === 'villagers' ? '#00FF00' : '#8B0000';

  // Tạo buttons cho game kết thúc
  const endGameButtons = new ActionRowBuilder().addComponents(
    new ButtonBuilder()
      .setCustomId(`ww_restart_${game._id}`)
      .setLabel('Bắt đầu lại')
      .setStyle(ButtonStyle.Success)
      .setEmoji('🔄'),
    new ButtonBuilder()
      .setCustomId(`ww_cleanup_${game._id}`)
      .setLabel('Hủy')
      .setStyle(ButtonStyle.Danger)
      .setEmoji('🗑️')
  );

  await discussionChannel.send({
    embeds: [
      new EmbedBuilder()
        .setColor(color)
        .setTitle('🎉 Game kết thúc!')
        .setDescription(
          `**${winnerTeam}** đã chiến thắng!\n\n` +
            `🔄 **Bắt đầu lại:** Xóa channels và tạo game mới\n` +
            `🗑️ **Hủy:** Xóa tất cả channels`
        ),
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
      .setLabel(p.username)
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
