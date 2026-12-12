import logger from "../../utils/logger.js";
import * as Sentry from "@sentry/node";
import { EMBED_COLORS } from "../../utils/embeds.js";
import { EMOJIS } from "../../utils/emojis.js";

export const aliases = ["bn"];

export const data = {
  name: "banner",
  description: "View a user's banner.",
  dm_permission: false,
  options: [
    {
      name: "user",
      description: "Display a user's banner.",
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

    const fetchedUser = await client.users
      .fetch(targetUser.id, { force: true })
      .catch(() => targetUser);

    const displayName =
      fetchedUser.displayName || fetchedUser.globalName || fetchedUser.username;
    const bannerUrl = fetchedUser.bannerURL({ size: 4096 });

    if (!bannerUrl) {
      if (fetchedUser.hexAccentColor) {
        return interaction.reply({
          flags: 32832,
          components: [
            {
              type: 17,
              accent_color: fetchedUser.accentColor || EMBED_COLORS.WHITE,
              components: [
                {
                  type: 10,
                  content: `### ${displayName}'s Banner\n> **Color:** \`${fetchedUser.hexAccentColor}\``,
                },
              ],
            },
          ],
        });
      }

      return interaction.reply({
        flags: 32832,
        components: [
          {
            type: 17,
            accent_color: EMBED_COLORS.WARNING,
            components: [
              {
                type: 10,
                content: `${EMOJIS.Warning} **${displayName}** does not have a profile banner.`,
              },
            ],
          },
        ],
      });
    }

    return interaction.reply({
      flags: 32768,
      components: [
        {
          type: 17,
          accent_color: fetchedUser.accentColor || EMBED_COLORS.WHITE,
          components: [
            {
              type: 10,
              content: `### ${displayName}'s Banner${fetchedUser.hexAccentColor ? `\n> **Color:** \`${fetchedUser.hexAccentColor}\`` : ""}`,
            },
            {
              type: 12,
              items: [
                {
                  media: {
                    url: bannerUrl,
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
                  label: "Open Full Banner",
                  url: bannerUrl,
                },
              ],
            },
          ],
        },
      ],
    });
  } catch (err) {
    logger.error("Error in Banner command handler:", err);
    Sentry.captureException(err);
  }
}
