import { PermissionFlagsBits, ComponentType } from "discord.js";
import { resetLeaderboards } from "../../services/database.js";
import { EMBED_COLORS } from "../../utils/embeds.js";
import { EMOJIS } from "../../utils/emojis.js";
import logger from "../../utils/logger.js";

export const data = {
  name: "resetlb",
  description: "Reset game leaderboards.",
  dm_permission: false,
  options: [
    {
      name: "category",
      description: "Category to reset.",
      type: 3,
      required: true,
      choices: [
        { name: "All Games", value: "all" },
        { name: "Flag Game", value: "flag" },
        { name: "Pokémon Game", value: "pokemon" },
        { name: "Word Scramble", value: "scramble" },
      ],
    },
  ],
};

function buildCard(content, accentColor, buttons = [], ephemeral = false) {
  const containerComponents = [
    {
      type: 10,
      content,
    },
  ];

  if (buttons.length > 0) {
    containerComponents.push({
      type: 14,
      divider: true,
      spacing: 1,
    });
    containerComponents.push({
      type: 1,
      components: buttons,
    });
  }

  return {
    flags: ephemeral ? 32832 : 32768,
    components: [
      {
        type: 17,
        accent_color: accentColor,
        components: containerComponents,
      },
    ],
  };
}

export async function execute(interaction) {
  try {
    const member = interaction.member;
    const isOwner = interaction.user?.id === process.env.OWNER_ID;
    const isExemptGuild =
      interaction.guild?.id &&
      process.env.EXEMPT_GUILD_ID &&
      interaction.guild.id === process.env.EXEMPT_GUILD_ID;

    const hasPermission =
      isOwner ||
      isExemptGuild ||
      member?.permissions?.has(PermissionFlagsBits.ManageGuild) ||
      member?.permissions?.has(PermissionFlagsBits.Administrator);

    if (!hasPermission) {
      const payload = buildCard(
        `${EMOJIS.Failed} You need the \`Manage Server\` or \`Administrator\` permission to reset leaderboards.`,
        EMBED_COLORS.ERROR,
        [],
        true,
      );

      if (typeof interaction.reply === "function") {
        return interaction.reply(payload);
      }
      return interaction.channel?.send(
        buildCard(
          `${EMOJIS.Failed} You need the \`Manage Server\` or \`Administrator\` permission to reset leaderboards.`,
          EMBED_COLORS.ERROR,
        ),
      );
    }

    const rawInput = (interaction.options?.getString("category") || "")
      .trim()
      .toLowerCase();

    if (!rawInput) {
      const payload = buildCard(
        `${EMOJIS.Warning} Please specify a category to reset.`,
        EMBED_COLORS.WARNING,
        [],
        true,
      );
      if (typeof interaction.reply === "function") {
        return interaction.reply(payload);
      }
      return interaction.channel?.send(
        buildCard(
          `${EMOJIS.Warning} Please specify a category to reset.`,
          EMBED_COLORS.WARNING,
        ),
      );
    }

    let category = null;
    if (rawInput.includes("flag")) {
      category = "flag";
    } else if (rawInput.includes("poke") || rawInput.includes("pokemon")) {
      category = "pokemon";
    } else if (
      rawInput.includes("scramble") ||
      rawInput.includes("word") ||
      rawInput.includes("ws")
    ) {
      category = "scramble";
    } else if (rawInput.includes("all")) {
      category = "all";
    } else {
      const payload = buildCard(
        `${EMOJIS.Warning} Invalid category specified.`,
        EMBED_COLORS.WARNING,
        [],
        true,
      );
      if (typeof interaction.reply === "function") {
        return interaction.reply(payload);
      }
      return interaction.channel?.send(
        buildCard(
          `${EMOJIS.Warning} Invalid category specified.`,
          EMBED_COLORS.WARNING,
        ),
      );
    }

    const serverId = interaction.guild?.id;

    const catTitle =
      category === "flag"
        ? "Flag"
        : category === "pokemon"
          ? "Pokémon"
          : category === "scramble"
            ? "Word Scramble"
            : "All Games";

    const buttons = [
      {
        type: 2,
        custom_id: "resetlb_confirm",
        label: "Yes",
        style: 4,
      },
      {
        type: 2,
        custom_id: "resetlb_cancel",
        label: "Cancel",
        style: 2,
      },
    ];

    const warnPayload = buildCard(
      `${EMOJIS.Warning} Are you sure you want to reset the **${catTitle}** leaderboard?\n\n` +
        `This action will **permanently delete all scores** for this category. This cannot be undone!`,
      EMBED_COLORS.WARNING,
      buttons,
    );

    let msg;
    if (interaction.deferred || interaction.replied) {
      const response = await interaction.followUp({
        ...warnPayload,
        withResponse: true,
      });
      msg =
        response.resource?.message ||
        (await interaction.fetchReply().catch(() => null));
    } else if (typeof interaction.reply === "function") {
      const response = await interaction.reply({
        ...warnPayload,
        withResponse: true,
      });
      msg =
        response.resource?.message ||
        (await interaction.fetchReply().catch(() => null));
    } else {
      msg = await interaction.channel?.send(warnPayload);
    }

    if (!msg || typeof msg.createMessageComponentCollector !== "function")
      return;

    const collector = msg.createMessageComponentCollector({
      componentType: ComponentType.Button,
      time: 30000,
    });

    collector.on("collect", async (btnInteraction) => {
      if (
        btnInteraction.user.id !== interaction.user?.id &&
        btnInteraction.user.id !== interaction.author?.id
      ) {
        return btnInteraction.reply({
          content: `${EMOJIS.Failed} You cannot control this confirmation menu.`,
          flags: 64,
        });
      }

      collector.stop("handled");

      if (btnInteraction.customId === "resetlb_confirm") {
        await resetLeaderboards(serverId, category);

        await btnInteraction.update(
          buildCard(
            `${EMOJIS.Success} Successfully reset the **${catTitle}** leaderboard!`,
            EMBED_COLORS.SUCCESS,
          ),
        );
      } else {
        await btnInteraction.update(
          buildCard(
            `${EMOJIS.Failed} Reset operation cancelled. No data was deleted.`,
            EMBED_COLORS.GREY,
          ),
        );
      }
    });

    collector.on("end", async (_, reason) => {
      if (reason !== "handled") {
        await msg
          .edit(
            buildCard(
              "⌛ Reset timed out. No data was modified.",
              EMBED_COLORS.GREY,
            ),
          )
          .catch(() => null);
      }
    });
  } catch (err) {
    logger.error("Error executing resetlb command:", err);
    if (typeof interaction.reply === "function") {
      return interaction.reply(
        buildCard(
          "An error occurred while resetting the leaderboard.",
          EMBED_COLORS.ERROR,
          [],
          true,
        ),
      );
    }
  }
}
