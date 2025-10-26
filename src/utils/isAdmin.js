import { PermissionsBitField } from 'discord.js';

export const isAdmin = (message) => {
  return message.member.permissions.has(
    PermissionsBitField.Flags.Administrator
  );
};
