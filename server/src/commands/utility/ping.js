export const data = {
  name: "ping",
  description: "Check bot latency.",
  dm_permission: false,
};

export async function execute(interaction, client) {
  const createdTs =
    interaction.createdTimestamp ??
    interaction.message?.createdTimestamp ??
    Date.now();
  const gatewayLatency = Math.max(0, Date.now() - createdTs);
  let totalSeconds = Math.floor((client.uptime || 0) / 1000);
  const days = Math.floor(totalSeconds / 86400);
  totalSeconds %= 86400;
  const hours = Math.floor(totalSeconds / 3600);
  totalSeconds %= 3600;
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  const uptimeString = `${days}d ${hours}h ${minutes}m ${seconds}s`;

  return interaction.reply({
    content: `🏓 **Pong!**\nGateway latency is \`${gatewayLatency}ms\` and my uptime is \`${uptimeString}\`.`,
  });
}
