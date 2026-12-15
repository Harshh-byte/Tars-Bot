import { Events, ChannelType, PermissionFlagsBits } from "discord.js";
import { createWelcomePayload } from "../utils/welcomeMessage.js";
import logger from "../utils/logger.js";
import * as Sentry from "@sentry/node";
import { EMOJIS } from "../utils/emojis.js";
import { ensureServerDoc } from "../services/database.js";

export const name = Events.GuildCreate;

export async function execute(guild, client) {
  try {
    ensureServerDoc(guild.id).catch((err) => {
      logger.warn(`Failed to ensure server doc for ${guild.id}:`, err);
    });
    let targetChannel = null;

    if (guild.systemChannelId && guild.channels?.cache) {
      const systemChan = guild.channels.cache.get(guild.systemChannelId);
      if (
        systemChan &&
        systemChan.type === ChannelType.GuildText &&
        guild.members?.me
          ?.permissionsIn(systemChan)
          ?.has(PermissionFlagsBits.SendMessages)
      ) {
        targetChannel = systemChan;
      }
    }

    if (!targetChannel && guild.channels?.cache) {
      targetChannel = guild.channels.cache.find(
        (channel) =>
          channel.type === ChannelType.GuildText &&
          guild.members?.me
            ?.permissionsIn(channel)
            ?.has(PermissionFlagsBits.SendMessages),
      );
    }

    if (targetChannel) {
      const payload = createWelcomePayload(guild, client);
      await targetChannel.send(payload).catch((err) => {
        logger.error(
          `Could not send welcome payload to channel ${targetChannel.id}:`,
          err,
        );
      });
    }

    const botName = client.user?.displayName || client.user?.username;

    if (process.env.OWNER_ID) {
      try {
        const owner = await client.users.fetch(process.env.OWNER_ID);
        const memberCount = guild.memberCount || 0;
        const guildIcon = guild.iconURL({ dynamic: true, size: 4096 });
        const guildOwner = await guild.fetchOwner().catch(() => null);
        const totalGuilds = client.guilds.cache.size;

        const ownerName =
          guildOwner?.user?.tag || guildOwner?.user?.username || "Unknown";
        const ownerDisplay = guild.ownerId
          ? `<@${guild.ownerId}>`
          : `\`${ownerName}\``;

        const bodyText =
          `### ${EMOJIS.Enter} Joined: ${guild.name}\n` +
          `> • **ID:** \`${guild.id}\`\n` +
          `> • **Members:** \`${memberCount.toLocaleString()}\`\n` +
          `> • **Owner:** ${ownerDisplay}\n\n` +
          `-# Servers Joined: #${totalGuilds}`;

        const cardComponents = guildIcon
          ? [
              {
                type: 9,
                components: [{ type: 10, content: bodyText }],
                accessory: {
                  type: 11,
                  media: { url: guildIcon },
                },
              },
            ]
          : [{ type: 10, content: bodyText }];

        await owner
          .send({
            flags: 32768,
            components: [
              {
                type: 17,
                accent_color: 0x2ecc71,
                components: cardComponents,
              },
            ],
          })
          .catch((err) => {
            logger.warn("Failed to send join DM to owner:", err);
          });
      } catch (err) {
        logger.warn("Could not send join notification to bot owner DM:", err);
      }
    }
  } catch (err) {
    logger.error(`Error in GuildCreate event for ${guild.id}:`, err);
    Sentry.captureException(err);
  }
}
