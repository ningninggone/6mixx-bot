import {
  EmbedBuilder,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
} from 'discord.js';
import { WerewolfGame } from '../../../database/models/WerewolfGame.js';
import { checkWinCondition } from './winConditionChecker.js';
import { WEREWOLF_CONFIG } from '../config.js';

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
          .setColor(WEREWOLF_CONFIG.COLORS.DARK)
          .setTitle(`ĐÊM THỨ ${game.dayNumber}`)
          .setDescription(
            `_"Đêm đã buông xuống làng mạc yên bình..._\n\n` +
              `Những ánh đèn dần tắt lị. Tiếng gió rít qua kẽ cửa.\n` +
              `Dân làng đang chìm vào giấc ngủ, không hay biết rằng...\n\n` +
              `**Bóng tối đang cất giấu những bí mật đen tối.**\n\n` +
              `👁️ _Các vai trò đặc biệt, hãy tỉnh dậy và làm nhiệm vụ của mình..._"`
          )
          .setFooter({ text: 'Hãy kiểm tra kênh riêng của bạn' }),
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
      new EmbedBuilder()
        .setColor(WEREWOLF_CONFIG.COLORS.GUARD)
        .setDescription('_Bảo vệ ơi, hãy tỉnh dậy..._'),
    ],
  });

  if (!guardPlayer) {
    // Nếu chết, delay để giả lập role vẫn còn sống
    await delay(WEREWOLF_CONFIG.TIMING.DEAD_ROLE_DELAY);
    await discussionChannel.send({
      embeds: [
        new EmbedBuilder()
          .setColor(WEREWOLF_CONFIG.COLORS.GUARD)
          .setDescription('_Bảo vệ đã hoàn thành nhiệm vụ, mời đi ngủ..._'),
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
      new EmbedBuilder()
        .setColor(WEREWOLF_CONFIG.COLORS.GUARD)
        .setTitle('Bảo Vệ Hành Động')
        .setDescription(
          '_Bóng tối vây quanh, nguy hiểm rình rập..._\n\n' +
            'Đêm nay bạn muốn dùng lá chắn của mình để **bảo vệ ai**?\n\n'
        ),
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
    await guardChannel.send({
      embeds: [
        new EmbedBuilder()
          .setColor(WEREWOLF_CONFIG.COLORS.GUARD)
          .setTitle('Kết Quả Bảo Vệ')
          .setDescription(
            `**Đã bảo vệ:** <@${updatedGame.currentNightActions.guardProtected}>\n\n` +
              `_Người này sẽ an toàn khỏi nanh vuốt sói đêm nay..._`
          ),
      ],
    });
  } else {
    await guardChannel.send({
      embeds: [
        new EmbedBuilder()
          .setColor(WEREWOLF_CONFIG.COLORS.NEUTRAL)
          .setDescription('**Không bảo vệ ai đêm nay**'),
      ],
    });
  }

  await discussionChannel.send({
    embeds: [
      new EmbedBuilder()
        .setColor(WEREWOLF_CONFIG.COLORS.GUARD)
        .setDescription('_Bảo vệ đã hoàn thành nhiệm vụ, mời đi ngủ..._'),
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
      new EmbedBuilder()
        .setColor(WEREWOLF_CONFIG.COLORS.SEER)
        .setDescription('_Tiên tri ơi, hãy tỉnh dậy..._'),
    ],
  });

  if (!seerPlayer) {
    // Nếu chết, delay để giả lập role vẫn còn sống
    await delay(WEREWOLF_CONFIG.TIMING.DEAD_ROLE_DELAY);
    await discussionChannel.send({
      embeds: [
        new EmbedBuilder()
          .setColor(WEREWOLF_CONFIG.COLORS.SEER)
          .setDescription('_Tiên tri đã nhìn thấu sự thật, mời đi ngủ..._'),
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
      new EmbedBuilder()
        .setColor(WEREWOLF_CONFIG.COLORS.SEER)
        .setTitle('Tiên Tri Hành Động')
        .setDescription(
          '_Ánh trăng sáng rọi, mắt thần hiển linh..._\n\n' +
            'Đêm nay, bạn muốn **soi vào tâm hồn** của ai?\n' +
            'Năng lực của bạn sẽ tiết lộ **chân tướng** của họ.\n\n' +
            '🔍 **Bạn sẽ biết họ có phải Sói hay không?**'
        ),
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
    await seerChannel.send({
      embeds: [
        new EmbedBuilder()
          .setColor(
            isWolf
              ? WEREWOLF_CONFIG.COLORS.ERROR
              : WEREWOLF_CONFIG.COLORS.SUCCESS
          )
          .setTitle('Kết Quả Soi')
          .setDescription(
            `**Đã soi:** <@${updatedGame.currentNightActions.seerChecked}>\n\n` +
              `**Kết quả:** ${isWolf ? 'LÀ SÓI!' : 'KHÔNG PHẢI SÓI'}`
          ),
      ],
    });
  } else {
    await seerChannel.send({
      embeds: [
        new EmbedBuilder()
          .setColor(WEREWOLF_CONFIG.COLORS.NEUTRAL)
          .setDescription('**Không soi ai đêm nay**'),
      ],
    });
  }

  await discussionChannel.send({
    embeds: [
      new EmbedBuilder()
        .setColor(WEREWOLF_CONFIG.COLORS.SEER)
        .setDescription('_Tiên tri đã nhìn thấu sự thật, mời đi ngủ..._'),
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
      new EmbedBuilder()
        .setColor(WEREWOLF_CONFIG.COLORS.SLEEP_WOLF)
        .setDescription('_Sói Gây Mê ơi, hãy tỉnh dậy..._'),
    ],
  });

  if (!sleepWolfPlayer) {
    // Nếu chết, delay để giả lập role vẫn còn sống
    await delay(WEREWOLF_CONFIG.TIMING.DEAD_ROLE_DELAY);
    await discussionChannel.send({
      embeds: [
        new EmbedBuilder()
          .setColor(WEREWOLF_CONFIG.COLORS.SLEEP_WOLF)
          .setDescription(
            '_Sói gây mê đã rải xong làn khói mê, mời đi ngủ..._'
          ),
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
      new EmbedBuilder()
        .setColor(WEREWOLF_CONFIG.COLORS.SLEEP_WOLF)
        .setTitle('Sói Gây Mê Hành Động')
        .setDescription(
          '_Làn khói mê hoặc lan tỏa trong đê..._\n\n' +
            'Đêm nay bạn muốn **gây mê** ai?\n' +
            'Người đó sẽ **mất tiếng** vào buổi sáng, không thể lên tiếng bênh vực mình.\n\n'
        ),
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
    await sleepWolfChannel.send({
      embeds: [
        new EmbedBuilder()
          .setColor(WEREWOLF_CONFIG.COLORS.SLEEP_WOLF)
          .setTitle('Kết Quả Gây Mê')
          .setDescription(
            `✅ **Đã gây mê:** <@${updatedGame.currentNightActions.sleepWolfMuted}>\n\n` +
              `_Họ sẽ mất tiếng vào ngày mai..._`
          ),
      ],
    });
  }

  await discussionChannel.send({
    embeds: [
      new EmbedBuilder()
        .setColor(WEREWOLF_CONFIG.COLORS.SLEEP_WOLF)
        .setDescription('_Sói gây mê đã rải xong làn khói mê, mời đi ngủ..._'),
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
      new EmbedBuilder()
        .setColor(WEREWOLF_CONFIG.COLORS.WOLF)
        .setDescription('_Đàn sói ơi, hãy tỉnh dậy..._'),
    ],
  });

  const wolfDen = await client.channels.fetch(game.createdChannels.wolfDen);
  const alivePlayers = game.players.filter((p) => p.isAlive);

  const buttons = createPlayerButtons(alivePlayers, 'ww_wolves', game._id);

  const rows = createButtonRows(buttons);

  await wolfDen.send({
    content: wolves.map((w) => `<@${w.userId}>`).join(' '),
    embeds: [
      new EmbedBuilder()
        .setColor(WEREWOLF_CONFIG.COLORS.WOLF)
        .setTitle('Đàn Sói Hành Động')
        .setDescription(
          '_Tiếng hú rú vang lên trong bóng đê..._\n\n' +
            '**Đêm nay, đàn sói sẽ săn mồi ai?**\n\n' +
            'Mỗi sói chọn 1 mục tiêu.\n' +
            'Người có nhiều vote nhất sẽ là **con mồi đêm nay**.\n\n' +
            '_Máu nóng đang thôi thúc bản năng săn mồi..._'
        ),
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
      new EmbedBuilder()
        .setColor(WEREWOLF_CONFIG.COLORS.WOLF)
        .setDescription('_Đàn sói đã chọn xong con mồi, mời đi ngủ..._'),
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
      new EmbedBuilder()
        .setColor(WEREWOLF_CONFIG.COLORS.CURSE)
        .setDescription('_Sói Nguyền ơi, hãy tỉnh dậy..._'),
    ],
  });

  // Nếu chết hoặc đã dùng khả năng, delay 10s để giả lập role vẫn còn sống
  if (!curseWolfPlayer || game.currentNightActions.curseWolfUsed) {
    await delay(10000);
    await discussionChannel.send({
      embeds: [
        new EmbedBuilder()
          .setColor(WEREWOLF_CONFIG.COLORS.CURSE)
          .setDescription('_Sói nguyền đã quyết định, mời đi ngủ..._'),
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
        new EmbedBuilder()
          .setColor(WEREWOLF_CONFIG.COLORS.NEUTRAL)
          .setDescription('_Không có mục tiêu đêm nay..._'),
      ],
    });
    await delay(10000);
    await discussionChannel.send('Sói nguyền đã chọn xong, mời đi ngủ.');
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
        .setColor(WEREWOLF_CONFIG.COLORS.CURSE)
        .setTitle('Sói Nguyền Hành Động')
        .setDescription(
          `_Lời nguyền cổ xưa đang chực chờ được thả ra..._\n\n` +
            `Mục tiêu đêm nay: **<@${targetPlayer.userId}>**\n\n` +
            `Bạn có muốn dùng **lời nguyền độc tố** để biến họ thành Sói?\n` +
            `Nếu đồng ý, họ sẽ **không chết** mà **trở thành đồng loại** của chúng ta.\n\n` +
            `**CHỈ CÓ 1 LẦN DUY NHẤT!** Hãy quyết định thật kỹ.`
        ),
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
    await curseWolfChannel.send({
      embeds: [
        new EmbedBuilder()
          .setColor(WEREWOLF_CONFIG.COLORS.PURPLE_DARK)
          .setTitle('Kết Quả Nguyền Rủa')
          .setDescription(
            `**Đã nguyền:** <@${updatedGame.currentNightActions.cursed}>\n\n` +
              `_Nếu họ chết đêm nay, sẽ kéo theo một người khác..._`
          ),
      ],
    });
  } else {
    await curseWolfChannel.send({
      embeds: [
        new EmbedBuilder()
          .setColor(WEREWOLF_CONFIG.COLORS.NEUTRAL)
          .setDescription('**Không nguyền ai đêm nay**'),
      ],
    });
  }

  await discussionChannel.send({
    embeds: [
      new EmbedBuilder()
        .setColor(WEREWOLF_CONFIG.COLORS.CURSE)
        .setDescription('_Sói nguyền đã quyết định, mời đi ngủ..._'),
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
      new EmbedBuilder()
        .setColor(WEREWOLF_CONFIG.COLORS.WITCH)
        .setDescription('_Phù thủy ơi, hãy tỉnh dậy..._'),
    ],
  });

  if (!witchPlayer) {
    // Nếu chết, delay để giả lập role vẫn còn sống
    await delay(WEREWOLF_CONFIG.TIMING.DEAD_ROLE_DELAY);
    await discussionChannel.send({
      embeds: [
        new EmbedBuilder()
          .setColor(WEREWOLF_CONFIG.COLORS.WITCH)
          .setDescription('_Phù thủy đã hoàn thành nghi lễ, mời đi ngủ..._'),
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

      let description = `_Mùi máu tanh tưởi lan tỏa trong không khí..._\n\n`;
      description += `💀 **Mục tiêu của Sói:** <@${target}>\n\n`;

      // Không hiển thị người được guard bảo vệ - giữ bí mật

      if (target === cursedTarget) {
        description += `🌑 **Người này đã bị Sói Nguyền nguyền rủa!**\n`;
        description += `_(Bạn KHÔNG THỂ cứu người bị nguyền)_\n\n`;
      }

      description += `Bạn có muốn dùng **bình cứu** để cứu người này khỏi nanh vuốt của Sói?\n\n`;

      // Nếu người bị cắn cũng bị nguyền, không cho cứu
      if (target === cursedTarget) {
        await witchChannel.send({
          content: `<@${witchPlayer.userId}>`,
          embeds: [
            new EmbedBuilder()
              .setColor(WEREWOLF_CONFIG.COLORS.WITCH)
              .setTitle('Phù Thủy - Bình Cứu')
              .setDescription(
                description + `\n**Không thể cứu người bị nguyền rủa.**`
              ),
          ],
        });
        // Auto skip - không cho vote
        game.currentNightActions.witchSaveVoted = true;
        await game.save();
      } else {
        await witchChannel.send({
          content: `<@${witchPlayer.userId}>`,
          embeds: [
            new EmbedBuilder()
              .setColor(WEREWOLF_CONFIG.COLORS.WITCH)
              .setTitle('Phù Thủy - Bình Cứu')
              .setDescription(description),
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
              new EmbedBuilder()
                .setColor(WEREWOLF_CONFIG.COLORS.SUCCESS)
                .setTitle('Kết Quả Cứu')
                .setDescription(
                  `**Đã dùng bình cứu!**\n\n` +
                    `Bình cứu của bạn đã hết.\n\n` +
                    `_Người bị sói cắn sẽ sống sót... nếu họ không được bảo vệ sẵn._`
                ),
            ],
          });
        } else {
          await witchChannel.send({
            embeds: [
              new EmbedBuilder()
                .setColor(WEREWOLF_CONFIG.COLORS.NEUTRAL)
                .setDescription('**Không dùng bình cứu**'),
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
        new EmbedBuilder()
          .setColor(WEREWOLF_CONFIG.COLORS.WITCH)
          .setTitle('Phù Thủy - Bình Độc')
          .setDescription(
            `_Dược liệu độc tố sôi sục trong lọ thuốc..._\n\n` +
              `Bạn có muốn dùng **bình độc** để giết một người?\n` +
              `Họ sẽ **chết ngay lập tức** không có cơ hội phản kháng.\n\n` +
              `**Hãy chọn khôn ngoan...**`
          ),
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
      await witchChannel.send({
        embeds: [
          new EmbedBuilder()
            .setColor(WEREWOLF_CONFIG.COLORS.ERROR)
            .setTitle('Kết Quả Độc')
            .setDescription(
              `**Đã dùng bình độc:** <@${updatedGame2.currentNightActions.witchPoisoned}>\n\n` +
                `_Họ sẽ chết vào sáng mai..._`
            ),
        ],
      });
    } else {
      await witchChannel.send({
        embeds: [
          new EmbedBuilder()
            .setColor(WEREWOLF_CONFIG.COLORS.NEUTRAL)
            .setDescription('**Không dùng bình độc**'),
        ],
      });
    }
  }

  await discussionChannel.send({
    embeds: [
      new EmbedBuilder()
        .setColor(WEREWOLF_CONFIG.COLORS.WITCH)
        .setDescription('_Phù thủy đã hoàn thành nghi lễ, mời đi ngủ..._'),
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
          new EmbedBuilder()
            .setColor(WEREWOLF_CONFIG.COLORS.ERROR)
            .setTitle(`BÌNH MINH NGÀY THỨ ${game.dayNumber}`)
            .setDescription(
              `_"Ánh bình minh rọi xuống ngôi làng..._\n\n` +
                `Dân làng từ từ tỉnh giấc, nhưng **không phải ai cũng còn sống**.\n` +
                `Tiếng kêu la vang lên khi họ phát hiện ra...\n\n` +
                `**Những người đã ra đi đêm qua:**\n${deathList}\n\n` +
                `_Máu tanh nồng nặc. Ai là kẻ sát nhân?_"`
            )
            .setFooter({
              text: 'Nghĩa địa đã mở cửa cho những linh hồn này...',
            }),
        ],
      });
    } else {
      await discussionChannel.send({
        embeds: [
          new EmbedBuilder()
            .setColor(WEREWOLF_CONFIG.COLORS.SUCCESS)
            .setTitle(`BÌNH MINH NGÀY THỨ ${game.dayNumber}`)
            .setDescription(
              `_"Mặt trời ló dạng, ánh sáng xua tan bóng tối..._\n\n` +
                `Dân làng từ từ tỉnh giấc, dò hỏi nhau về đêm qua.\n` +
                `Và may mắn thay...\n\n` +
                `**Không ai chết đêm qua!**\n\n` +
                `_Nhưng đừng vội mừng, nguy hiểm vẫn còn ẩn náu giữa các bạn..._"`
            ),
        ],
      });
    }

    // Thông báo người bị gây mê
    if (mutedPlayerInfo) {
      await discussionChannel.send({
        embeds: [
          new EmbedBuilder()
            .setColor(WEREWOLF_CONFIG.COLORS.SLEEP_WOLF)
            .setTitle('AI ĐÓ BỊ GÂY MÊ!')
            .setDescription(
              `_"Làn khói mê hoặc đã lan tỏa trong đê..."_\n\n` +
                `**<@${mutedPlayerInfo.userId}>** đã bị **gây mê**!\n\n` +
                `Họ **không thể nói** trong phiên thảo luận hôm nay.\n` +
                `Bất kể họ muốn nói gì... lời nói sẽ không thốt ra được.\n\n` +
                `_Họ chỉ có thể im lặng và lắng nghe..._`
            )
            .setFooter({ text: 'Ai đã gây mê họ?' }),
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
      new EmbedBuilder()
        .setColor(WEREWOLF_CONFIG.COLORS.HUNTER)
        .setTitle('THỢ SĂN KÍCH HOẠT')
        .setDescription(
          `_"Từ vùng tối đêm, tiếng súng vang lên..._\n\n` +
            `**Thợ Săn** đã ngã xuống, nhưng không đơn độc!\n` +
            `Người này vẫn còn sức kéo **một người** cùng ra đi.\n\n` +
            `💥 **Thợ Săn đang nhắm súng...**"`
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
        .setColor(WEREWOLF_CONFIG.COLORS.HUNTER)
        .setTitle('Thợ Săn Hành Động')
        .setDescription(
          `_Máu chảy đỏ, nhưng tay vẫn nắm chặt súng..._\n\n` +
            `**Đây là cơ hội cuối cùng của bạn!**\n\n` +
            `Bạn có **20 giây** để quyết định:\n` +
            `• Bắn **một người** mà bạn nghi ngờ\n` +
            `• Hoặc **không bắn ai** và ra đi yên lành\n\n` +
            `💀 _Hãy chọn khôn ngoan, đây là viên đạn cuối cùng..._`
        ),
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
    await hunterChannel.send({
      embeds: [
        new EmbedBuilder()
          .setColor(WEREWOLF_CONFIG.COLORS.FIRE)
          .setTitle('Kết Quả Bắn')
          .setDescription(
            `✅ **Đã bắn:** <@${updatedGame.currentNightActions.hunterShot}>\n\n` +
              `_Viên đạn cuối cùng đã lên nòng..._`
          ),
      ],
    });
  } else {
    await hunterChannel.send({
      embeds: [
        new EmbedBuilder()
          .setColor(WEREWOLF_CONFIG.COLORS.NEUTRAL)
          .setDescription('❌ **Không bắn ai** (hết giờ)'),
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
          new EmbedBuilder()
            .setColor(WEREWOLF_CONFIG.COLORS.ERROR)
            .setTitle('TIẾNG SÚNG VANG LÊN!')
            .setDescription(
              `_BANG!_\n\n` +
                `Thợ Săn đã kéo cò...\n\n` +
                `**<@${shotPlayer.userId}>** đã bị hạ gục!\n\n` +
                `_Hai linh hồn cùng lìa xa trần thế..._`
            ),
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
        .setColor(WEREWOLF_CONFIG.COLORS.WARNING)
        .setTitle('BẦU THỊ TRƯỞNG')
        .setDescription(
          `_"Làng cần một người lãnh đạo trong thời kỳ đen tối này..."_\n\n` +
            `**Bầu cử Thị Trưởng**\n\n` +
            `Người được bầu sẽ nhận được **quyền lực đặc biệt:**\n` +
            `• Có **2 phiếu** khi bỏ phiếu treo cổ\n` +
            `• Quyền quyết định khi **hòa phiếu**\n\n` +
            `Các bạn có **30 giây** để lựa chọn người xứng đáng!`
        )
        .setFooter({ text: 'Hãy chọn người bạn tin tưởng nhất!' }),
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
        new EmbedBuilder()
          .setColor(WEREWOLF_CONFIG.COLORS.WARNING)
          .setTitle('THỊ TRƯỞNG MỚI')
          .setDescription(
            `_"Dân làng đã quyết định..."_\n\n` +
              `**<@${mayorId}>** đã trở thành **Thị Trưởng**!\n\n` +
              `Từ giờ, người này sẽ có **2 phiếu biểu quyết** và quyền quyết định khi hòa phiếu.\n\n` +
              `_Hãy cầu nguyện rằng quyền lực này thuộc về kẻ thiện..._`
          ),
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
        .setColor(WEREWOLF_CONFIG.COLORS.INFO)
        .setTitle('THỜI GIAN THẢO LUẬN')
        .setDescription(
          `_"Hãy lên tiếng trước khi quá muộn..."_\n\n` +
            `Dân làng được **${discussionTime} giây** để:\n` +
            `• Chia sẻ thông tin bạn biết\n` +
            `• Bênh vực bản thân nếu bị nghi ngờ\n` +
            `• Phân tích và suy luận\n` +
            `• Tìm ra kẻ sói giữa chúng ta!\n\n` +
            `_Hãy nói lên suy nghĩ của bạn..._`
        )
        .setFooter({ text: 'Lời nói có thể cứu mạng, hoặc dẫn đến cái chết' }),
    ],
  });

  // Countdown
  await delay(
    (discussionTime - WEREWOLF_CONFIG.TIMING.DISCUSSION_WARNING_30S) *
      WEREWOLF_CONFIG.TIMING.STATUS_CHECK_INTERVAL
  );
  await discussionChannel.send({
    embeds: [
      new EmbedBuilder()
        .setColor(WEREWOLF_CONFIG.COLORS.ORANGE)
        .setDescription(
          `**Còn ${WEREWOLF_CONFIG.TIMING.DISCUSSION_WARNING_30S} giây!** Hãy nhanh lên!`
        ),
    ],
  });

  await delay(20 * WEREWOLF_CONFIG.TIMING.STATUS_CHECK_INTERVAL);
  await discussionChannel.send({
    embeds: [
      new EmbedBuilder()
        .setColor(WEREWOLF_CONFIG.COLORS.ERROR)
        .setDescription(
          `**Còn ${WEREWOLF_CONFIG.TIMING.DISCUSSION_WARNING_10S} giây!** Đưa ra lập luận cuối cùng!`
        ),
    ],
  });

  await delay(
    WEREWOLF_CONFIG.TIMING.DISCUSSION_WARNING_10S *
      WEREWOLF_CONFIG.TIMING.STATUS_CHECK_INTERVAL
  );
  await discussionChannel.send({
    embeds: [
      new EmbedBuilder()
        .setColor(WEREWOLF_CONFIG.COLORS.NEUTRAL)
        .setDescription(
          '**Hết thời gian thảo luận!**\n\n_Im lặng bao trùm làng mạc..._'
        ),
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
      new EmbedBuilder()
        .setColor(WEREWOLF_CONFIG.COLORS.ORANGE)
        .setTitle('BỎ PHIẾU TREO CỔ')
        .setDescription(
          `_"Ai là kẻ phản bội? Ai xứng đáng phải chết?"_\n\n` +
            `**Đã đến lúc ra quyết định sinh tử!**\n\n` +
            `Mỗi người chọn **1 người** để treo cổ.\n` +
            `Người có nhiều phiếu nhất sẽ bị **hành quyết công khai**.\n\n` +
            `Bạn có **${game.settings.votingTime} giây** để bỏ phiếu.\n\n` +
            `💀 _Hãy chọn đúng, vì mạng sống của tất cả phụ thuộc vào điều này..._`
        )
        .setFooter({ text: 'Thị trưởng có 2 phiếu, hãy cân nhắc!' }),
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
        new EmbedBuilder()
          .setColor(WEREWOLF_CONFIG.COLORS.NEUTRAL)
          .setTitle('KẾT QUẢ BỎ PHIẾU')
          .setDescription(
            `_"Dân làng không thể đi đến quyết định..."_\n\n` +
              `Không ai nhận đủ phiếu để bị treo cổ.\n\n` +
              `**Đêm sẽ lại đến... và máu lại đổ.**`
          ),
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
          .setColor(WEREWOLF_CONFIG.COLORS.NEUTRAL)
          .setTitle('HÒA PHIẾU')
          .setDescription(
            `_"Tiếng tranh cãi vang lên..."_\n\n` +
              `Có ${candidates.length} người bị hòa phiếu!\n\n` +
              `Nhưng không có Thị Trưởng để quyết định.\n\n` +
              `**Không ai bị treo cổ hôm nay.**`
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
        .setColor(WEREWOLF_CONFIG.COLORS.WARNING)
        .setTitle('THỊ TRƯỞNG QUYẾT ĐỊNH')
        .setDescription(
          `_"Hòa phiếu! Quyền lực thuộc về Thị Trưởng..."_\n\n` +
            `**${candidates.length} người đang đứng trên bờ vực sinh tử:**\n${candidateList}\n\n` +
            `**Thị Trưởng <@${mayor.userId}>**, bạn có **30 giây** để:\n` +
            `• Chọn **1 người** để treo cổ\n` +
            `• Hoặc **tha tất cả**\n\n` +
            `💀 _Quyết định của bạn sẽ định hình vận mệnh của làng..._`
        )
        .setFooter({ text: 'Quyền lực lớn, trách nhiệm cũng lớn' }),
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
      new EmbedBuilder()
        .setColor(WEREWOLF_CONFIG.COLORS.ERROR)
        .setTitle('HÀNH QUYẾT CÔNG KHAI')
        .setDescription(
          `_"Dây thòng lọng được giật lên..."_\n\n` +
            `Dân làng đã quyết định.\n\n` +
            `**<@${userId}>** đã bị **treo cổ**!\n\n` +
            `_Linh hồn lìa khỏi thể xác, bí mật theo cùng..._`
        )
        .setFooter({ text: 'Liệu đây có phải quyết định đúng đắn?' }),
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
  const color =
    winner === WEREWOLF_CONFIG.WIN_CONDITIONS.VILLAGERS
      ? WEREWOLF_CONFIG.COLORS.SUCCESS
      : WEREWOLF_CONFIG.COLORS.WOLF;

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

  const winMessage =
    winner === WEREWOLF_CONFIG.WIN_CONDITIONS.VILLAGERS
      ? `_"Ánh bình minh cuối cùng đã đến..."_\n\n` +
        `🎉 Tất cả những con **Sói** đã bị tiêu diệt!\n\n` +
        `🏆 **DÂN LÀNG CHIẾN THẮNG!**\n\n` +
        `Hòa bình trở lại với làng mạc. Những dân làng sống sót\n` +
        `đã chứng minh được sự thông minh và đoàn kết của mình.\n\n` +
        `✨ _Làng lại được sống trong ánh sáng..._`
      : `_"Tiếng hú của sói vang vọng trong đê..."_\n\n` +
        `🐺 Đàn **Sói** đã hoàn toàn chiếm lĩnh làng!\n\n` +
        `🏆 **MA SÓI CHIẾN THẮNG!**\n\n` +
        `Bóng tối bao trù. Dân làng không còn đủ sức chống trả.\n` +
        `Những con sói đã thắng, và đêm sẽ trường tồn mãi mãi.\n\n` +
        `🌑 _Làng giờ thuộc về bóng tối..._`;

  await discussionChannel.send({
    embeds: [
      new EmbedBuilder()
        .setColor(color)
        .setTitle(`GAME KẾT THÚC - ${winnerTeam.toUpperCase()} THẮNG!`)
        .setDescription(winMessage)
        .addFields({
          name: 'Chế độ',
          value:
            '**Bắt đầu lại:** Xóa channels và tạo game mới\n' +
            '**Hủy:** Xóa tất cả channels',
          inline: false,
        })
        .setFooter({ text: 'Cảm ơn các bạn đã chơi!' }),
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
            new EmbedBuilder()
              .setColor(WEREWOLF_CONFIG.COLORS.ORANGE)
              .setDescription(`⏱️ **Còn ${remainingSeconds} giây!**`),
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
          new EmbedBuilder()
            .setColor(WEREWOLF_CONFIG.COLORS.ERROR)
            .setDescription('⏰ **Hết giờ bỏ phiếu!**'),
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
