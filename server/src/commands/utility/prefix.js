import { PermissionFlagsBits } from "discord.js";
import logger from "../../utils/logger.js";
import * as Sentry from "@sentry/node";
import { EMBED_COLORS } from "../../utils/embeds.js";
import { updateServerSettings } from "../../services/database.js";
import { EMOJIS } from "../../utils/emojis.js";

export const data = {
  name: "prefix",
  description: "View or change prefix.",
  dm_permission: false,
  options: [
    {
      type: 1,
      name: "set",
      description: "Set a new prefix.",
      options: [
        {
          name: "prefix",
          description: "New prefix.",
          type: 3,
          required: true,
        },
      ],
    },
    {
      type: 1,
      name: "view",
      description: "View server prefix.",
    },
  ],
};

export async function execute(interaction, client) {
  try {
    const serverId = interaction.guild?.id || "DM";
    let subcommand = null;
    try {
      subcommand = interaction.options?.getSubcommand(false);
    } catch {}

    const rawInput =
      interaction.options?.getString("prefix") ||
      interaction.options?.getString("getString") ||
      "";

    let newPrefix = "";
    if (subcommand === "set") {
      newPrefix = rawInput.trim();
    } else if (rawInput.trim().toLowerCase().startsWith("set ")) {
      newPrefix = rawInput.trim().slice(4).trim();
    } else if (rawInput.trim().toLowerCase() === "set") {
      newPrefix = "";
    } else {
      newPrefix = rawInput.trim();
    }

    if (!newPrefix) {
      const currentPrefix = client.prefixCache?.get(serverId) || ".";
      return interaction.reply({
        flags: 32768,
        components: [
          {
            type: 17,
            accent_color: EMBED_COLORS.WHITE,
            components: [
              {
                type: 10,
                content: `${EMOJIS.Prefix} Server prefix is \`${currentPrefix}\``,
              },
            ],
          },
        ],
      });
    }

    if (
      interaction.member?.permissions &&
      !interaction.member.permissions.has(PermissionFlagsBits.ManageGuild) &&
      !interaction.member.permissions.has(PermissionFlagsBits.Administrator) &&
      interaction.user.id !== process.env.OWNER_ID
    ) {
      return interaction.reply({
        flags: 32832,
        components: [
          {
            type: 17,
            accent_color: EMBED_COLORS.ERROR,
            components: [
              {
                type: 10,
                content: `### ${EMOJIS.Failed} Permission Denied\nYou need the \`Manage Server\` permission to change the bot prefix.`,
              },
            ],
          },
        ],
      });
    }

    const cleanedPrefix = newPrefix.trim();
    if (cleanedPrefix.length > 5) {
      return interaction.reply({
        flags: 32832,
        components: [
          {
            type: 17,
            accent_color: EMBED_COLORS.ERROR,
            components: [
              {
                type: 10,
                content: `### ${EMOJIS.Failed} Invalid Prefix\nPrefix cannot be longer than 5 characters.`,
              },
            ],
          },
        ],
      });
    }

    if (!client.prefixCache) client.prefixCache = new Map();
    client.prefixCache.set(serverId, cleanedPrefix);

    if (serverId !== "DM") {
      await updateServerSettings(serverId, "prefix", cleanedPrefix).catch(
        (err) => {
          logger.error("Failed to save prefix to database:", err);
        },
      );
    }

    await interaction.reply({
      flags: 32768,
      components: [
        {
          type: 17,
          accent_color: EMBED_COLORS.WHITE,
          components: [
            {
              type: 10,
              content: `${EMOJIS.Prefix} Server prefix changed to \`${cleanedPrefix}\``,
            },
          ],
        },
      ],
    });
  } catch (err) {
    logger.error("Error in Prefix command handler:", err);
    Sentry.captureException(err);
  }
}
