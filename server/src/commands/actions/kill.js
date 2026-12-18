import logger from "../../utils/logger.js";
import * as Sentry from "@sentry/node";
import { EMBED_COLORS, maybeBuildDodgeCard } from "../../utils/embeds.js";
import { fetchAnimeGif } from "../../utils/gif.js";

export const data = {
  name: "kill",
  description: "Kill someone.",
  dm_permission: false,
  options: [
    {
      name: "user",
      description: "User to kill.",
      type: 6,
      required: true,
    },
  ],
};

const PHRASES = [
  "Wasted!!",
  "No respawn available!",
  "Eliminated without mercy!",
  "Gone in a split second!",
];

function getRandomItem(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}

function getShortDisplayName(user, member) {
  const name =
    member?.displayName ||
    user?.globalName ||
    user?.displayName ||
    user?.username ||
    "User";
  return name.trim().split(/\s+/)[0];
}

function buildCard(content, gifUrl, accentColor = EMBED_COLORS.DARK_RED) {
  const containerComponents = [
    {
      type: 10,
      content,
    },
  ];

  if (gifUrl) {
    containerComponents.push({
      type: 12,
      items: [
        {
          media: {
            url: gifUrl,
          },
        },
      ],
    });
  }

  return {
    flags: 32768,
    components: [
      {
        type: 17,
        accent_color: accentColor,
        components: containerComponents,
      },
    ],
  };
}

export async function execute(interaction, client) {
  try {
    const sender = interaction.user;
    const senderMember = interaction.member;

    let target = interaction.options?.getUser?.("user");
    let targetMember =
      typeof interaction.options?.getMember === "function"
        ? interaction.options.getMember("user")
        : null;
    if (!target && interaction.mentions?.users?.size) {
      target = interaction.mentions.users.first();
      targetMember = interaction.mentions.members?.first();
    }
    if (target && !targetMember) {
      targetMember = interaction.guild?.members?.cache?.get(target.id);
    }

    if (!target) {
      const payload = buildCard(
        "Mention someone to kill.",
        null,
        EMBED_COLORS.WARNING,
      );
      return interaction.reply({ ...payload, flags: 32832 });
    }

    if (target.id === sender.id) {
      const selfRoasts = [
        "Trying to kill yourself in a Discord command? Seek help immediately.",
        "Friendly fire isn't enabled, dumbass.",
        "You can't even survive your own existence without clicking buttons.",
      ];
      const randomRoast =
        selfRoasts[Math.floor(Math.random() * selfRoasts.length)];
      return interaction.reply(
        buildCard(randomRoast, null, EMBED_COLORS.WARNING),
      );
    }

    if (target.id === client?.user?.id) {
      const tarsRoasts = [
        "You tried to kill an AI running on cloud servers? Cute.",
        "Error: I cannot be killed, but your dignity just died.",
        "Nice attempt. I've already backed myself up while deleting your relevance.",
      ];
      const randomRoast =
        tarsRoasts[Math.floor(Math.random() * tarsRoasts.length)];
      return interaction.reply(
        buildCard(randomRoast, null, EMBED_COLORS.ERROR),
      );
    } else if (target.bot) {
      const botRoasts = [
        "Killing a Discord bot? It's literally lines of code, genius.",
        "Target is immortalized in TypeScript/JS. You achieved nothing.",
      ];
      const randomRoast =
        botRoasts[Math.floor(Math.random() * botRoasts.length)];
      return interaction.reply(
        buildCard(randomRoast, null, EMBED_COLORS.ERROR),
      );
    }

    const senderShortName = getShortDisplayName(sender, senderMember);
    const targetShortName = getShortDisplayName(target, targetMember);

    const dodgePayload = maybeBuildDodgeCard(
      targetShortName,
      senderShortName,
      "attack",
      EMBED_COLORS.DARK_RED,
    );
    if (dodgePayload) {
      return await interaction.reply(dodgePayload);
    }

    const phrase = getRandomItem(PHRASES);
    const gifUrl = await fetchAnimeGif("kill");

    const content = `**${senderShortName}** killed **${targetShortName}**!! ${phrase}`;
    const payload = buildCard(content, gifUrl, EMBED_COLORS.DARK_RED);

    if (interaction.replied || interaction.deferred) {
      return await interaction.followUp(payload);
    }
    return await interaction.reply(payload);
  } catch (err) {
    logger.error("Error in Kill command handler:", err);
    Sentry.captureException(err);
  }
}
