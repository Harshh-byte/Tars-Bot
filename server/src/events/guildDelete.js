import { Events } from "discord.js";
import logger from "../utils/logger.js";
import * as Sentry from "@sentry/node";
import { deleteServerData } from "../services/database.js";
import { EMOJIS } from "../utils/emojis.js";

export const name = Events.GuildDelete;

export async function execute(guild, client) {
  try {
    const isServerDeleted = guild.available === false;
    const titleText = isServerDeleted ? "Deleted" : "Removed";

    if (guild.id) {
      deleteServerData(guild.id).catch((err) => {
        logger.warn(`Failed to clean up database for server ${guild.id}:`, err);
      });
    }

    if (process.env.OWNER_ID) {
      try {
        const owner = await client.users.fetch(process.env.OWNER_ID);
        const memberCount = guild.memberCount || 0;
        const guildIcon =
          guild.iconURL?.({ dynamic: true, size: 4096 }) || null;
        const guildOwner = await guild.fetchOwner?.().catch(() => null);
        const ownerUser =
          guildOwner?.user ||
          (guild.ownerId
            ? await client.users.fetch(guild.ownerId).catch(() => null)
            : null);
        const totalGuilds = client.guilds.cache.size;

        const ownerName = ownerUser?.tag || ownerUser?.username || "Unknown";
        const ownerDisplay = guild.ownerId
          ? `<@${guild.ownerId}>`
          : `\`${ownerName}\``;

        const bodyText =
          `### ${EMOJIS.Exit} ${titleText}: ${guild.name}\n` +
          `> • **ID:** \`${guild.id}\`\n` +
          `> • **Members:** \`${memberCount.toLocaleString()}\`\n` +
          `> • **Owner:** ${ownerDisplay}\n\n` +
          `-# Servers Left: ${totalGuilds}`;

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
                accent_color: 0xed4245,
                components: cardComponents,
              },
            ],
          })
          .catch((err) => {
            logger.warn("Failed to send leave DM to owner:", err);
          });
      } catch (err) {
        logger.warn("Could not send leave notification to bot owner DM:", err);
      }
    }
  } catch (err) {
    logger.error(`Error in GuildDelete event for ${guild?.id}:`, err);
    Sentry.captureException(err);
  }
}
