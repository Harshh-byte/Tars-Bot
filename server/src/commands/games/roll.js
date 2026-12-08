import logger from "../../utils/logger.js";
import * as Sentry from "@sentry/node";

const FALLBACK_ROLL_REMARKS = {
  6: "A natural 6. Statistically rare, don't get used to it.",
  1: "You rolled a 1. Peak bad luck achieved.",
  mid: "The laws of probability remain intact.",
};

export const aliases = ["dice"];

export const data = {
  name: "roll",
  description: "Roll a dice.",
  dm_permission: false,
};

export async function execute(interaction, client, { buildAiReply } = {}) {
  try {
    const roll = Math.floor(Math.random() * 6) + 1;
    let aiCommentary =
      roll === 6
        ? FALLBACK_ROLL_REMARKS[6]
        : roll === 1
          ? FALLBACK_ROLL_REMARKS[1]
          : FALLBACK_ROLL_REMARKS.mid;

    if (typeof buildAiReply === "function") {
      try {
        const res = await buildAiReply({
          authorId: interaction.user.id,
          inputText: `Give a witty 1-sentence sarcastic remark about rolling a 6-sided dice and getting ${roll}.`,
          mode: "normal",
          guild: interaction.guild,
        });
        if (res?.text) aiCommentary = res.text.trim();
      } catch (e) {
        logger.warn(`Failed to generate AI commentary for roll: ${e.message}`);
      }
    }

    const userMention = `<@${interaction.user.id}>`;

    await interaction.reply({
      flags: 32768,
      components: [
        {
          type: 17,
          accent_color: Math.floor(Math.random() * 16777215),
          components: [
            {
              type: 10,
              content:
                `${userMention} rolled a dice...\n\n` +
                `🎲 Result: **${roll}**\n\n` +
                `*TARS: ${aiCommentary}*`,
            },
          ],
        },
      ],
    });
  } catch (err) {
    logger.error("Error in Dice Roll command execution:", err);
    Sentry.captureException(err);
  }
}
