import logger from "../../utils/logger.js";
import * as Sentry from "@sentry/node";
import { EMBED_COLORS } from "../../utils/embeds.js";

export const aliases = ["si", "server", "guildinfo"];

export const data = {
  name: "serverinfo",
  description: "View server info.",
  dm_permission: false,
};

export async function execute(interaction, client) {
  try {
    const guild = interaction.guild;

    await guild.fetch().catch(() => null);

    const createdTimestamp = Math.floor(guild.createdTimestamp / 1000);
    const iconUrl = guild.iconURL({ size: 4096 });
    const bannerUrl = guild.bannerURL({ size: 4096 });
    const splashUrl = guild.splashURL({ size: 4096 });

    const owner = await guild.fetchOwner().catch(() => null);
    const ownerDisplay = owner
      ? `${owner.user.username} (<@${guild.ownerId}>)`
      : `<@${guild.ownerId}>`;

    let generalText = `> **Server Name:** ${guild.name}\n`;
    generalText += `> **Server ID:** \`${guild.id}\`\n`;
    generalText += `> **Owner:** ${ownerDisplay}\n`;
    generalText += `> **Created:** <t:${createdTimestamp}:F> (<t:${createdTimestamp}:R>)\n`;

    if (iconUrl) {
      generalText += `> [**Icon**](${iconUrl})\n`;
    }
    if (bannerUrl) {
      generalText += `> [**Banner**](${bannerUrl})\n`;
    }
    if (splashUrl) {
      generalText += `> [**Splash**](${splashUrl})\n`;
    }

    let statsText = `> **Members:** \`${guild.memberCount}\`\n`;
    statsText += `> **Roles:** \`${guild.roles.cache.size}\`\n`;
    statsText += `> **Channels:** \`${guild.channels.cache.size}\`\n`;
    statsText += `> **Emojis:** \`${guild.emojis.cache.size}\`\n`;

    let boostText = `> **Boost Level:** \`Level ${guild.premiumTier}\`\n`;
    boostText += `> **Boost Count:** \`${guild.premiumSubscriptionCount || 0}\` boosts\n`;

    const contentText =
      `### Server Information\n\n` +
      `**General**\n${generalText}\n` +
      `**Statistics**\n${statsText}\n` +
      `**Boost Status**\n${boostText}`;

    const containerComponents = [
      iconUrl
        ? {
            type: 9,
            components: [{ type: 10, content: contentText }],
            accessory: { type: 11, media: { url: iconUrl } },
          }
        : {
            type: 10,
            content: contentText,
          },
    ];

    if (bannerUrl) {
      containerComponents.push({
        type: 12,
        items: [{ media: { url: bannerUrl } }],
      });
    }

    return interaction.reply({
      flags: 32768,
      components: [
        {
          type: 17,
          accent_color: EMBED_COLORS.WHITE,
          components: containerComponents,
        },
      ],
    });
  } catch (err) {
    logger.error("Error in ServerInfo command handler:", err);
    Sentry.captureException(err);
  }
}
