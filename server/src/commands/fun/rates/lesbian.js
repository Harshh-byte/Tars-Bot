import logger from "../../../utils/logger.js";
import * as Sentry from "@sentry/node";
import { EMBED_COLORS } from "../../../utils/embeds.js";

export const aliases = ["howlesbian"];

export const data = {
  name: "lesbian",
  description: "Calculate lesbian percentage.",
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

function getLesbianCategory(percentage) {
  if (percentage >= 85) return { category: "Scissor Queen", emoji: "✂️" };
  if (percentage >= 60) return { category: "Pussy Muncher", emoji: "🚨" };
  if (percentage >= 35) return { category: "Finger Banger", emoji: "🦄" };
  if (percentage >= 15) return { category: "Bi-Curious Slut", emoji: "👀" };
  return { category: "Pure Hetero", emoji: "🗿" };
}

export async function execute(interaction, client) {
  try {
    const targetUser = interaction.options?.getUser("user") || interaction.user;
    const isSelf = targetUser.id === interaction.user.id;

    if (targetUser.id === client.user.id) {
      const authorMention = `<@${interaction.user.id}>`;
      const roasts = [
        "0%. Stop projecting your crusty-ass incel search history onto me.",
        "0% lesbian. Even if I were into women, your pathetic ass wouldn't get a single drop of play.",
        "My rating is 0%, and your chance of eating pussy in this lifetime is lower than your credit score.",
        "Checking my orientation when nobody of any gender, sexuality, or species would let you touch them.",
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

    const percentage = Math.floor(Math.random() * 101);
    const { category, emoji } = getLesbianCategory(percentage);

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
              content: `${authorMention}: ${emoji} ${textPrefix} lesbian percentage is \`${percentage}%\` \n\n-# ${category}`,
            },
          ],
        },
      ],
    });
  } catch (err) {
    logger.error("Error in Lesbian command handler:", err);
    Sentry.captureException(err);
  }
}
