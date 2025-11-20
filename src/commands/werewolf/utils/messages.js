// Werewolf Commands Messages Constants
// All embed titles and descriptions for consistent messaging across werewolf commands
// Format: Titles sentence case, Vietnamese only, following standardized patterns

import { WEREWOLF_CONFIG } from './config.js';

export const MESSAGES = {
  // Common permission errors - Format: KHÔNG THỂ + [verb]
  PERMISSIONS: {
    ADMINISTRATOR: {
      title: 'Không thể thực hiện lệnh',
      description:
        'Bạn không có quyền thực hiện lệnh này. Vui lòng liên hệ Quản trị viên để được hỗ trợ.'
    },
    NOT_HOST_OR_ADMIN: {
      title: 'Không thể thực hiện hành động',
      description:
        'Chỉ chủ phòng hoặc Quản trị viên mới có quyền thực hiện hành động này. Vui lòng kiểm tra lại quyền của bạn.'
    },
    ONLY_HOST: {
      title: 'Không thể thực hiện hành động',
      description: 'Chỉ chủ phòng mới có quyền thực hiện hành động này. Vui lòng liên hệ chủ phòng.'
    },
    INVALID_PHASE: {
      title: 'Không thể thực hiện hành động',
      description:
        'Thời điểm không phù hợp để thực hiện hành động này. Vui lòng kiểm tra lại giai đoạn hiện tại của trò chơi.'
    },
    NO_PERMISSION: {
      title: 'Không thể thực hiện hành động',
      description:
        'Bạn không có quyền thực hiện hành động này. Vui lòng kiểm tra lại vai trò của bạn trong trò chơi.'
    }
  },

  // System errors - Format: KHÔNG THỂ + [verb]
  SYSTEM: {
    ERROR: {
      title: 'Không thể xử lý yêu cầu',
      description:
        'Đã xảy ra lỗi không mong muốn khi xử lý lệnh. Vui lòng thử lại sau hoặc liên hệ Quản trị viên để được hỗ trợ.'
    }
  },

  // Role assignment
  ROLE: {
    DM_TITLE: '🎭 Vai trò của bạn',
    DM_DESCRIPTION: (roleName, roleDescription) =>
      `Bạn là **${roleName || 'Không xác định'}**\n\n${roleDescription || 'Không có mô tả'}`,
    DM_FOOTER: 'Chúc bạn chơi vui vẻ!'
  },

  // Wwcancel command
  WWCANCEL: {
    NO_ACTIVE_GAME: {
      title: 'Không tìm thấy ván chơi đang hoạt động',
      description:
        'Hiện tại không có ván chơi Ma Sói nào đang hoạt động trong máy chủ này. Vui lòng kiểm tra lại.'
    },
    SUCCESS: {
      title: 'Đã hủy ván chơi',
      description: hostId =>
        `Trò chơi Ma Sói đã được hủy thành công.\n\n` +
        `**Đã dọn dẹp:**\n` +
        `• Đã lưu trữ các luồng trò chơi\n` +
        `• Chủ phòng: <@${hostId}>`,
      NEXT_STEP_FIELD: {
        NAME: 'Để tạo ván chơi mới',
        VALUE: 'Dùng lệnh `wwstart` để tạo phòng chờ mới.'
      }
    }
  },

  // Wwstart command
  WWSTART: {
    GAME_ALREADY_RUNNING: {
      title: 'Không thể bắt đầu ván chơi',
      description:
        '**Đã có ván chơi Ma Sói đang chạy!**\n\n' +
        'Bot chỉ hỗ trợ 1 ván chơi cùng lúc. Vui lòng chờ ván chơi hiện tại kết thúc hoặc hủy ván chơi trước đó.'
    },
    LOBBY: {
      title: 'Phòng chờ đang được hiển thị',
      description: (hostId, playerCount) =>
        `Một đêm đen tối đang chờ đợi... Hãy tập hợp dân làng!\n\n` +
        `Chủ phòng: <@${hostId}>\n` +
        `Chế độ: Cơ bản\n` +
        `Người chơi: ${playerCount}/${WEREWOLF_CONFIG.MAX_PLAYERS}`,
      PLAYER_LIST_FIELD: {
        NAME: 'Danh sách người chơi',
        EMPTY_VALUE: '_(Chưa có ai tham gia)_',
        NO_PLAYERS: '(Chưa có người chơi)'
      },
      ROLES_FIELD: {
        NAME: 'Phân bổ vai trò dự kiến',
        NOT_ENOUGH: `Chưa đủ người chơi (tối thiểu ${WEREWOLF_CONFIG.MIN_PLAYERS} người)`,
        TOO_MANY: `Quá nhiều người chơi (tối đa ${WEREWOLF_CONFIG.MAX_PLAYERS} người)`
      },
      SETTINGS_FIELD: {
        NAME: 'Cài đặt thời gian',
        VALUE: (discussionTime, votingTime, nightActionTime, wolvesDiscussionTime) =>
          `Thảo luận ban ngày: **${discussionTime}s**\n` +
          `Bỏ phiếu treo cổ: **${votingTime}s**\n` +
          `Hành động ban đêm: **${nightActionTime}s**\n` +
          `Sói thảo luận: **${wolvesDiscussionTime}s**`
      },
      FOOTER: `Nhấn "Tham gia" để bước vào làng (cần bật DM), "Bắt đầu" khi đủ người (${WEREWOLF_CONFIG.MIN_PLAYERS}-${WEREWOLF_CONFIG.MAX_PLAYERS} người)`
    },
    BUTTONS: {
      JOIN: 'Tham gia',
      LEAVE: 'Rời',
      START: 'Bắt đầu',
      CANCEL: 'Hủy'
    }
  },

  // Lobby handlers messages
  LOBBY_HANDLERS: {
    JOIN: {
      GAME_NOT_AVAILABLE: {
        title: 'Không thể tham gia',
        description:
          'Ván chơi không tồn tại hoặc đã bắt đầu rồi. Vui lòng kiểm tra lại trạng thái ván chơi.'
      },
      ALREADY_JOINED: {
        title: 'Đã tham gia',
        description: 'Bạn đã có mặt trong danh sách rồi. Hãy đợi ván chơi bắt đầu.'
      },
      ROOM_FULL: {
        title: 'Phòng đã đầy',
        description: maxPlayers =>
          `Phòng đã đạt tối đa ${maxPlayers} người chơi. Hãy chờ ván sau nhé!`
      },
      DM_REQUIRED: {
        title: 'Không thể tham gia',
        description:
          'Bạn cần bật DM (tin nhắn riêng tư) để tham gia game Ma Sói. Vui lòng bật DM và thử lại.'
      },
      SUCCESS: {
        title: 'Đã tham gia',
        description:
          '**Chào mừng đến MixxVillage!**\n\nHãy chuẩn bị tinh thần cho một đêm dài lắm mộng...'
      },
      ERROR: {
        title: 'Không thể xử lý yêu cầu',
        description: 'Đã xảy ra lỗi khi tham gia. Vui lòng thử lại sau.'
      }
    },
    LEAVE: {
      GAME_NOT_AVAILABLE: {
        title: 'Không thể rời',
        description: 'Ván chơi không tồn tại hoặc đã bắt đầu rồi. Vui lòng kiểm tra lại.'
      },
      NOT_JOINED: {
        title: 'Chưa tham gia',
        description: 'Bạn chưa tham gia phòng này. Vui lòng tham gia trước khi rời.'
      },
      SUCCESS: {
        title: 'Đã rời phòng',
        description: 'Bạn đã rời khỏi làng. Hẹn gặp lại trong các trò chơi tiếp theo!'
      },
      ERROR: {
        title: 'Không thể xử lý yêu cầu',
        description: 'Đã xảy ra lỗi khi rời phòng. Vui lòng thử lại sau.'
      }
    },
    START: {
      ONLY_HOST: {
        title: 'Không thể thực hiện hành động',
        description: 'Chỉ chủ phòng mới có quyền bắt đầu trò chơi. Vui lòng liên hệ chủ phòng.'
      },
      NOT_ENOUGH_PLAYERS: {
        title: 'Chưa đủ người chơi',
        description: (minPlayers, currentCount) =>
          `Cần tối thiểu **${minPlayers} người** để bắt đầu.\nHiện tại: **${currentCount} người**\n\nVui lòng chờ thêm người chơi.`,
        TITLE_DESC: `Chưa đủ người chơi để bắt đầu game.`
      },
      TOO_MANY_PLAYERS: {
        title: 'Quá nhiều người chơi',
        description: (maxPlayers, currentCount) =>
          `Tối đa **${maxPlayers} người**.\nHiện tại: **${currentCount} người**\n\nVui lòng yêu cầu một số người chơi rời phòng.`,
        TITLE_DESC: `Số lượng người chơi vượt quá giới hạn.`
      },
      PREPARING: {
        title: 'Hệ thống đang xử lý',
        description:
          '**Đang chuẩn bị trò chơi...**\n\n' +
          '🎭 Đang phân phát vai trò bí mật...\n' +
          '🏠 Đang tạo các luồng trò chơi...\n\n' +
          '_Vui lòng chờ 15 giây..._'
      },
      GAME_STARTED: {
        title: 'Trò chơi đã được khởi động',
        description:
          '**🌙 TRÒ CHƠI MA SÓI BẮT ĐẦU!**\n\n' +
          'Màn đêm buông xuống, làng mạc yên bình. Nhưng trong bóng tối, những bí mật đang được che giấu...\n\n' +
          'Hãy kiểm tra tin nhắn riêng để biết vai trò của mình!'
      },
      ERROR: {
        title: 'Không thể xử lý yêu cầu',
        description: 'Không thể bắt đầu ván chơi. Vui lòng thử lại sau.'
      }
    },
    CANCEL: {
      GAME_NOT_AVAILABLE: {
        title: 'Không thể hủy',
        description: 'Ván chơi không tồn tại hoặc đã bắt đầu rồi. Vui lòng kiểm tra lại.'
      },
      ONLY_HOST: {
        title: 'Không thể thực hiện hành động',
        description: 'Chỉ chủ phòng mới có quyền hủy ván chơi. Vui lòng liên hệ chủ phòng.'
      },
      SUCCESS_EMBED_TITLE: 'Phòng chờ đã được hủy',
      SUCCESS_EMBED_DESC:
        'Chủ phòng đã quyết định hủy trò chơi.\n\n_Hãy tạo phòng mới bằng lệnh `.wwstart`_',
      SUCCESS_REPLY: {
        title: 'Đã hủy phòng',
        description: 'Đã hủy phòng chơi thành công. Bạn có thể tạo phòng mới bất cứ lúc nào.'
      },
      ERROR: {
        title: 'Không thể xử lý yêu cầu',
        description: 'Đã xảy ra lỗi khi hủy phòng. Vui lòng thử lại sau.'
      }
    }
  },

  // Day action handlers messages
  DAY_ACTION_HANDLERS: {
    VOTE: {
      INVALID_PHASE: {
        title: 'Không thể thực hiện hành động',
        description:
          'Thời điểm không phù hợp để bỏ phiếu. Trò chơi không hợp lệ hoặc không phải thời điểm bỏ phiếu. Vui lòng kiểm tra lại.'
      },
      NO_PERMISSION: {
        title: 'Không thể bỏ phiếu',
        description:
          'Bạn không có quyền bỏ phiếu. Vui lòng kiểm tra lại trạng thái của bạn trong trò chơi.'
      },
      SUCCESS: {
        title: 'Đã bỏ phiếu',
        DESCRIPTION_SKIP: message => `${message}\n\nBạn đã hoàn thành việc bỏ phiếu.`,
        DESCRIPTION_TARGET: message => `${message}\n\nBạn đã hoàn thành việc bỏ phiếu.`
      },
      ERROR: {
        title: 'Không thể xử lý yêu cầu',
        description: 'Có lỗi xảy ra khi xử lý phiếu bầu. Vui lòng thử lại sau.'
      }
    },
    MAYOR_VOTE: {
      INVALID_PHASE: {
        title: 'Không thể thực hiện hành động',
        description:
          'Thời điểm không phù hợp. Trò chơi không hợp lệ hoặc không phải thời điểm bầu thị trưởng. Vui lòng kiểm tra lại.'
      },
      NO_PERMISSION: {
        title: 'Không thể bỏ phiếu',
        description:
          'Bạn không có quyền bỏ phiếu. Vui lòng kiểm tra lại trạng thái của bạn trong trò chơi.'
      },
      SUCCESS: {
        title: 'Đã bỏ phiếu',
        description: target =>
          `Bạn đã bỏ phiếu **<@${target}>** làm thị trưởng.\n\n_Liệu đây có phải quyết định đúng đắn?_`
      },
      VOTE_ANNOUNCEMENT: {
        title: 'Bầu thị trưởng',
        description: (target, voteCount) =>
          `**<@${target}>** đã nhận được **${voteCount} phiếu** làm thị trưởng.\n\n_Hãy đợi tất cả mọi người bỏ phiếu..._`
      },
      ERROR: {
        title: 'Không thể xử lý yêu cầu',
        description: 'Có lỗi xảy ra khi xử lý phiếu bầu. Vui lòng thử lại sau.'
      }
    },
    MAYOR_DECIDE: {
      INVALID_PHASE: {
        title: 'Không thể thực hiện hành động',
        description:
          'Thời điểm không phù hợp. Trò chơi không hợp lệ hoặc không phải thời điểm quyết định. Vui lòng kiểm tra lại.'
      },
      NO_PERMISSION: {
        title: 'Không thể thực hiện hành động',
        description:
          'Chỉ Thị Trưởng mới có quyền quyết định. Vui lòng kiểm tra lại vai trò của bạn.'
      },
      DECISION_ANNOUNCEMENT: {
        title: 'Thị trưởng quyết định',
        description: decision => `Thị trưởng đã quyết định: **${decision}**\n\n_Hãy chờ kết quả..._`
      },
      SKIP_DECISION: {
        title: 'Đã quyết định',
        description: 'Bạn đã quyết định tha tất cả. Trò chơi sẽ tiếp tục.'
      },
      TARGET_DECISION: {
        title: 'Đã quyết định',
        description: target =>
          `Bạn đã quyết định treo cổ **<@${target}>**. Quyết định đã được ghi nhận.`
      },
      PLAYER_NOT_FOUND: {
        title: 'Không thể tìm thấy thành viên',
        description: 'Không tìm thấy người chơi. Vui lòng kiểm tra lại và thử lại.'
      },
      ANNOUNCEMENT: {
        title: 'Thị trưởng ra lệnh',
        description: decision =>
          `Thị trưởng đã quyết định: **${decision}**\n\n_Quyết định này sẽ ảnh hưởng đến số phận của làng._`
      },
      ERROR: {
        title: 'Không thể xử lý yêu cầu',
        description: 'Có lỗi xảy ra khi xử lý quyết định. Vui lòng thử lại sau.'
      }
    }
  },

  // Night action handlers messages
  NIGHT_ACTION_HANDLERS: {
    INVALID_PHASE: {
      title: 'Không thể thực hiện hành động',
      description:
        'Thời điểm không phù hợp. Trò chơi không hợp lệ hoặc không phải thời điểm đêm. Vui lòng kiểm tra lại.'
    },
    NO_PERMISSION: {
      title: 'Không thể thực hiện hành động',
      description:
        'Bạn không có quyền thực hiện hành động này. Vui lòng kiểm tra lại vai trò của bạn trong trò chơi.'
    },
    GUARD: {
      SUCCESS: {
        title: 'Đã bảo vệ',
        description: targetName =>
          `Bạn đã bảo vệ **${targetName}** đêm nay. Hãy chờ kết quả vào sáng mai.`
      },
      RESULT: {
        title: 'Kết quả bảo vệ',
        description: protectedPlayer =>
          protectedPlayer
            ? `Bạn đã bảo vệ **${protectedPlayer}** thành công đêm nay.`
            : `Bạn đã không bảo vệ ai đêm nay.`
      },
      SKIP: {
        title: 'Đã hoàn thành',
        description: '**Không bảo vệ ai đêm nay**\n\nHành động đã được ghi nhận.'
      }
    },
    SEER: {
      SUCCESS: {
        title: 'Đã soi',
        description: targetName => `Bạn đã soi **${targetName}**. Hãy chờ kết quả...`
      },
      RESULT: {
        title: 'Kết quả soi',
        description: (targetName, isWolf, role) =>
          `**${targetName}** ${isWolf ? '**LÀ SÓI!** 🐺' : '**KHÔNG PHẢI SÓI** ✅'}\n\n` +
          `Vai trò: **${role}**`
      },
      SKIP: {
        title: 'Đã hoàn thành',
        description: '**Không soi ai đêm nay**\n\nHành động đã được ghi nhận.'
      }
    },
    SLEEP_WOLF: {
      SUCCESS: {
        title: 'Đã gây mê',
        description: targetName => `Bạn đã gây mê **${targetName}** đêm nay. Hãy chờ kết quả...`
      },
      RESULT: {
        title: 'Kết quả gây mê',
        description: targetName =>
          `Bạn đã gây mê **${targetName}** thành công. Người này sẽ không thể thực hiện hành động đêm nay.`
      },
      SKIP: {
        title: 'Đã hoàn thành',
        description: '**Không gây mê ai đêm nay**\n\nHành động đã được ghi nhận.'
      }
    },
    WOLVES: {
      SUCCESS: {
        title: 'Đã chọn mồi',
        description: targetName =>
          `Đàn sói đã quyết định tấn công **${targetName}** đêm nay. Hãy chờ kết quả...`
      },
      SKIP: {
        title: 'Đã hoàn thành',
        description: '**Không tấn công ai đêm nay**\n\nHành động đã được ghi nhận.'
      }
    },
    CURSE_WOLF: {
      SUCCESS: {
        title: 'Đã nguyền',
        description: targetName => `Bạn đã nguyền rủa **${targetName}** đêm nay. Hãy chờ kết quả...`
      },
      RESULT: {
        title: 'Kết quả nguyền rủa',
        description: targetName =>
          `Bạn đã nguyền rủa **${targetName}** thành công. Người này sẽ không thể thực hiện hành động đêm nay.`
      },
      SKIP: {
        title: 'Đã hoàn thành',
        description: '**Không nguyền ai đêm nay**\n\nHành động đã được ghi nhận.'
      },
      NO_TARGET: {
        title: 'Không có mục tiêu',
        description: 'Không có mục tiêu đêm nay. Hành động đã được ghi nhận.'
      }
    },
    WITCH: {
      SAVE: {
        title: 'Đã cứu',
        description: targetName =>
          `Bạn đã dùng bình cứu để cứu **${targetName}**. Họ sẽ sống sót đêm nay.`
      },
      SAVE_SKIP: {
        title: 'Đã hoàn thành',
        description: '**Không dùng bình cứu**\n\nHành động đã được ghi nhận.'
      },
      POISON: {
        title: 'Đã độc',
        description: targetName =>
          `Bạn đã dùng bình độc để tiêu diệt **${targetName}**. Kết quả sẽ được công bố vào sáng mai.`
      },
      POISON_SKIP: {
        title: 'Đã hoàn thành',
        description: '**Không dùng bình độc**\n\nHành động đã được ghi nhận.'
      }
    },
    HUNTER: {
      SUCCESS: {
        title: 'Đã bắn',
        description: targetName =>
          `Bạn đã bắn **${targetName}**. Kết quả sẽ được công bố khi bạn chết.`
      },
      SKIP: {
        title: 'Đã hoàn thành',
        description: '**Không bắn ai**\n\nHành động đã được ghi nhận.'
      }
    }
  },

  // Game loop messages
  GAME_LOOP: {
    NIGHT_START: {
      title: dayNumber => `Đêm thứ ${dayNumber} đang được bắt đầu`,
      description:
        `_"Đêm đã buông xuống làng mạc yên bình..._\n\n` +
        `Những ánh đèn dần tắt lịm. Tiếng gió rít qua khe cửa.\n` +
        `Dân làng đang chìm vào giấc ngủ, không hay biết rằng...\n\n` +
        `**Bóng tối đang cất giấu những bí mật đen tối.**\n\n` +
        `👁️ _Các vai trò đặc biệt, hãy tỉnh dậy và làm nhiệm vụ của mình..._"`,
      FOOTER: 'Hãy kiểm tra tin nhắn riêng của bạn'
    },
    GUARD_WAKE: {
      description: '_Bảo vệ ơi, hãy tỉnh dậy..._'
    },
    GUARD_ACTION: {
      title: 'Bảo vệ hành động',
      description:
        'Bạn là **Bảo Vệ**. Nhiệm vụ của bạn là bảo vệ người dân làng khỏi bị sói cắn.\n\n' +
        'Chọn một người chơi để bảo vệ khỏi bị sói cắn.',
      ACTION_COMPLETE: {
        description: '_Bảo vệ đã hoàn thành nhiệm vụ, mời đi ngủ..._'
      }
    },
    SEER_WAKE: {
      description: '_Tiên tri ơi, hãy tỉnh dậy..._'
    },
    SEER_ACTION: {
      title: 'Tiên tri hành động',
      description:
        'Bạn là **Tiên Tri**. Nhiệm vụ của bạn là soi người dân làng để tìm ra sói.\n\n' +
        'Chọn một người chơi để soi xem người đó có phải là sói hay không.',
      ACTION_COMPLETE: {
        description: '_Tiên tri đã nhìn thấu sự thật, mời đi ngủ..._'
      }
    },
    SLEEP_WOLF_WAKE: {
      description: '_Sói Gây Mê ơi, hãy tỉnh dậy..._'
    },
    SLEEP_WOLF_ACTION: {
      title: 'Sói gây mê hành động',
      description:
        'Bạn là **Sói Gây Mê**. Nhiệm vụ của bạn là gây mê một người dân làng để họ không thể thực hiện hành động đêm nay.\n\n' +
        'Bạn hãy chọn người để gây mê vào đêm nay, họ sẽ không thể tiết lộ bí mật vào sáng hôm sau.',
      ACTION_COMPLETE: {
        description: '_Sói gây mê đã rải xong làn khói mê, mời đi ngủ..._'
      }
    },
    WOLVES_WAKE: {
      description: '_Đàn sói ơi, hãy tỉnh dậy..._'
    },
    WOLVES_ACTION: {
      title: 'Đàn sói hành động',
      description:
        'Bạn là **Sói**. Nhiệm vụ của bạn là tiêu diệt tất cả dân làng.\n\n' +
        'Bạn và các sói khác sẽ cùng chọn một người để cắn trong đêm nay.',
      ACTION_COMPLETE: {
        description: '_Đàn sói đã chọn xong con mồi, mời đi ngủ..._'
      }
    },
    CURSE_WOLF_WAKE: {
      description: '_Sói Nguyền ơi, hãy tỉnh dậy..._'
    },
    CURSE_WOLF_ACTION: {
      title: 'Sói nguyền hành động',
      description: targetName =>
        `_"Lời nguyền cổ xưa đang chực chờ được thả ra..."_\n\n` +
        `Mục tiêu đêm nay: **${targetName}**\n\n` +
        `Bạn có muốn dùng **lời nguyền độc tố** để biến họ thành Sói?\n` +
        `Nếu đồng ý, họ sẽ **không chết** mà **trở thành đồng loại** của chúng ta.\n\n` +
        `**CHỈ CÓ 1 LẦN DUY NHẤT!** Hãy quyết định thật kỹ.`,
      NO_TARGET: {
        title: 'Không có mục tiêu',
        description: 'Không có mục tiêu đêm nay. Hành động đã được ghi nhận.'
      },
      ACTION_COMPLETE: {
        description: '_Sói nguyền đã quyết định, mời đi ngủ..._'
      }
    },
    WITCH_WAKE: {
      description: '_Phù thủy ơi, hãy tỉnh dậy..._'
    },
    WITCH_SAVE_ACTION: {
      title: 'Phù thủy - Bình cứu',
      description:
        'Bạn là **Phù Thủy**. Bạn có 1 bình cứu có thể cứu người bị sói tấn công.\n\n' +
        'Bạn có muốn cứu người bị tấn công đêm nay không?'
    },
    WITCH_POISON_ACTION: {
      title: 'Phù thủy - Bình độc',
      description:
        'Bạn là **Phù Thủy**. Bạn có 1 bình độc có thể tiêu diệt một người.\n\n' +
        'Chọn người bạn muốn tiêu diệt đêm nay (hoặc bỏ qua).'
    },
    WITCH_ACTION_COMPLETE: {
      description: '_Phù thủy đã hoàn thành nghi lễ, mời đi ngủ..._'
    },
    HUNTER_ACTION: {
      title: 'Thợ săn hành động',
      description:
        'Bạn là **Thợ Săn**. Khi bạn chết, bạn có thể bắn một người để cùng chết.\n\n' +
        'Chọn người bạn muốn bắn khi bạn chết (hoặc bỏ qua).'
    },
    DAY_START: {
      description:
        '**Bình minh lên, ánh sáng trở lại làng mạc...**\n\n' +
        'Nhưng bóng tối đêm qua đã để lại dấu vết.'
    }
  },

  // Role information messages (sent via DM)
  ROLE_INFO: {
    WOLF_DEN: {
      title: 'Hang sói',
      description: (wolves, getRoleInfo) => {
        const wolvesList = wolves
          .map(p => `<@${p.userId}> - **${getRoleInfo(p.role)?.name || p.role}**`)
          .join('\n');
        return (
          `_"Máu nóng sôi trong huyết quản, bản năng săn mồi thức tỉnh..."_\n\n` +
          `**Đàn sói của chúng ta:**\n\n` +
          wolvesList +
          `\n\n**Nhiệm vụ:** Tiêu diệt tất cả dân làng!\n` +
          `**Chiến thuật:** Phối hợp chặt chẽ, ẩn mình khôn ngoan\n\n` +
          `_Làng thuộc về chúng ta. Đêm là của chúng ta._`
        );
      },
      FOOTER: 'Hãy săn mồi thông minh!'
    },
    SEER_CHANNEL: {
      title: 'Tiên tri',
      description:
        'Bạn là **Tiên Tri**. Nhiệm vụ của bạn là soi người dân làng để tìm ra sói.\n\n' +
        'Mỗi đêm, bạn có thể soi một người để biết họ có phải sói không.'
    },
    GUARD_CHANNEL: {
      title: 'Bảo vệ',
      description:
        'Bạn là **Bảo Vệ**. Nhiệm vụ của bạn là bảo vệ người dân làng khỏi sói.\n\n' +
        'Mỗi đêm, bạn có thể bảo vệ một người (không thể bảo vệ cùng người 2 đêm liên tiếp).'
    },
    WITCH_CHANNEL: {
      title: 'Phù thủy',
      description:
        'Bạn là **Phù Thủy**. Bạn có 2 bình:\n' +
        '• **Bình cứu**: Cứu người bị sói tấn công\n' +
        '• **Bình độc**: Tiêu diệt một người\n\n' +
        'Mỗi bình chỉ dùng được 1 lần trong cả game.'
    },
    HUNTER_CHANNEL: {
      title: 'Thợ săn',
      description:
        'Bạn là **Thợ Săn**. Khi bạn chết, bạn có thể bắn một người để cùng chết.\n\n' +
        'Chọn người bạn muốn bắn khi bạn chết (hoặc bỏ qua).'
    },
    SLEEP_WOLF_CHANNEL: {
      title: 'Sói gây mê',
      description:
        'Bạn là **Sói Gây Mê**. Nhiệm vụ của bạn là gây mê một người dân làng để họ không thể thực hiện hành động đêm nay.\n\n' +
        'Mỗi đêm, bạn có thể gây mê một người.'
    },
    CURSE_WOLF_CHANNEL: {
      title: 'Sói nguyền',
      description:
        'Bạn là **Sói Nguyền**. Nhiệm vụ của bạn là nguyền rủa một người dân làng để họ không thể thực hiện hành động đêm nay.\n\n' +
        'Mỗi đêm, bạn có thể nguyền rủa một người.'
    }
  },

  // End game handlers messages
  END_GAME_HANDLERS: {
    RESTART: {
      INVALID_GAME: {
        title: 'Không thể xử lý đối tượng',
        description: 'Trò chơi không hợp lệ hoặc chưa kết thúc. Vui lòng kiểm tra lại.'
      },
      NO_PERMISSION: {
        title: 'Không thể thực hiện hành động',
        description:
          'Chỉ chủ phòng hoặc Quản trị viên mới có thể bắt đầu lại game. Vui lòng kiểm tra lại quyền của bạn.'
      },
      PREPARING: {
        title: 'Hệ thống đang xử lý',
        description: '**Đang lưu trữ luồng trò chơi và chuẩn bị game mới...**\n\n_Vui lòng đợi..._'
      },
      SUCCESS: {
        title: 'Đã hoàn tất dọn dẹp',
        description:
          `Tất cả luồng trò chơi đã được lưu trữ.\n\n` +
          `**Sẵn sàng cho game mới!**\n\n` +
          `Dùng lệnh \`.wwstart\` để tạo phòng chơi mới.`,
        FOOTER: 'Hẹn gặp lại trong trò chơi tiếp theo!'
      },
      ERROR: {
        title: 'Không thể xử lý yêu cầu',
        description: 'Có lỗi xảy ra khi lưu trữ luồng trò chơi. Vui lòng thử lại sau.'
      }
    },
    CLEANUP: {
      INVALID_GAME: {
        title: 'Không thể xử lý đối tượng',
        description: 'Trò chơi không hợp lệ hoặc chưa kết thúc. Vui lòng kiểm tra lại.'
      },
      NO_PERMISSION: {
        title: 'Không thể thực hiện hành động',
        description:
          'Chỉ chủ phòng hoặc Quản trị viên mới có thể lưu trữ luồng trò chơi. Vui lòng kiểm tra lại quyền của bạn.'
      },
      PREPARING: {
        title: 'Hệ thống đang xử lý',
        description: '**Đang lưu trữ luồng trò chơi...**\n\n_Vui lòng đợi..._'
      },
      SUCCESS: {
        title: 'Đã hoàn tất dọn dẹp',
        description:
          `Tất cả luồng trò chơi đã được lưu trữ.\n\n` +
          `Cảm ơn các bạn đã chơi!\n\n` +
          `_Cho đến khi đêm lại buông..._`,
        FOOTER: 'Hẹn gặp lại!'
      },
      ERROR: {
        title: 'Không thể xử lý yêu cầu',
        description: 'Có lỗi xảy ra khi lưu trữ luồng trò chơi. Vui lòng thử lại sau.'
      }
    }
  }
};
