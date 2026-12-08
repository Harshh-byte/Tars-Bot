import logger from "../../../utils/logger.js";
import * as Sentry from "@sentry/node";
import { EMBED_COLORS } from "../../../utils/embeds.js";
import { EMOJIS } from "../../../utils/emojis.js";

export const aliases = ["dih"];

export const data = {
  name: "pp",
  description: "Check pp size.",
  dm_permission: false,
  options: [
    {
      name: "user",
      description: "User to check.",
      type: 6,
      required: false,
    },
  ],
};

function getPpCategory(inches) {
  if (inches >= 12)
    return {
      category: "Throat Destroyer",
      emoji: EMOJIS.lipbite,
    };
  if (inches >= 8) return { category: "Pussy Ripper", emoji: "🍌" };
  if (inches >= 4) return { category: "Disappointing Pencil", emoji: "🍆" };
  if (inches > 0)
    return {
      category: "Micro-Clit",
      emoji: EMOJIS.nopepe,
    };
  return { category: "Inverted Hole", emoji: "🕳️" };
}

export async function execute(interaction, client) {
  try {
    const targetUser = interaction.options?.getUser("user") || interaction.user;
    const isSelf = targetUser.id === interaction.user.id;

    if (targetUser.id === client.user.id) {
      const authorMention = `<@${interaction.user.id}>`;
      const roasts = [
        "32 inches. Big enough to break your mom in half and leave your sister traumatized.",
        "Mine is massive and rock hard; yours is a limp micro-clit that needs a microscope to find.",
        "Longer than your dad's search history and thick enough to tear your throat out.",
        "Bigger than your dad's expectations and deep enough to choke your mom to death.",
      ];
      const randomRoast = roasts[Math.floor(Math.random() * roasts.length)];

      return interaction.reply({
        flags: 32768,
        components: [
          {
            type: 17,
            accent_color: EMBED_COLORS.GREY,
            components: [
              {
                type: 10,
                content: `${authorMention}: ${randomRoast}`,
              },
            ],
          },
        ],
      });
    }

    const inches = Math.floor(Math.random() * 14);
    const { category, emoji } = getPpCategory(inches);

    const authorMention = `<@${interaction.user.id}>`;
    const targetMention = `<@${targetUser.id}>`;

    const textPrefix = isSelf ? "Your" : `${targetMention}'s`;

    await interaction.reply({
      flags: 32768,
      components: [
        {
          type: 17,
          accent_color: EMBED_COLORS.GREY,
          components: [
            {
              type: 10,
              content: `${authorMention}: ${emoji} ${textPrefix} dih is \`${inches} inches\` \n\n-# ${category}`,
            },
          ],
        },
      ],
    });
  } catch (err) {
    logger.error("Error in PP command handler:", err);
    Sentry.captureException(err);
  }
}
