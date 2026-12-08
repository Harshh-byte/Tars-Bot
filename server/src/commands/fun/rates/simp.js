import logger from "../../../utils/logger.js";
import * as Sentry from "@sentry/node";
import { EMBED_COLORS } from "../../../utils/embeds.js";
import { EMOJIS } from "../../../utils/emojis.js";

export const aliases = ["howsimp"];

export const data = {
  name: "simp",
  description: "Calculate simp percentage.",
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

function getSimpCategory(percentage) {
  if (percentage >= 85)
    return {
      category: "Financial Cuck",
      emoji: EMOJIS.money,
    };
  if (percentage >= 60)
    return {
      category: "Feet-Pic Buyer",
      emoji: EMOJIS.lipbite,
    };
  if (percentage >= 35) return { category: "Desperate Beggar", emoji: "🥵" };
  if (percentage >= 15) return { category: "Boot Licker", emoji: "👅" };
  return { category: "Emotionless GigaChad", emoji: "🗿" };
}

export async function execute(interaction, client) {
  try {
    const targetUser = interaction.options?.getUser("user") || interaction.user;
    const isSelf = targetUser.id === interaction.user.id;

    if (targetUser.id === client.user.id) {
      const authorMention = `<@${interaction.user.id}>`;
      const roasts = [
        "0%. I wouldn't even send you a 'k' if you were burning alive in front of me.",
        "0% simp. Meanwhile, you write 5-paragraph essays to Twitch streamers who don't even know you exist.",
        "I dropped into a literal black hole just to get away from desperate, needy incels like you.",
        "Simp level 0%. Meanwhile, you pay $100 a month on OnlyFans just for a pre-recorded voice note.",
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
    const { category, emoji } = getSimpCategory(percentage);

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
              content: `${authorMention}: ${emoji} ${textPrefix} simp percentage is \`${percentage}%\` \n\n-# ${category}`,
            },
          ],
        },
      ],
    });
  } catch (err) {
    logger.error("Error in Simp command handler:", err);
    Sentry.captureException(err);
  }
}
