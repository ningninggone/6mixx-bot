export const getMemberById = (id, message) => {
  return (
    message.guild.members.cache.get(id) ||
    message.guild.members.fetch(id).catch(() => null)
  );
};
