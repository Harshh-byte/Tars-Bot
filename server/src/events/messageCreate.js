import { Events, EmbedBuilder } from "discord.js";
import logger from "../utils/logger.js";
import * as Sentry from "@sentry/node";
import { checkCooldown } from "../utils/cooldowns.js";
import { errorEmbed } from "../utils/embeds.js";
import { EMOJIS, EMOJI_IDS } from "../utils/emojis.js";

export const name = Events.MessageCreate;

function getFormattedMaintenanceTime(startTime) {
  const date = startTime ? new Date(startTime) : new Date();
  const timeStr = new Intl.DateTimeFormat("en-IN", {
    timeZone: "Asia/Kolkata",
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  }).format(date);
  return `Today at ${timeStr}`;
}

export async function execute(message, client, { buildAiReply }) {
  if (message.author.bot) return;

  if (!client.prefixCache) client.prefixCache = new Map();
  const serverId = message.guild?.id || "DM";

  if (message.guild && !client.prefixCache.has(serverId)) {
    try {
      const { getServerSettings } = await import("../services/database.js");
      const settings = await getServerSettings(serverId).catch(() => ({}));
      client.prefixCache.set(serverId, settings.prefix || ".");
    } catch {
      client.prefixCache.set(serverId, ".");
    }
  }

  const PREFIX = client.prefixCache.get(serverId) || ".";

  const isMentioned = message.mentions.has(client.user);
  let isReplyToBot = false;
  let isReplyToNonChatBotMessage = false;
  let referencedAuthor = null;

  if (message.reference?.messageId) {
    try {
      const original = await message.fetchReference();
      isReplyToBot = original?.author?.id === client.user.id;
      referencedAuthor = original?.author || null;

      if (isReplyToBot) {
        if (client.chatMessageIds?.has(original.id)) {
          isReplyToNonChatBotMessage = false;
        } else {
          const isInteractionResponse =
            original.interactionMetadata != null ||
            original.interaction != null ||
            original.type === 20;

          const hasEmbeds = original.embeds && original.embeds.length > 0;
          const hasComponents =
            original.components && original.components.length > 0;
          const hasAttachments =
            original.attachments && original.attachments.size > 0;
          const isComponentCard =
            (original.flags?.bitfield ?? original.flags ?? 0) & 32768;

          if (
            isInteractionResponse ||
            hasEmbeds ||
            hasComponents ||
            hasAttachments ||
            Boolean(isComponentCard)
          ) {
            isReplyToNonChatBotMessage = true;
          }
        }
      }
    } catch {
      isReplyToBot = false;
    }
  }

  const EXEMPT_GUILD_ID = process.env.EXEMPT_GUILD_ID;
  if (
    client.maintenanceMode &&
    message.guild?.id !== EXEMPT_GUILD_ID &&
    message.author.id !== process.env.OWNER_ID
  ) {
    if (
      message.content.startsWith(PREFIX) ||
      isMentioned ||
      (isReplyToBot && !isReplyToNonChatBotMessage)
    ) {
      const timeText = getFormattedMaintenanceTime(client.maintenanceStartTime);
      const maintenancePayload = {
        flags: 32768,
        components: [
          {
            type: 17,
            accent_color: 0xffa502,
            components: [
              {
                type: 10,
                content: `### ${EMOJIS.Updates} System Maintenance`,
              },
              {
                type: 14,
                divider: true,
                spacing: 1,
              },
              {
                type: 10,
                content: `${client.user.displayName} is currently undergoing scheduled maintenance and will be back online shortly.\n\n-# ${timeText}`,
              },
            ],
          },
        ],
      };

      await message.reply(maintenancePayload).catch(() => null);
    }
    return;
  }

  if (message.content.startsWith(PREFIX)) {
    const args = message.content.slice(PREFIX.length).trim().split(/ +/);
    const commandName = args.shift().toLowerCase();

    const command = client.commands.get(commandName);
    if (command) {
      const cooldown = checkCooldown(
        message.author.id,
        command.data.name,
        command.cooldown || 3,
      );

      if (cooldown.onCooldown) {
        const userAvatar = message.author.displayAvatarURL({ dynamic: true });
        const cooldownEmbed = errorEmbed({
          author: {
            name: message.member?.displayName || message.author.username,
            iconURL: userAvatar,
          },
          description: `${EMOJIS.Timer} You can use \`${PREFIX}${commandName}\` again <t:${cooldown.expirationTimestamp}:R>.`,
        });

        await message.reply({ embeds: [cooldownEmbed] }).catch(() => null);
        return;
      }
      let targetUser =
        message.mentions.users.find((u) => message.content.includes(u.id)) ||
        referencedAuthor ||
        null;

      if (!targetUser && args.length > 0) {
        const idMatch = args.join(" ").match(/\d{17,20}/)?.[0];
        if (idMatch) {
          targetUser = await client.users.fetch(idMatch).catch(() => null);
        }
      }

      let sentMessage = null;
      const originalMessageReply = message.reply.bind(message);
      const safeMessageReply = (payload) => {
        const cleanPayload =
          typeof payload === "string" ? { content: payload } : { ...payload };
        cleanPayload.allowedMentions = { parse: [], repliedUser: false };
        return originalMessageReply(cleanPayload);
      };

      const proxyMessage = new Proxy(message, {
        get(target, prop, receiver) {
          if (prop === "reply") return safeMessageReply;
          const val = Reflect.get(target, prop, target);
          return typeof val === "function" ? val.bind(target) : val;
        },
      });

      const mockInteraction = {
        commandName: commandName,
        createdTimestamp: message.createdTimestamp,
        user: message.author,
        member: message.member,
        guild: message.guild,
        channel: message.channel,
        mentions: message.mentions,
        message: proxyMessage,
        isButton: () => false,
        isStringSelectMenu: () => false,
        replied: false,
        deferred: false,
        options: {
          getSubcommand: (required = false) => {
            const firstArg = args[0]?.toLowerCase();
            if (firstArg === "user" || firstArg === "server") return firstArg;
            if (message.mentions.users.size > 0 || targetUser) return "user";
            return required ? null : null;
          },
          getUser: (name) => {
            const mentions = Array.from(message.mentions.users.values());
            if (name === "user" || name === "user1") {
              return mentions[0] || targetUser || null;
            }
            if (name === "target" || name === "user2") {
              return mentions[1] || null;
            }
            return name === "opponent"
              ? targetUser
              : mentions[0] || targetUser || null;
          },
          getChannel: (name) => {
            const channelMention = message.mentions.channels.first();
            return channelMention || null;
          },
          getString: (name) => {
            if (name === "reason" || name === "event") {
              let text = args.join(" ");
              if (targetUser?.id) {
                text = text
                  .replace(new RegExp(`<@!?${targetUser.id}>`, "g"), "")
                  .replace(new RegExp(`\\b${targetUser.id}\\b`, "g"), "");
              }
              return text.trim() || null;
            }
            return args.join(" ") || null;
          },
        },
        deferReply: async () => {
          mockInteraction.deferred = true;
          await message.channel.sendTyping().catch(() => null);
        },
        reply: async (payload) => {
          mockInteraction.replied = true;
          const cleanPayload =
            typeof payload === "string" ? { content: payload } : { ...payload };
          cleanPayload.allowedMentions = { parse: [], repliedUser: false };
          sentMessage = await message
            .reply(cleanPayload)
            .catch(() => message.channel.send(cleanPayload));
          return sentMessage;
        },
        followUp: async (payload) => {
          const cleanPayload =
            typeof payload === "string" ? { content: payload } : { ...payload };
          cleanPayload.allowedMentions = { parse: [], repliedUser: false };
          if (sentMessage) {
            return sentMessage.edit(cleanPayload);
          }
          sentMessage = await message
            .reply(cleanPayload)
            .catch(() => message.channel.send(cleanPayload));
          return sentMessage;
        },
        editReply: async (payload) => {
          mockInteraction.replied = true;
          const cleanPayload =
            typeof payload === "string" ? { content: payload } : { ...payload };
          cleanPayload.allowedMentions = { parse: [], repliedUser: false };
          if (sentMessage) {
            return sentMessage.edit(cleanPayload);
          }
          sentMessage = await message
            .reply(cleanPayload)
            .catch(() => message.channel.send(cleanPayload));
          return sentMessage;
        },
        deleteReply: async () => {
          if (sentMessage) await sentMessage.delete().catch(() => null);
        },
        fetchReply: async () => sentMessage,
      };

      try {
        await message.channel.sendTyping().catch(() => null);
        await command.execute(mockInteraction, client, {
          buildAiReply,
        });
      } catch (err) {
        logger.error(`Error executing prefix command .${commandName}:`, err);
        Sentry.captureException(err);
      }
      return;
    }
  }

  if ((!isMentioned && !isReplyToBot) || isReplyToNonChatBotMessage) return;

  try {
    const replyData = await buildAiReply({
      authorId: message.author.id,
      inputText: message.content,
      mode: "normal",
      authorMember: message.member,
      guild: message.guild,
    });

    if ((replyData.text && replyData.text.trim() !== "") || replyData.gifUrl) {
      await message.channel.sendTyping().catch(() => null);
      await new Promise((resolve) => setTimeout(resolve, 800));
    }

    if (replyData.reactions && replyData.reactions.length > 0) {
      for (const emoji of replyData.reactions) {
        if (!emoji) continue;
        const cleanName = emoji.replace(/:/g, "").trim();
        const customEmoji =
          EMOJI_IDS[cleanName] ||
          client.emojis?.cache?.get(cleanName) ||
          client.emojis?.cache?.find(
            (e) => e.name.toLowerCase() === cleanName.toLowerCase(),
          );

        const toReact = customEmoji || emoji;
        if (toReact) {
          await message.react(toReact).catch(() => null);
        }
      }
    }

    const messagePayload = {};

    if (replyData.text && replyData.text.trim() !== "") {
      messagePayload.content = replyData.text;
    }

    if (replyData.gifUrl) {
      messagePayload.files = [
        {
          attachment: replyData.gifUrl,
          name: "tars.gif",
        },
      ];
    }

    if (replyData.stickerId) {
      messagePayload.stickers = [replyData.stickerId];
    }

    if (
      messagePayload.content ||
      messagePayload.files ||
      messagePayload.stickers
    ) {
      messagePayload.allowedMentions = { parse: [], repliedUser: false };
      const sentChatMsg = await message.reply(messagePayload).catch(() => null);
      if (sentChatMsg?.id) {
        if (!client.chatMessageIds) client.chatMessageIds = new Set();
        client.chatMessageIds.add(sentChatMsg.id);
        if (client.chatMessageIds.size > 2000) {
          const firstKey = client.chatMessageIds.values().next().value;
          client.chatMessageIds.delete(firstKey);
        }
      }
    }
  } catch (err) {
    logger.error("Error in MessageCreate event handler execution:", err);
    Sentry.captureException(err);
  }
}
