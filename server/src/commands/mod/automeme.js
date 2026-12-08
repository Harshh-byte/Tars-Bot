import { PermissionFlagsBits, ChannelType, MessageFlags } from "discord.js";
import logger from "../../utils/logger.js";
import * as Sentry from "@sentry/node";
import {
  saveAutoMemeConfig,
  deleteAutoMemeConfig,
  getAutoMemeConfig,
} from "../../services/database.js";
import { EMBED_COLORS } from "../../utils/embeds.js";
import { EMOJIS } from "../../utils/emojis.js";

export const data = {
  name: "automeme",
  description: "Schedule automated memes.",
  dm_permission: false,
  options: [
    {
      name: "interval",
      description: "Interval between memes or off.",
      type: 3,
      required: true,
      choices: [
        { name: "Hourly", value: "hourly" },
        { name: "Quarterly", value: "quarterly" },
        { name: "Daily", value: "daily" },
        { name: "Disable", value: "off" },
      ],
    },
  ],
};

const INTERVAL_HOURS_MAP = {
  hourly: 1,
  quarterly: 6,
  daily: 24,
};

const INTERVAL_LABELS = {
  hourly: "1 hour",
  quarterly: "6 hours",
  daily: "24 hours",
};

function buildCard(content, accentColor, ephemeral = false) {
  return {
    flags: ephemeral ? 32832 : 32768,
    components: [
      {
        type: 17,
        accent_color: accentColor,
        components: [
          {
            type: 10,
            content,
          },
        ],
      },
    ],
  };
}

export async function execute(interaction, client) {
  try {
    const guild = interaction.guild;
    const member = interaction.member;
    const isOwner = interaction.user.id === process.env.OWNER_ID;
    const hasPerms =
      isOwner || member?.permissions?.has(PermissionFlagsBits.Administrator);

    if (!hasPerms) {
      return interaction.reply
        ? interaction.reply(
            buildCard(
              "You need the `Manage Channels` or `Administrator` permission to configure AutoMeme.",
              EMBED_COLORS.ERROR,
              true,
            ),
          )
        : null;
    }

    const rawString =
      interaction.options?.getString?.("interval") ||
      interaction.options?.getString?.() ||
      "";

    let intervalInput = null;
    if (rawString) {
      const lower = rawString.toLowerCase().trim();
      const firstWord = lower.split(/\s+/)[0];

      if (["off", "stop", "disable"].some((kw) => lower.includes(kw))) {
        intervalInput = "off";
      } else if (
        firstWord.includes("daily") ||
        firstWord.includes("24h") ||
        firstWord.includes("day")
      ) {
        intervalInput = "daily";
      } else if (
        firstWord.includes("quarterly") ||
        firstWord.includes("6h") ||
        firstWord.includes("quarter")
      ) {
        intervalInput = "quarterly";
      } else if (
        firstWord.includes("hourly") ||
        firstWord.includes("1h") ||
        firstWord.includes("hour")
      ) {
        intervalInput = "hourly";
      } else if (lower.includes("daily") || lower.includes("24h")) {
        intervalInput = "daily";
      } else if (lower.includes("quarterly") || lower.includes("6h")) {
        intervalInput = "quarterly";
      } else if (lower.includes("hourly") || lower.includes("1h")) {
        intervalInput = "hourly";
      }
    }

    if (!intervalInput) {
      const usageMsg = "Please specify an interval!";
      return interaction.reply
        ? interaction.reply({ content: usageMsg })
        : null;
    }

    if (intervalInput === "off") {
      const existingConfig = await getAutoMemeConfig(guild.id);
      if (!existingConfig || !existingConfig.enabled) {
        return interaction.reply
          ? interaction.reply(
              buildCard(
                `### ${EMOJIS.Warning} AutoMeme Not Active\n-# Automated memes are not enabled for the server.`,
                EMBED_COLORS.WARNING,
                true,
              ),
            )
          : null;
      }

      await deleteAutoMemeConfig(guild.id);
      return interaction.reply
        ? interaction.reply(
            buildCard(
              `### ${EMOJIS.Failed} AutoMeme Disabled\n-# Automated memes has been turned off for the server.`,
              EMBED_COLORS.ERROR,
            ),
          )
        : null;
    }

    const hours = INTERVAL_HOURS_MAP[intervalInput];
    const targetChannel = interaction.channel;

    if (!targetChannel || targetChannel.type !== ChannelType.GuildText) {
      return interaction.reply
        ? interaction.reply({
            content: "Please select a text channel!",
            flags: MessageFlags.Ephemeral,
          })
        : null;
    }

    const botMember = guild?.members?.me;
    if (botMember && targetChannel.permissionsFor) {
      const perms = targetChannel.permissionsFor(botMember);
      const missing = [];
      if (!perms.has(PermissionFlagsBits.ViewChannel))
        missing.push("`View Channel`");
      if (!perms.has(PermissionFlagsBits.SendMessages))
        missing.push("`Send Messages`");
      if (!perms.has(PermissionFlagsBits.EmbedLinks))
        missing.push("`Embed Links`");

      if (missing.length > 0) {
        return interaction.reply
          ? interaction.reply(
              buildCard(
                `${EMOJIS.Failed} I don't have permission to post in ${targetChannel}! Missing permissions: ${missing.join(", ")}.`,
                EMBED_COLORS.ERROR,
                true,
              ),
            )
          : null;
      }
    }

    const now = Date.now();
    const nextPostAt = now + hours * 3600 * 1000;

    await saveAutoMemeConfig(guild.id, {
      enabled: true,
      channelId: targetChannel.id,
      intervalHours: hours,
      intervalInput,
      nextPostAt,
      configuredBy: interaction.user.id,
    });

    return interaction.reply
      ? interaction.reply(
          buildCard(
            `### AutoMeme Enabled!\n${client.user.displayName} will now post memes every *${INTERVAL_LABELS[intervalInput]}*.\n\n**${EMOJIS.Timer} Next Meme Scheduled**\n<t:${Math.floor(nextPostAt / 1000)}:R>`,
            EMBED_COLORS.SUCCESS,
          ),
        )
      : null;
  } catch (err) {
    logger.error("Error in AutoMeme command execution:", err);
    Sentry.captureException(err);
    const errRes = {
      content: "An error occurred while configuring AutoMeme.",
      flags: MessageFlags.Ephemeral,
    };
    return interaction.reply ? interaction.reply(errRes) : null;
  }
}
