import { EmbedBuilder } from "discord.js";
import { EMOJIS } from "./emojis.js";

export const EMBED_COLORS = {
  INFO: 0x5865f2,
  SUCCESS: 0x2ecc71,
  ERROR: 0xff0055,
  WARNING: 0xffa502,
  GREY: 0x2b2d31,
  WHITE: 0xffffff,
  TIMEOUT: 0x2b2d31,
  DAYBREAK: 0xffb703,
  IMPOSTOR_WIN: 0xdc2626,
  PINK: 0xff69b4,
  RED: 0xff0055,
  ORANGE: 0xff6600,
  LIGHT_BLUE: 0x00ccff,
  DARK_RED: 0x990000,
};

export function errorEmbed({ title = "Error", description, author }) {
  const embed = new EmbedBuilder()
    .setColor(EMBED_COLORS.ERROR)
    .setTitle(`${EMOJIS.Failed} **${title}**`);
  if (author) embed.setAuthor(author);
  if (description) embed.setDescription(description);
  return embed;
}

export function maybeBuildDodgeCard(
  targetName,
  senderName,
  actionNoun,
  accentColor,
) {
  if (Math.random() >= 0.2) return null;
  return {
    flags: 32768,
    components: [
      {
        type: 17,
        accent_color: accentColor,
        components: [
          {
            type: 10,
            content: `**${targetName}** dodged **${senderName}**'s ${actionNoun}!`,
          },
        ],
      },
    ],
  };
}
