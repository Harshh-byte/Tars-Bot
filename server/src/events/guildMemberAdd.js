import { Events } from "discord.js";
import logger from "../utils/logger.js";
import { EMOJIS } from "../utils/emojis.js";

export const name = Events.GuildMemberAdd;

export async function execute(member, client) {
  try {
    if (member.user.bot) return;

    const targetGuildId = process.env.WELCOME_GUILD_ID;
    if (!targetGuildId || member.guild.id !== targetGuildId) {
      return;
    }

    const messageContent = `Look who decided to show up <@${member.id}>.`;

    const userAvatar = member.user.displayAvatarURL({
      dynamic: true,
      size: 512,
    });
    const memberCount = member.guild.memberCount;

    const bodyText =
      `${messageContent}\n\n` +
      `### ${member.guild.name}\n` +
      `Thanks for joining **${member.guild.name}**!\n\n` +
      `*Don't be a stranger, hop into chat before we assume you're an NPC!* ${EMOJIS.Paimon}\n\n` +
      `-# Member #${memberCount} • Welcome!`;

    await member.send({
      flags: 32768,
      components: [
        {
          type: 17,
          accent_color: 0x7583ff,
          components: [
            {
              type: 9,
              components: [{ type: 10, content: bodyText }],
              accessory: {
                type: 11,
                media: { url: userAvatar },
              },
            },
          ],
        },
      ],
    });

    if (process.env.OWNER_ID) {
      const owner = await client.users
        .fetch(process.env.OWNER_ID)
        .catch(() => null);
      if (owner) {
        await owner
          .send({
            flags: 32768,
            components: [
              {
                type: 17,
                accent_color: 0xffffff,
                components: [
                  {
                    type: 10,
                    content:
                      `### ${EMOJIS.Chatting} Welcome DM Sent\n` +
                      `**User:** <@${member.id}>\n` +
                      `**Members:** \`${memberCount}\``,
                  },
                ],
              },
            ],
          })
          .catch(() => {});
      }
    }
  } catch (error) {
    if (error.code === 50007) {
      logger.warn(
        `Could not send welcome DM to ${member.user?.tag || member.id}: DMs are closed or user blocked DMs.`,
      );
    } else {
      logger.error(
        `Failed to send welcome DM to ${member.user?.tag || member.id}:`,
        error,
      );
    }

    if (process.env.OWNER_ID) {
      const owner = await client.users
        .fetch(process.env.OWNER_ID)
        .catch(() => null);
      if (owner) {
        await owner
          .send({
            flags: 32768,
            components: [
              {
                type: 17,
                accent_color: 0x000000,
                components: [
                  {
                    type: 10,
                    content:
                      `### ${EMOJIS.Failed} Welcome DM Failed\n` +
                      `**User:** <@${member.id}>\n` +
                      `**Members:** \`${member.guild.memberCount}\`\n` +
                      `**Reason:** ${error.code === 50007 ? "DMs closed or blocked" : error.message}`,
                  },
                ],
              },
            ],
          })
          .catch(() => {});
      }
    }
  }
}
