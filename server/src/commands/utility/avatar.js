import logger from "../../utils/logger.js";
import * as Sentry from "@sentry/node";
import { EMBED_COLORS } from "../../utils/embeds.js";
import { EMOJIS } from "../../utils/emojis.js";

export const aliases = ["av"];

export const data = {
  name: "avatar",
  description: "View a user's avatar.",
  dm_permission: false,
  options: [
    {
      name: "user",
      description: "Display a user's avatar.",
      type: 6,
      required: false,
    },
  ],
};

export async function execute(interaction, client) {
  try {
    let targetUser = null;
    let rawInput = null;

    if (typeof interaction.options?.getUser === "function") {
      try {
        targetUser = interaction.options.getUser("user");
      } catch (_) {}
    }
    if (typeof interaction.options?.getString === "function") {
      try {
        rawInput = interaction.options.getString("user");
      } catch (_) {}
    }

    if (!targetUser && rawInput) {
      const idMatch = rawInput.match(/\d{17,20}/)?.[0];
      if (idMatch) {
        targetUser = await client.users.fetch(idMatch).catch(() => null);
      }
      if (!targetUser) {
        return interaction.reply({
          flags: 32768,
          components: [
            {
              type: 17,
              accent_color: EMBED_COLORS.ERROR,
              components: [
                {
                  type: 10,
                  content: `### ${EMOJIS.Failed} User Not Found\nThere's no user called \`${rawInput.trim()}\`.`,
                },
              ],
            },
          ],
        });
      }
    }

    if (!targetUser) {
      targetUser = interaction.user;
    }

    const displayName =
      targetUser.displayName || targetUser.globalName || targetUser.username;

    const avatarUrl = targetUser.displayAvatarURL({ size: 4096 });

    return interaction.reply({
      flags: 32768,
      components: [
        {
          type: 17,
          accent_color: EMBED_COLORS.WHITE,
          components: [
            {
              type: 10,
              content: `### ${displayName}'s Avatar`,
            },
            {
              type: 12,
              items: [
                {
                  media: {
                    url: avatarUrl,
                  },
                },
              ],
            },
            {
              type: 14,
              divider: true,
              spacing: 1,
            },
            {
              type: 1,
              components: [
                {
                  type: 2,
                  style: 5,
                  label: "Open Full Avatar",
                  url: avatarUrl,
                },
              ],
            },
          ],
        },
      ],
    });
  } catch (err) {
    logger.error("Error in Avatar command handler:", err);
    Sentry.captureException(err);
  }
}
