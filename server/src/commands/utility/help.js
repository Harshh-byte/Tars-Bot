import fs from "node:fs";
import path from "node:path";
import { AttachmentBuilder } from "discord.js";
import logger from "../../utils/logger.js";
import * as Sentry from "@sentry/node";
import { EMBED_COLORS } from "../../utils/embeds.js";
import { EMOJIS, EMOJI_IDS } from "../../utils/emojis.js";

export const aliases = ["h"];

export const data = {
  name: "help",
  description: "View command list.",
  dm_permission: false,
  options: [
    {
      name: "command",
      description: "Command to inspect.",
      type: 3,
      required: false,
    },
  ],
};

const ITEMS_PER_PAGE = 5;

const modulesCatalog = {
  module_games: {
    title: `${EMOJIS.Games} Games Module`,
    description: "Interactive games & scoreboards.",
    commands: [
      { name: "Coin Flip", cmd: "flip", desc: "Flip a coin." },
      { name: "Dice Roll", cmd: "roll", desc: "Roll a dice." },
      {
        name: "Guess the Country",
        cmd: "flag",
        desc: "Guess country by flag.",
      },
      { name: "Impostor", cmd: "impostor", desc: "Find the Imposter." },
      {
        name: "Leaderboard",
        cmd: "leaderboard",
        desc: "View top scorers.",
      },
      {
        name: "Never Have I Ever",
        cmd: "nhie",
        desc: "Play Never Have I Ever.",
      },
      { name: "Paranoia", cmd: "para", desc: "Play Paranoia." },
      {
        name: "Rock, Paper, Scissors",
        cmd: "rps",
        desc: "Play Rock, Paper, Scissors.",
      },
      { name: "Tic-Tac-Toe", cmd: "ttt", desc: "Play Tic-Tac-Toe." },
      { name: "Truth or Dare", cmd: "tod", desc: "Play Truth or Dare." },
      {
        name: "Who's That Pokémon?",
        cmd: "pokemon",
        desc: "Guess the Pokémon.",
      },
      {
        name: "Word Scramble",
        cmd: "scramble",
        desc: "Unscramble the word!",
      },
      { name: "Would You Rather", cmd: "wyr", desc: "Play Would You Rather." },
    ],
  },
  module_fun: {
    title: `${EMOJIS.Fun} Fun Module`,
    description: "Entertainment & social commands.",
    commands: [
      {
        name: "Adopt",
        cmd: "adopt",
        desc: "Adopt a user.",
      },
      {
        name: "Autism Calculator",
        cmd: "autism",
        desc: "Calculate autism percentage.",
      },
      {
        name: "Bitches Calculator",
        cmd: "bitches",
        desc: "Calculate bitches count.",
      },
      { name: "Charismatic Wish", cmd: "wish", desc: "Send a wish message." },
      {
        name: "Disown",
        cmd: "disown",
        desc: "Disown a child.",
      },
      {
        name: "Divorce",
        cmd: "divorce",
        desc: "Divorce your partner.",
      },
      {
        name: "Family",
        cmd: "family",
        desc: "View family relations.",
      },
      {
        name: "Gay Calculator",
        cmd: "gay",
        desc: "Calculate gay percentage.",
      },
      {
        name: "IQ Calculator",
        cmd: "iq",
        desc: "Calculate IQ score.",
      },
      {
        name: "Lesbian Calculator",
        cmd: "lesbian",
        desc: "Calculate lesbian percentage.",
      },
      {
        name: "Love Calculator",
        cmd: "ship",
        desc: "Calculate love percentage.",
      },
      {
        name: "Marry",
        cmd: "marry",
        desc: "Marry a user.",
      },
      {
        name: "Memes",
        cmd: "meme",
        desc: "View trending memes.",
      },
      { name: "PP Calculator", cmd: "pp", desc: "Check pp size." },
      {
        name: "Run Away",
        cmd: "runaway",
        desc: "Run away from parents.",
      },
      { name: "Sarcastic Roast", cmd: "roast", desc: "Roast a user." },
      {
        name: "Simp Calculator",
        cmd: "simp",
        desc: "Calculate simp percentage.",
      },
      {
        name: "Tree",
        cmd: "tree",
        desc: "View family tree.",
      },
    ],
  },
  module_actions: {
    title: `${EMOJIS.Actions} Actions Module`,
    description: "Roleplay & social interactions.",
    commands: [
      { name: "Bite", cmd: "bite", desc: "Bite someone." },
      { name: "Bonk", cmd: "bonk", desc: "Bonk someone." },
      { name: "Hug", cmd: "hug", desc: "Hug someone." },
      { name: "Kick", cmd: "kick", desc: "Kick someone." },
      { name: "Kill", cmd: "kill", desc: "Kill someone." },
      { name: "Kiss", cmd: "kiss", desc: "Kiss someone." },
      { name: "Lick", cmd: "lick", desc: "Lick someone." },
      { name: "Pat", cmd: "pat", desc: "Pat someone." },
      { name: "Poke", cmd: "poke", desc: "Poke someone." },
      { name: "Punch", cmd: "punch", desc: "Punch someone." },
      { name: "Slap", cmd: "slap", desc: "Slap someone." },
    ],
  },
  module_utility: {
    title: `${EMOJIS.Utility} Utility Module`,
    description: "Server tools and utilities.",
    commands: [
      { name: "About", cmd: "about", desc: "View bot info." },
      {
        name: "AutoMeme",
        cmd: "automeme",
        desc: "Schedule automated memes.",
      },
      { name: "Avatar", cmd: "avatar", desc: "View a user's avatar." },
      { name: "Banner", cmd: "banner", desc: "View a user's banner." },
      { name: "Help", cmd: "help", desc: "View command list." },
      {
        name: "NASA APOD",
        cmd: "apod",
        desc: "View NASA APOD.",
      },
      { name: "Ping", cmd: "ping", desc: "Check bot latency." },
      { name: "Prefix", cmd: "prefix", desc: "View or change prefix." },
      { name: "Purge", cmd: "purge", desc: "Purge messages." },
      { name: "Remind", cmd: "remind", desc: "Set a reminder." },
      {
        name: "Reminders",
        cmd: "reminders",
        desc: "Manage reminders.",
      },
      {
        name: "Reset Leaderboard",
        cmd: "resetlb",
        desc: "Reset game leaderboards.",
      },
      {
        name: "Server Info",
        cmd: "serverinfo",
        desc: "View server info.",
      },
      {
        name: "User Info",
        cmd: "userinfo",
        desc: "View user info.",
      },
    ],
  },
};

export async function execute(interaction, client) {
  try {
    const serverId = interaction.guild?.id;
    const prefix = client.prefixCache?.get(serverId);

    let queryCmd =
      interaction.options?.getString("command") ||
      interaction.options?.getString();
    if (typeof queryCmd === "string") {
      queryCmd = queryCmd.trim().split(/ +/)[0].toLowerCase();
    }

    if (queryCmd) {
      const targetCmd = client.commands?.get(queryCmd);

      if (!targetCmd) {
        return interaction.reply({
          flags: 32768,
          components: [
            {
              type: 17,
              accent_color: EMBED_COLORS.ERROR,
              components: [
                {
                  type: 10,
                  content: `### ${EMOJIS.Failed} Command Not Found\nNo command or alias found for \`${queryCmd}\`.\nType \`${prefix}help\` to view all commands.`,
                },
              ],
            },
          ],
        });
      }

      const cmdName = targetCmd.data.name;
      const cmdDesc = targetCmd.data.description || "No description provided.";
      const cmdAliases =
        targetCmd.aliases && targetCmd.aliases.length > 0
          ? targetCmd.aliases.map((a) => `\`${prefix}${a}\``).join(", ")
          : "None";

      let usageText = `\`${prefix}${cmdName}\``;
      if (targetCmd.data.options && targetCmd.data.options.length > 0) {
        const hasSubcommands = targetCmd.data.options.some(
          (opt) => opt.type === 1,
        );
        if (!hasSubcommands) {
          const optStr = targetCmd.data.options
            .map((opt) => (opt.required ? `[${opt.name}]` : `(${opt.name})`))
            .join(" ");
          usageText = `\`${prefix}${cmdName} ${optStr}\``;
        } else {
          const subNames = targetCmd.data.options
            .map((opt) => opt.name)
            .join("|");
          usageText = `\`${prefix}${cmdName} [${subNames}]\``;
        }
      }

      return interaction.reply({
        flags: 32768,
        components: [
          {
            type: 17,
            accent_color: EMBED_COLORS.WHITE,
            components: [
              {
                type: 10,
                content:
                  `### ${EMOJIS.Book} Command: ${prefix}${cmdName}\n${cmdDesc}\n\n` +
                  `**Usage**\n${usageText}\n\n` +
                  `**Aliases**\n${cmdAliases}`,
              },
            ],
          },
        ],
      });
    }

    const totalCommands = new Set(client.commands?.values()).size;
    const totalModules = 4;

    const bookNotice = `${EMOJIS.Book} Use \`${prefix}help (command)\` for details on a specific command`;

    let currentSelectedModule = "module_home";
    let currentPage = 0;

    const buildPayload = (selectedModule, page = 0) => {
      const menuOptions = [
        {
          label: "Home",
          description: "Overview & bot stats.",
          value: "module_home",
          emoji: { id: EMOJI_IDS.Home, name: "Home" },
          default: selectedModule === "module_home",
        },
        {
          label: "Games",
          description: "Interactive games & scoreboards.",
          value: "module_games",
          emoji: { id: EMOJI_IDS.Games, name: "Games" },
          default: selectedModule === "module_games",
        },
        {
          label: "Fun",
          description: "Entertainment & social commands.",
          value: "module_fun",
          emoji: { id: EMOJI_IDS.Fun, name: "Fun" },
          default: selectedModule === "module_fun",
        },
        {
          label: "Actions",
          description: "Roleplay & social interactions.",
          value: "module_actions",
          emoji: { id: EMOJI_IDS.Actions, name: "Actions" },
          default: selectedModule === "module_actions",
        },
        {
          label: "Utility",
          description: "Server tools & utilities.",
          value: "module_utility",
          emoji: { id: EMOJI_IDS.Utility, name: "Utility" },
          default: selectedModule === "module_utility",
        },
      ];

      const selectRow = {
        type: 1,
        components: [
          {
            type: 3,
            custom_id: "help_category_select",
            placeholder: "Select a module...",
            options: menuOptions,
          },
        ],
      };

      let titleText = "";
      let bodyText = "";
      let buttonRow = null;

      if (selectedModule === "module_home") {
        titleText =
          `## ${client.user.displayName} Help\n` +
          `-# Experience the ultimate Discord bot designed for seamless management and community engagement.`;
        bodyText =
          `${EMOJIS.Prefix} **Prefix** \`${prefix}\`\n` +
          `${EMOJIS.Commands} **Commands** \`${totalCommands}\`\n` +
          `${EMOJIS.Modules} **Modules** \`${totalModules}\``;
      } else {
        const mod = modulesCatalog[selectedModule];
        if (!mod) {
          return buildPayload("module_home", 0);
        }

        const totalPages = Math.ceil(mod.commands.length / ITEMS_PER_PAGE);
        const validPage = Math.max(0, Math.min(page, totalPages - 1));
        const startIndex = validPage * ITEMS_PER_PAGE;
        const pageCommands = mod.commands.slice(
          startIndex,
          startIndex + ITEMS_PER_PAGE,
        );

        const listLines = pageCommands
          .map(
            (c, idx) =>
              `**${startIndex + idx + 1}. ${c.name}** — \`${prefix}${c.cmd}\` — *${c.desc}*`,
          )
          .join("\n");

        titleText = `### ${mod.title}\n*${mod.description}*`;
        bodyText = listLines + `\n\n-# ${mod.commands.length} total commands`;

        if (totalPages > 1) {
          buttonRow = {
            type: 1,
            components: [
              {
                type: 2,
                custom_id: "help_prev_page",
                style: 2,
                emoji: { id: EMOJI_IDS.Left, name: "Left" },
                disabled: validPage === 0,
              },
              {
                type: 2,
                custom_id: "help_page_indicator",
                style: 2,
                label: `Page ${validPage + 1} of ${totalPages}`,
                disabled: true,
              },
              {
                type: 2,
                custom_id: "help_next_page",
                style: 2,
                emoji: { id: EMOJI_IDS.Right, name: "Right" },
                disabled: validPage === totalPages - 1,
              },
            ],
          };
        }
      }

      const iconPath = [path.resolve(process.cwd(), "../assets/Icon.png")].find(
        (p) => fs.existsSync(p),
      );
      const files = iconPath
        ? [new AttachmentBuilder(iconPath, { name: "Icon.png" })]
        : [];
      const iconUrl = iconPath
        ? "attachment://Icon.png"
        : client.user.displayAvatarURL({
            extension: "png",
            size: 512,
          });

      const headerSection = {
        type: 9,
        components: [
          {
            type: 10,
            content: titleText,
          },
        ],
        accessory: {
          type: 11,
          media: {
            url: iconUrl,
          },
        },
      };

      const containerComponents = [
        headerSection,
        {
          type: 14,
          divider: true,
          spacing: 1,
        },
        {
          type: 10,
          content: bodyText,
        },
        {
          type: 14,
          divider: true,
          spacing: 1,
        },
        selectRow,
      ];

      if (buttonRow) {
        containerComponents.push(buttonRow);
      }

      containerComponents.push({
        type: 10,
        content: bookNotice,
      });

      const container = {
        type: 17,
        accent_color: 0xffffff,
        components: containerComponents,
      };

      return {
        flags: 32768,
        files,
        components: [container],
      };
    };

    const initialPayload = buildPayload("module_home", 0);

    let response;
    if (
      typeof interaction.isStringSelectMenu === "function" &&
      interaction.isStringSelectMenu()
    ) {
      await interaction.update(initialPayload);
      response =
        typeof interaction.fetchReply === "function"
          ? await interaction.fetchReply()
          : interaction.message;
    } else if (interaction.deferred || interaction.replied) {
      response = await interaction.editReply(initialPayload);
    } else {
      response = await interaction.reply({
        ...initialPayload,
        fetchReply: true,
      });
      if (!response && typeof interaction.fetchReply === "function") {
        response = await interaction.fetchReply();
      }
    }

    const collector = response.createMessageComponentCollector();

    collector.on("collect", async (i) => {
      if (i.user.id !== interaction.user.id) {
        return i.reply({
          content: "Use `/help` or `.help` to open your own menu!",
          flags: 64,
        });
      }

      if (i.isStringSelectMenu() && i.customId === "help_category_select") {
        currentSelectedModule = i.values[0];
        currentPage = 0;
      } else if (i.isButton()) {
        if (i.customId === "help_prev_page") {
          currentPage = Math.max(0, currentPage - 1);
        } else if (i.customId === "help_next_page") {
          currentPage++;
        }
      }

      const newPayload = buildPayload(currentSelectedModule, currentPage);
      await i.update(newPayload);
    });
  } catch (err) {
    logger.error("Error in Help command handler:", err);
    Sentry.captureException(err);
  }
}
