import { PermissionFlagsBits } from "discord.js";
import { EMBED_COLORS } from "../../utils/embeds.js";
import { EMOJIS } from "../../utils/emojis.js";
import logger from "../../utils/logger.js";

export const data = {
  name: "purge",
  description: "Purge messages.",
  dm_permission: false,
  default_member_permissions: PermissionFlagsBits.ManageMessages.toString(),
  options: [
    {
      type: 1,
      name: "any",
      description: "Purge any messages.",
      options: [
        {
          name: "count",
          description: "Number of messages (up to 1000).",
          type: 4,
          required: true,
          min_value: 1,
          max_value: 1000,
        },
      ],
    },
    {
      type: 1,
      name: "user",
      description: "Purge messages from user.",
      options: [
        {
          name: "user",
          description: "Target user.",
          type: 6,
          required: true,
        },
        {
          name: "count",
          description: "Number of messages (up to 1000).",
          type: 4,
          required: true,
          min_value: 1,
          max_value: 1000,
        },
      ],
    },
    {
      type: 1,
      name: "bots",
      description: "Purge messages from bots.",
      options: [
        {
          name: "count",
          description: "Number of messages (up to 1000).",
          type: 4,
          required: true,
          min_value: 1,
          max_value: 1000,
        },
      ],
    },
  ],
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

async function sendResponse(interaction, payload, autoDeleteMs = 0) {
  try {
    let sent = null;
    if (interaction.channel?.send) {
      sent = await interaction.channel.send(payload);
    } else if (interaction.deferred || interaction.replied) {
      sent = await interaction.editReply(payload);
    } else if (typeof interaction.reply === "function") {
      sent = await interaction.reply(payload);
    }

    if (autoDeleteMs > 0 && sent && typeof sent.delete === "function") {
      setTimeout(() => sent.delete().catch(() => {}), autoDeleteMs);
    }
    return sent;
  } catch (err) {
    logger.warn("Payload failed in purge, trying channel.send fallback:", err);
    try {
      let sent = null;
      if (interaction.channel?.send) {
        sent = await interaction.channel.send(payload);
      }
      if (autoDeleteMs > 0 && sent && typeof sent.delete === "function") {
        setTimeout(() => sent.delete().catch(() => {}), autoDeleteMs);
      }
      return sent;
    } catch {}
  }
}

export async function execute(interaction, client) {
  const memberPermissions = interaction.member?.permissions;
  const isOwner = interaction.user.id === process.env.OWNER_ID;
  const isSlash =
    typeof interaction.isChatInputCommand === "function" &&
    interaction.isChatInputCommand();

  if (
    !isOwner &&
    memberPermissions &&
    !memberPermissions.has(PermissionFlagsBits.ManageMessages) &&
    !memberPermissions.has(PermissionFlagsBits.Administrator)
  ) {
    return sendResponse(
      interaction,
      buildCard(
        "You need the `Manage Messages` permission to use this command.",
        EMBED_COLORS.ERROR,
        isSlash,
      ),
      isSlash ? 0 : 5000,
    );
  }

  const botMember = interaction.guild?.members?.me;
  if (botMember && interaction.channel.permissionsFor) {
    const perms = interaction.channel.permissionsFor(botMember);
    const missing = [];
    if (!perms.has(PermissionFlagsBits.ViewChannel))
      missing.push("`View Channel`");
    if (!perms.has(PermissionFlagsBits.ManageMessages))
      missing.push("`Manage Messages`");
    if (!perms.has(PermissionFlagsBits.ReadMessageHistory))
      missing.push("`Read Message History`");

    if (missing.length > 0) {
      return sendResponse(
        interaction,
        buildCard(
          `${EMOJIS.Failed} I don't have permission to purge messages in ${interaction.channel}! Missing permissions: ${missing.join(", ")}.`,
          EMBED_COLORS.ERROR,
          isSlash,
        ),
        isSlash ? 0 : 5000,
      );
    }
  }

  let count = null;
  let targetUser = null;
  let filterType = "any";

  const triggerMsg =
    interaction.message || (interaction.content ? interaction : null);

  if (isSlash) {
    if (typeof interaction.options?.getSubcommand === "function") {
      try {
        const sub = interaction.options.getSubcommand(false);
        if (sub) filterType = sub;
      } catch {}
    }

    if (typeof interaction.options?.getInteger === "function") {
      const rawCount = interaction.options.getInteger("count");
      if (rawCount) count = rawCount;
    }

    if (typeof interaction.options?.getUser === "function") {
      targetUser = interaction.options.getUser("user");
    }
  } else {
    const rawContent = triggerMsg?.content || interaction.content || "";
    const args = rawContent.trim().split(/\s+/).slice(1);

    if (interaction.mentions?.users?.size > 0) {
      targetUser = interaction.mentions.users.first();
      filterType = "user";
    }

    for (const arg of args) {
      const parsedNum = parseInt(arg, 10);
      if (!isNaN(parsedNum) && parsedNum > 0) {
        count = Math.min(parsedNum, 1000);
      } else if (["bot", "bots"].includes(arg.toLowerCase())) {
        filterType = "bot";
      } else if (["user", "users"].includes(arg.toLowerCase())) {
        filterType = "user";
      } else if (["any", "all"].includes(arg.toLowerCase())) {
        filterType = "any";
      }
    }
  }

  if (!count || count < 1) {
    if (!isSlash && triggerMsg && typeof triggerMsg.delete === "function") {
      triggerMsg.delete().catch(() => {});
    }

    return sendResponse(
      interaction,
      buildCard(
        `${EMOJIS.Warning} Please specify the number of messages to purge.`,
        EMBED_COLORS.WARNING,
        isSlash,
      ),
      isSlash ? 0 : 5000,
    );
  }
  count = Math.min(count, 1000);

  if (targetUser && filterType === "any") {
    filterType = "user";
  }

  if (isSlash && interaction.deferReply) {
    try {
      await interaction.deferReply({ flags: MessageFlags.Ephemeral });
    } catch {}
  }

  try {
    const triggerId = triggerMsg?.id || interaction.id;
    if (triggerMsg && typeof triggerMsg.delete === "function") {
      await triggerMsg.delete().catch(() => {});
    }

    const fourteenDaysAgo = Date.now() - 14 * 24 * 60 * 60 * 1000;
    let deletedCount = 0;
    let lastId = undefined;
    let iterations = 0;

    while (deletedCount < count && iterations < 20) {
      iterations++;
      const fetchOptions = { limit: 100 };
      if (lastId) fetchOptions.before = lastId;

      const fetched = await interaction.channel.messages.fetch(fetchOptions);
      if (!fetched || fetched.size === 0) break;

      const allFetched = Array.from(fetched.values());
      lastId = allFetched[allFetched.length - 1].id;

      let candidates = allFetched.filter(
        (m) => m.id !== triggerId && m.createdTimestamp > fourteenDaysAgo,
      );

      if (filterType === "bot" || filterType === "bots") {
        candidates = candidates.filter((m) => m.author.bot);
      } else if (filterType === "user" || targetUser) {
        if (targetUser) {
          candidates = candidates.filter((m) => m.author.id === targetUser.id);
        } else {
          candidates = candidates.filter((m) => !m.author.bot);
        }
      }

      const remaining = count - deletedCount;
      const toDelete = candidates.slice(0, remaining);

      if (toDelete.length > 0) {
        const deleted = await interaction.channel.bulkDelete(toDelete, true);
        deletedCount += deleted.size;
      }

      if (
        fetched.size < 100 ||
        allFetched.some((m) => m.createdTimestamp <= fourteenDaysAgo)
      ) {
        break;
      }
    }

    if (deletedCount === 0) {
      return sendResponse(
        interaction,
        buildCard(
          `${EMOJIS.Warning} No messages found eligible for purge.`,
          EMBED_COLORS.WARNING,
          isSlash,
        ),
        isSlash ? 0 : 5000,
      );
    }

    return sendResponse(
      interaction,
      buildCard(
        `${EMOJIS.Success} Successfully purged **${deletedCount}** message${deletedCount === 1 ? "" : "s"}.`,
        EMBED_COLORS.SUCCESS,
        isSlash,
      ),
      isSlash ? 0 : 5000,
    );
  } catch (error) {
    logger.error("Error purging messages:", error);

    if (!isSlash && triggerMsg && typeof triggerMsg.delete === "function") {
      triggerMsg.delete().catch(() => {});
    }

    return sendResponse(
      interaction,
      buildCard(
        `${EMOJIS.Failed} Failed to purge messages.`,
        EMBED_COLORS.ERROR,
        isSlash,
      ),
      isSlash ? 0 : 5000,
    );
  }
}
