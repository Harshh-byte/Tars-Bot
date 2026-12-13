import { Events } from "discord.js";
import logger from "../utils/logger.js";
import * as Sentry from "@sentry/node";
import { deleteServerData } from "../services/database.js";
import { EMOJIS } from "../utils/emojis.js";

export const name = Events.GuildDelete;

export async function execute(guild, client) {
  try {
    const isServerDeleted = guild.available === false;
    const titleText = isServerDeleted ? "Server Deleted" : "Server Removed";

    if (guild.id) {
      deleteServerData(guild.id).catch((err) => {
        logger.warn(`Failed to clean up database for server ${guild.id}:`, err);
      });
    }

    if (process.env.OWNER_ID) {
      try {
        const owner = await client.users.fetch(process.env.OWNER_ID);
        const memberCount = guild.memberCount || 0;
        const guildIcon = guild.iconURL?.({ dynamic: true, size: 512 }) || null;
        const guildOwner = await guild.fetchOwner?.().catch(() => null);
        const totalGuilds = client.guilds.cache.size;

        const ownerName =
          guildOwner?.user?.tag || guildOwner?.user?.username || "Unknown";

        const bodyText =
          `### ${EMOJIS.Exit} ${titleText}\n` +
          `**${guild.name}**\n\n` +
          `> • **Members:** \`${memberCount.toLocaleString()}\`\n` +
          `> • **Owner:** \`${ownerName}\`\n` +
          `> • **Servers:** \`${totalGuilds}\`\n\n` +
          `-# ${totalGuilds} Servers Remaining • ID: ${guild.id}`;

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
