import { PermissionsBitField } from 'discord.js';

export const isAdministrator = (message) => {
  return message.member.permissions.has(
    PermissionsBitField.Flags.Administrator
  );
};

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
