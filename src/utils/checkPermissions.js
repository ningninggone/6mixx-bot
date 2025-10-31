import { PermissionsBitField } from 'discord.js';

export const isMessagesManager = (message) => {
  return message.member.permissions.has(
    PermissionsBitField.Flags.ManageMessages
  );
};

export const isChannelsManager = (message) => {
  return message.member.permissions.has(
    PermissionsBitField.Flags.ManageChannels
  );
};

export const isModerationManager = (message) => {
  return message.member.permissions.has(
    PermissionsBitField.Flags.ModerateMembers
  );
};

export const isMembersManager = (message) => {
  return message.member.permissions.has(
    PermissionsBitField.Flags.ManageMembers
  );
};

// Kick thành viên
export const hasKickMembersPermission = (member) => {
  return member.permissions.has(PermissionsBitField.Flags.KickMembers);
};

// Ban thành viên (cấm vĩnh viễn)
export const hasBanMembersPermission = (member) => {
  return member.permissions.has(PermissionsBitField.Flags.BanMembers);
};

// Timeout (mute tạm thời)
export const hasModerateMembersPermission = (member) => {
  return member.permissions.has(PermissionsBitField.Flags.ModerateMembers);
};

// Đổi nickname của chính mình (thường ai cũng có, trừ khi bị hạn chế)
export const hasChangeNicknamePermission = (member) => {
  return member.permissions.has(PermissionsBitField.Flags.ChangeNickname);
};

// Đổi nickname của người khác
export const hasManageNicknamesPermission = (member) => {
  return member.permissions.has(PermissionsBitField.Flags.ManageNicknames);
};

// Tắt nghe (Deafen) thành viên trong voice
export const hasDeafenMembersPermission = (member) => {
  return member.permissions.has(PermissionsBitField.Flags.DeafenMembers);
};

// Tắt mic (Mute) thành viên trong voice
export const hasMuteMembersPermission = (member) => {
  return member.permissions.has(PermissionsBitField.Flags.MuteMembers);
};

// Di chuyển thành viên giữa các voice channel
export const hasMoveMembersPermission = (member) => {
  return member.permissions.has(PermissionsBitField.Flags.MoveMembers);
};

// Xem kênh
export const hasViewChannelPermission = (member) => {
  return member.permissions.has(PermissionsBitField.Flags.ViewChannel);
};

// Gửi tin nhắn trong text channel
export const hasSendMessagesPermission = (member) => {
  return member.permissions.has(PermissionsBitField.Flags.SendMessages);
};

// Gửi tin nhắn trong threads
export const hasSendMessagesInThreadsPermission = (member) => {
  return member.permissions.has(
    PermissionsBitField.Flags.SendMessagesInThreads
  );
};

// Tạo public threads
export const hasCreatePublicThreadsPermission = (member) => {
  return member.permissions.has(PermissionsBitField.Flags.CreatePublicThreads);
};

// Tạo private threads
export const hasCreatePrivateThreadsPermission = (member) => {
  return member.permissions.has(PermissionsBitField.Flags.CreatePrivateThreads);
};

// Gửi tin nhắn TTS
export const hasSendTTSMessagesPermission = (member) => {
  return member.permissions.has(PermissionsBitField.Flags.SendTTSMessages);
};

// Xóa, ghim tin nhắn của người khác
export const hasManageMessagesPermission = (member) => {
  return member.permissions.has(PermissionsBitField.Flags.ManageMessages);
};

// Xem lịch sử tin nhắn
export const hasReadMessageHistoryPermission = (member) => {
  return member.permissions.has(PermissionsBitField.Flags.ReadMessageHistory);
};

// Ping @everyone hoặc @here
export const hasMentionEveryonePermission = (member) => {
  return member.permissions.has(PermissionsBitField.Flags.MentionEveryone);
};

// Dùng emoji từ server khác
export const hasUseExternalEmojisPermission = (member) => {
  return member.permissions.has(PermissionsBitField.Flags.UseExternalEmojis);
};

// Dùng sticker từ server khác
export const hasUseExternalStickersPermission = (member) => {
  return member.permissions.has(PermissionsBitField.Flags.UseExternalStickers);
};

// Thêm reaction vào tin nhắn
export const hasAddReactionsPermission = (member) => {
  return member.permissions.has(PermissionsBitField.Flags.AddReactions);
};

// Quản lý threads (đóng, xóa...)
export const hasManageThreadsPermission = (member) => {
  return member.permissions.has(PermissionsBitField.Flags.ManageThreads);
};

// Quản trị viên
export const hasAdministratorPermission = (member) => {
  return member.permissions.has(PermissionsBitField.Flags.Administrator);
};
