import { createConfessionEmbed, createPublishedConfessionEmbed } from './createConfessionEmbed.js';
import { createApprovalButtons, createInfoButtons } from './buttonFactories.js';
import { getContentPreview } from './getContentPreview.js';
import { CONFESSION_STATUS } from '../constants.js';

/**
 * Update message trong approval channel
 * @param {Object} guild - Discord guild object
 * @param {Object} confession - Confession object
 * @param {Object} embed - Optional custom embed (nếu không có sẽ tạo mới)
 * @param {ActionRowBuilder|null} buttons - Optional custom buttons (nếu không có sẽ tạo mới)
 * @returns {Promise<boolean>} True nếu update thành công, false nếu không
 */
export async function updateApprovalChannelMessage(
  guild,
  confession,
  embed = null,
  buttons = null
) {
  try {
    if (
      !confession.approvalChannelId ||
      !confession.approvalMessageId
    ) {
      return false;
    }

    const approvalChannel = await guild.channels
      .fetch(confession.approvalChannelId)
      .catch(() => null);
    if (!approvalChannel) {
      return false;
    }

    const approvalMessage = await approvalChannel.messages
      .fetch(confession.approvalMessageId)
      .catch(() => null);
    if (!approvalMessage) {
      return false;
    }

    // Tạo embed nếu chưa có
    const updatedEmbed = embed || createConfessionEmbed(confession, true);

    // Tạo buttons nếu chưa có
    const buttonsRow = buttons || createApprovalButtons(confession.confessionId);

    // Update message
    await approvalMessage.edit({
      embeds: [updatedEmbed],
      components: buttonsRow ? [buttonsRow] : [],
    });

    return true;
  } catch (error) {
    console.error('❌ Lỗi update approval channel message:', error);
    return false;
  }
}

/**
 * Update cfsinfo message trong channel hiện tại
 * @param {Object} message - Discord message object (cfsinfo message)
 * @param {Object} confession - Confession object
 * @returns {Promise<boolean>} True nếu update thành công, false nếu không
 */
export async function updateCfsInfoMessage(message, confession) {
  try {
    if (!message) {
      return false;
    }

    // Check xem message có phải từ cfsinfo không (có buttons với cfs_info_ prefix)
    const messageComponents = message.components;
    const isInfoMessage = messageComponents.some((row) =>
      row.components.some((btn) => btn.customId?.startsWith('cfs_info_'))
    );

    if (!isInfoMessage) {
      return false;
    }

    // Tạo embed mới
    const updatedEmbed = createConfessionEmbed(confession, true);

    // Tạo buttons theo status
    const buttonsRow = createInfoButtons(confession.status, confession.confessionId);

    // Update message
    await message.edit({
      embeds: [updatedEmbed],
      components: buttonsRow ? [buttonsRow] : [],
    });

    return true;
  } catch (error) {
    console.error('❌ Lỗi update cfsinfo message:', error);
    return false;
  }
}

/**
 * Update thread message cho approved confessions
 * @param {Object} guild - Discord guild object
 * @param {Object} confession - Confession object
 * @returns {Promise<boolean>} True nếu update thành công, false nếu không
 */
export async function updateThreadMessage(guild, confession) {
  try {
    if (
      confession.status !== CONFESSION_STATUS.APPROVED ||
      !confession.threadId ||
      !confession.threadMessageId
    ) {
      return false;
    }

    const thread = await guild.channels
      .fetch(confession.threadId)
      .catch(() => null);
    if (!thread) {
      return false;
    }

    const threadMessage = await thread.messages
      .fetch(confession.threadMessageId)
      .catch(() => null);
    if (!threadMessage) {
      return false;
    }

    // Tạo published embed (không có status field)
    const publishedEmbed = createPublishedConfessionEmbed(confession);

    // Update content của thread (dùng title làm tiêu đề bài đăng)
    // Nếu không có title, dùng preview của content
    const threadContent =
      confession.title || getContentPreview(confession.content, 15);

    await threadMessage.edit({
      content: threadContent,
      embeds: [publishedEmbed],
    });

    return true;
  } catch (error) {
    console.error('❌ Lỗi update thread message:', error);
    return false;
  }
}

/**
 * Update tất cả messages liên quan đến confession (approval, cfsinfo, thread)
 * @param {Object} guild - Discord guild object
 * @param {Object} confession - Confession object
 * @param {Object|null} message - Optional cfsinfo message object
 * @returns {Promise<Object>} Object với kết quả update: { approval, cfsinfo, thread }
 */
export async function updateAllConfessionMessages(guild, confession, message = null) {
  const results = {
    approval: false,
    cfsinfo: false,
    thread: false,
  };

  // Update approval message nếu đang pending
  if (confession.status === CONFESSION_STATUS.PENDING) {
    results.approval = await updateApprovalChannelMessage(
      guild,
      confession
    );
  }

  // Update cfsinfo message nếu có
  if (message) {
    results.cfsinfo = await updateCfsInfoMessage(message, confession);
  }

  // Update thread message nếu đã approved
  if (confession.status === CONFESSION_STATUS.APPROVED) {
    results.thread = await updateThreadMessage(guild, confession);
  }

  return results;
}

/**
 * Delete thread của confession
 * @param {Object} guild - Discord guild object
 * @param {string} threadId - Thread ID
 * @returns {Promise<boolean>} True nếu delete thành công
 */
export async function deleteConfessionThread(guild, threadId) {
  try {
    if (!threadId) {
      return false;
    }

    const thread = await guild.channels.fetch(threadId).catch(() => null);
    if (!thread) {
      return false;
    }

    await thread.delete('Confession đã bị xóa bởi admin').catch(() => {});
    return true;
  } catch (error) {
    console.error('❌ Lỗi xóa thread:', error);
    return false;
  }
}

/**
 * Delete approval channel message
 * @param {Object} guild - Discord guild object
 * @param {string} approvalChannelId - Approval channel ID
 * @param {string} messageId - Message ID
 * @returns {Promise<boolean>} True nếu delete thành công
 */
export async function deleteApprovalMessage(
  guild,
  approvalChannelId,
  messageId
) {
  try {
    if (!approvalChannelId || !messageId) {
      return false;
    }

    const approvalChannel = await guild.channels
      .fetch(approvalChannelId)
      .catch(() => null);
    if (!approvalChannel) {
      return false;
    }

    const approvalMessage = await approvalChannel.messages
      .fetch(messageId)
      .catch(() => null);
    if (!approvalMessage) {
      return false;
    }

    await approvalMessage.delete().catch(() => {});
    return true;
  } catch (error) {
    console.error('❌ Lỗi xóa approval message:', error);
    return false;
  }
}

/**
 * Find và delete cfsinfo message trong channel
 * @param {Object} channel - Discord channel object
 * @param {number} confessionId - Confession ID
 * @returns {Promise<boolean>} True nếu delete thành công
 */
export async function deleteCfsInfoMessage(channel, confessionId) {
  try {
    if (!channel || !confessionId) {
      return false;
    }

    // Tìm message gần nhất có chứa confession embed với confessionId này
    const messages = await channel.messages
      .fetch({ limit: 50 })
      .catch(() => null);
    if (!messages) {
      return false;
    }

    const infoMessage = messages.find((msg) => {
      if (!msg.embeds || msg.embeds.length === 0) return false;
      const embed = msg.embeds[0];
      return (
        embed.title &&
        embed.title.includes(`Confession #${confessionId}`) &&
        msg.components &&
        msg.components.some((row) =>
          row.components.some((btn) =>
            btn.customId?.startsWith('cfs_info_')
          )
        )
      );
    });

    if (infoMessage) {
      await infoMessage.delete().catch(() => {});
      return true;
    }

    return false;
  } catch (error) {
    console.error('❌ Lỗi xóa cfsinfo message:', error);
    return false;
  }
}

