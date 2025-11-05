import { MessageFlags } from 'discord.js';
import { WerewolfGame } from '../../../database/models/WerewolfGame.js';
import {
  formatRoleList,
  assignRoles,
  getRoleInfo,
} from '../../../database/data/werewolf.js';
import { createGameChannels } from './channelManager.js';
import { startNightPhase } from './gameLoop.js';
import {
  createErrorEmbed,
  createWarningEmbed,
  createSuccessEmbed,
  createInfoEmbed,
} from '../../../utils/createEmbed.js';
import { WEREWOLF_CONFIG } from '../../../config/werewolf.js';
import { WEREWOLF_MESSAGES } from '../../../messages/werewolf.js';

/**
 * Xử lý nút "Tham gia"
 * @param {ButtonInteraction} interaction
 */
export async function handleJoinButton(interaction) {
  try {
    const gameId = interaction.customId.split('_')[2];
    const userId = interaction.user.id;
    const username = interaction.user.username;

    const game = await WerewolfGame.findById(gameId);

    if (!game || game.status !== 'waiting') {
      await interaction.reply({
        embeds: [
          createErrorEmbed({
            title:
              WEREWOLF_MESSAGES.LOBBY_HANDLERS.JOIN.GAME_NOT_AVAILABLE.TITLE,
            description:
              WEREWOLF_MESSAGES.LOBBY_HANDLERS.JOIN.GAME_NOT_AVAILABLE
                .DESCRIPTION,
          }),
        ],
        flags: [MessageFlags.Ephemeral],
      });
      return;
    }

    // Kiểm tra đã tham gia chưa
    const alreadyJoined = game.players.some((p) => p.userId === userId);
    if (alreadyJoined) {
      await interaction.reply({
        embeds: [
          createWarningEmbed({
            title: WEREWOLF_MESSAGES.LOBBY_HANDLERS.JOIN.ALREADY_JOINED.TITLE,
            description:
              WEREWOLF_MESSAGES.LOBBY_HANDLERS.JOIN.ALREADY_JOINED.DESCRIPTION,
          }),
        ],
        flags: [MessageFlags.Ephemeral],
      });
      return;
    }

    // Kiểm tra DM có hoạt động không
    try {
      const dmChannel = await interaction.user.createDM();
      // Thử send message test để kiểm tra DM có hoạt động
      const testMessage = await dmChannel.send('🔍 Đang kiểm tra DM...');
      // Xóa message test ngay lập tức
      await testMessage.delete();
    } catch {
      await interaction.reply({
        embeds: [
          createErrorEmbed({
            title: 'Không thể tham gia!',
            description: 'Bạn **chưa bật DM** nên **không thể tham gia** game Ma Sói. Vui lòng bật DM và thử lại.',
          }),
        ],
        flags: [MessageFlags.Ephemeral],
      });
      return;
    }

    // Kiểm tra đã đủ MAX_PLAYERS người chưa
    if (game.players.length >= WEREWOLF_CONFIG.MAX_PLAYERS) {
      await interaction.reply({
        embeds: [
          createErrorEmbed({
            title: WEREWOLF_MESSAGES.LOBBY_HANDLERS.JOIN.ROOM_FULL.TITLE,
            description:
              WEREWOLF_MESSAGES.LOBBY_HANDLERS.JOIN.ROOM_FULL.DESCRIPTION(
                WEREWOLF_CONFIG.MAX_PLAYERS
              ),
          }),
        ],
        flags: [MessageFlags.Ephemeral],
      });
      return;
    }

    // Thêm player vào game
    game.players.push({
      userId,
      username,
      displayName: interaction.member.displayName, // Tên hiển thị trong server
      role: null,
      isAlive: true,
      isMuted: false,
      isMayor: false,
      voteCount: 1,
    });

    await game.save();

    // Update embed
    await updateLobbyEmbed(interaction, game);

    await interaction.reply({
      embeds: [
        createSuccessEmbed({
          title: WEREWOLF_MESSAGES.LOBBY_HANDLERS.JOIN.SUCCESS.TITLE,
          description:
            WEREWOLF_MESSAGES.LOBBY_HANDLERS.JOIN.SUCCESS.DESCRIPTION,
        }),
      ],
      flags: [MessageFlags.Ephemeral],
    });
  } catch (error) {
    console.error('❌ Lỗi handleJoinButton:', error);
    await interaction.reply({
      embeds: [
        createErrorEmbed({
          title: WEREWOLF_MESSAGES.LOBBY_HANDLERS.JOIN.ERROR.TITLE,
          description: WEREWOLF_MESSAGES.LOBBY_HANDLERS.JOIN.ERROR.DESCRIPTION,
        }),
      ],
      flags: [MessageFlags.Ephemeral],
    });
  }
}

/**
 * Xử lý nút "Rời"
 * @param {ButtonInteraction} interaction
 */
export async function handleLeaveButton(interaction) {
  try {
    const gameId = interaction.customId.split('_')[2];
    const userId = interaction.user.id;

    const game = await WerewolfGame.findById(gameId);

    if (!game || game.status !== 'waiting') {
      await interaction.reply({
        embeds: [
          createErrorEmbed({
            title:
              WEREWOLF_MESSAGES.LOBBY_HANDLERS.LEAVE.GAME_NOT_AVAILABLE.TITLE,
            description:
              WEREWOLF_MESSAGES.LOBBY_HANDLERS.LEAVE.GAME_NOT_AVAILABLE
                .DESCRIPTION,
          }),
        ],
        flags: [MessageFlags.Ephemeral],
      });
      return;
    }

    // Kiểm tra có trong phòng không
    const playerIndex = game.players.findIndex((p) => p.userId === userId);
    if (playerIndex === -1) {
      await interaction.reply({
        embeds: [
          createWarningEmbed({
            title: WEREWOLF_MESSAGES.LOBBY_HANDLERS.LEAVE.NOT_JOINED.TITLE,
            description:
              WEREWOLF_MESSAGES.LOBBY_HANDLERS.LEAVE.NOT_JOINED.DESCRIPTION,
          }),
        ],
        flags: [MessageFlags.Ephemeral],
      });
      return;
    }

    // Xóa player
    game.players.splice(playerIndex, 1);
    await game.save();

    // Update embed
    await updateLobbyEmbed(interaction, game);

    await interaction.reply({
      embeds: [
        createSuccessEmbed({
          title: WEREWOLF_MESSAGES.LOBBY_HANDLERS.LEAVE.SUCCESS.TITLE,
          description:
            WEREWOLF_MESSAGES.LOBBY_HANDLERS.LEAVE.SUCCESS.DESCRIPTION,
        }),
      ],
      flags: [MessageFlags.Ephemeral],
    });
  } catch (error) {
    console.error('❌ Lỗi handleLeaveButton:', error);
    await interaction.reply({
      embeds: [
        createErrorEmbed({
          title: WEREWOLF_MESSAGES.LOBBY_HANDLERS.LEAVE.ERROR.TITLE,
          description: WEREWOLF_MESSAGES.LOBBY_HANDLERS.LEAVE.ERROR.DESCRIPTION,
        }),
      ],
      flags: [MessageFlags.Ephemeral],
    });
  }
}

/**
 * Xử lý nút "Bắt đầu"
 * @param {ButtonInteraction} interaction
 * @param {Client} client
 */
export async function handleStartButton(interaction, client) {
  try {
    const gameId = interaction.customId.split('_')[2];
    const userId = interaction.user.id;

    const game = await WerewolfGame.findById(gameId);

    if (!game || game.status !== 'waiting') {
      await interaction.reply({
        embeds: [
          createErrorEmbed({
            title: WEREWOLF_MESSAGES.PERMISSIONS.INVALID_PHASE.TITLE,
            description:
              WEREWOLF_MESSAGES.PERMISSIONS.INVALID_PHASE.DESCRIPTION,
          }),
        ],
        flags: [MessageFlags.Ephemeral],
      });
      return;
    }

    // Validation 1: Chỉ host mới bắt đầu được
    if (game.hostId !== userId) {
      await interaction.reply({
        embeds: [
          createErrorEmbed({
            title: WEREWOLF_MESSAGES.LOBBY_HANDLERS.START.ONLY_HOST.TITLE,
            description:
              WEREWOLF_MESSAGES.LOBBY_HANDLERS.START.ONLY_HOST.DESCRIPTION,
          }),
        ],
        flags: [MessageFlags.Ephemeral],
      });
      return;
    }

    // Validation 2: Kiểm tra số người (MIN_PLAYERS-MAX_PLAYERS)
    const playerCount = game.players.length;
    if (playerCount < WEREWOLF_CONFIG.MIN_PLAYERS) {
      await interaction.reply({
        embeds: [
          createWarningEmbed({
            title:
              WEREWOLF_MESSAGES.LOBBY_HANDLERS.START.NOT_ENOUGH_PLAYERS.TITLE,
            description:
              WEREWOLF_MESSAGES.LOBBY_HANDLERS.START.NOT_ENOUGH_PLAYERS.DESCRIPTION(
                WEREWOLF_CONFIG.MIN_PLAYERS,
                playerCount
              ),
          }),
        ],
        flags: [MessageFlags.Ephemeral],
      });
      return;
    }

    if (playerCount > WEREWOLF_CONFIG.MAX_PLAYERS) {
      await interaction.reply({
        embeds: [
          createWarningEmbed({
            title:
              WEREWOLF_MESSAGES.LOBBY_HANDLERS.START.TOO_MANY_PLAYERS.TITLE,
            description:
              WEREWOLF_MESSAGES.LOBBY_HANDLERS.START.TOO_MANY_PLAYERS.DESCRIPTION(
                WEREWOLF_CONFIG.MAX_PLAYERS,
                playerCount
              ),
          }),
        ],
        flags: [MessageFlags.Ephemeral],
      });
      return;
    }

    // Reply ngay để tránh timeout
    await interaction.reply({
      embeds: [
        createInfoEmbed({
          title: WEREWOLF_MESSAGES.LOBBY_HANDLERS.START.PREPARING.TITLE,
          description:
            WEREWOLF_MESSAGES.LOBBY_HANDLERS.START.PREPARING.DESCRIPTION,
        }),
      ],
    });

    // Cập nhật status
    game.status = 'starting';
    await game.save();

    // Phân chia vai trò
    const roles = assignRoles(playerCount);
    game.players.forEach((player, index) => {
      player.role = roles[index];
    });

    // Tạo các threads cho game
    const threads = await createGameChannels(interaction.guild, game, interaction.channelId);
    game.createdThreads = threads;
    game.createdChannels = { discussionText: interaction.channelId };
    game.status = 'night';
    game.phase = 'night-1';
    game.dayNumber = 1;
    game.startedAt = new Date();

    await game.save();

    // Gửi role qua DM cho từng player
    for (const player of game.players) {
      try {
        const dmChannel = await interaction.guild.members.cache.get(player.userId)?.user?.createDM();
        if (dmChannel) {
          const roleInfo = getRoleInfo(player.role);
          await dmChannel.send({
            embeds: [
              createInfoEmbed({
                title: '🎭 Vai trò của bạn',
                description: `Bạn là **${roleInfo.name}**\n\n${roleInfo.description}`,
                footer: { text: 'Chúc bạn chơi vui!' }
              })
            ]
          });
        }
      } catch (error) {
        console.error(`❌ Không thể gửi DM role cho ${player.userId}:`, error);
      }
    }

    // Gửi thông báo bắt đầu
    const channel = await client.channels.fetch(game.channelId);
    await channel.send({
      embeds: [
        createSuccessEmbed({
          title: WEREWOLF_MESSAGES.LOBBY_HANDLERS.START.GAME_STARTED.TITLE,
          description:
            WEREWOLF_MESSAGES.LOBBY_HANDLERS.START.GAME_STARTED.DESCRIPTION,
          footer: { text: 'Chúc các bạn may mắn!' },
        }),
      ],
    });

    // Disable lobby buttons
    await interaction.message.edit({ components: [] });

    // Bắt đầu night phase
    setTimeout(() => {
      startNightPhase(client, game);
    }, WEREWOLF_CONFIG.TIMING.START_GAME_DELAY);
  } catch (error) {
    console.error('❌ Lỗi handleStartButton:', error);

    if (!interaction.replied) {
      await interaction.reply({
        embeds: [
          createErrorEmbed({
            title: WEREWOLF_MESSAGES.LOBBY_HANDLERS.START.ERROR.TITLE,
            description:
              WEREWOLF_MESSAGES.LOBBY_HANDLERS.START.ERROR.DESCRIPTION,
          }),
        ],
        flags: [MessageFlags.Ephemeral],
      });
    }
  }
}

/**
 * Xử lý nút "Hủy"
 * @param {ButtonInteraction} interaction
 */
export async function handleCancelButton(interaction) {
  try {
    const gameId = interaction.customId.split('_')[2];
    const userId = interaction.user.id;

    const game = await WerewolfGame.findById(gameId);

    if (!game || game.status !== 'waiting') {
      await interaction.reply({
        embeds: [
          createErrorEmbed({
            title:
              WEREWOLF_MESSAGES.LOBBY_HANDLERS.CANCEL.GAME_NOT_AVAILABLE.TITLE,
            description:
              WEREWOLF_MESSAGES.LOBBY_HANDLERS.CANCEL.GAME_NOT_AVAILABLE
                .DESCRIPTION,
          }),
        ],
        flags: [MessageFlags.Ephemeral],
      });
      return;
    }

    // Chỉ host mới hủy được
    if (game.hostId !== userId) {
      await interaction.reply({
        embeds: [
          createErrorEmbed({
            title: WEREWOLF_MESSAGES.LOBBY_HANDLERS.CANCEL.ONLY_HOST.TITLE,
            description:
              WEREWOLF_MESSAGES.LOBBY_HANDLERS.CANCEL.ONLY_HOST.DESCRIPTION,
          }),
        ],
        flags: [MessageFlags.Ephemeral],
      });
      return;
    }

    // Xóa game
    await WerewolfGame.deleteOne({ _id: gameId });

    // Disable buttons và update message
    await interaction.message.edit({
      embeds: [
        createInfoEmbed({
          title: WEREWOLF_MESSAGES.LOBBY_HANDLERS.CANCEL.SUCCESS_EMBED_TITLE,
          description:
            WEREWOLF_MESSAGES.LOBBY_HANDLERS.CANCEL.SUCCESS_EMBED_DESC,
        }),
      ],
      components: [],
    });

    await interaction.reply({
      embeds: [
        createSuccessEmbed({
          title: WEREWOLF_MESSAGES.LOBBY_HANDLERS.CANCEL.SUCCESS_REPLY.TITLE,
          description:
            WEREWOLF_MESSAGES.LOBBY_HANDLERS.CANCEL.SUCCESS_REPLY.DESCRIPTION,
        }),
      ],
      flags: [MessageFlags.Ephemeral],
    });
  } catch (error) {
    console.error('❌ Lỗi handleCancelButton:', error);
    await interaction.reply({
      embeds: [
        createErrorEmbed({
          title: WEREWOLF_MESSAGES.LOBBY_HANDLERS.CANCEL.ERROR.TITLE,
          description:
            WEREWOLF_MESSAGES.LOBBY_HANDLERS.CANCEL.ERROR.DESCRIPTION,
        }),
      ],
      flags: [MessageFlags.Ephemeral],
    });
  }
}

/**
 * Update lobby embed khi có người join/leave
 * @param {ButtonInteraction} interaction
 * @param {WerewolfGame} game
 */
async function updateLobbyEmbed(interaction, game) {
  const playerCount = game.players.length;

  // Danh sách người chơi
  let playerList = WEREWOLF_MESSAGES.WWSTART.LOBBY.PLAYER_LIST_FIELD.NO_PLAYERS;
  if (playerCount > 0) {
    playerList = game.players.map((p) => `<@${p.userId}>`).join('\n');
  }

  // Danh sách vai trò
  let roleList = WEREWOLF_MESSAGES.WWSTART.LOBBY.ROLES_FIELD.NOT_ENOUGH;
  if (
    playerCount >= WEREWOLF_CONFIG.MIN_PLAYERS &&
    playerCount <= WEREWOLF_CONFIG.MAX_PLAYERS
  ) {
    roleList = formatRoleList(playerCount);
  } else if (playerCount > WEREWOLF_CONFIG.MAX_PLAYERS) {
    roleList = WEREWOLF_MESSAGES.WWSTART.LOBBY.ROLES_FIELD.TOO_MANY;
  }

  const embed = createInfoEmbed({
    title: WEREWOLF_MESSAGES.WWSTART.LOBBY.TITLE,
    description: WEREWOLF_MESSAGES.WWSTART.LOBBY.DESCRIPTION(
      game.hostId,
      playerCount
    ),
    fields: [
      {
        name: WEREWOLF_MESSAGES.WWSTART.LOBBY.PLAYER_LIST_FIELD.NAME,
        value:
          playerList ||
          WEREWOLF_MESSAGES.WWSTART.LOBBY.PLAYER_LIST_FIELD.EMPTY_VALUE,
        inline: false,
      },
      {
        name: WEREWOLF_MESSAGES.WWSTART.LOBBY.ROLES_FIELD.NAME,
        value: roleList,
        inline: false,
      },
      {
        name: WEREWOLF_MESSAGES.WWSTART.LOBBY.SETTINGS_FIELD.NAME,
        value: WEREWOLF_MESSAGES.WWSTART.LOBBY.SETTINGS_FIELD.VALUE(
          game.settings.discussionTime,
          game.settings.votingTime
        ),
        inline: false,
      },
    ],
    footer: {
      text: WEREWOLF_MESSAGES.WWSTART.LOBBY.FOOTER,
    },
  });

  await interaction.message.edit({ embeds: [embed] });
}
