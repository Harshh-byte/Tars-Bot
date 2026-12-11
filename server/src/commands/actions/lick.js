import logger from "../../utils/logger.js";
import * as Sentry from "@sentry/node";
import { EMBED_COLORS } from "../../utils/embeds.js";
import { fetchAnimeGif } from "../../utils/gif.js";

export const data = {
  name: "lick",
  description: "Lick someone.",
  dm_permission: false,
  options: [
    {
      name: "user",
      description: "User to lick.",
      type: 6,
      required: true,
    },
  ],
};

const PHRASES = [
  "Ayo what was that?!",
  "Taste test complete!",
  "Weirdly affectionate...",
  "Zero personal space!",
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

function buildCard(content, gifUrl, accentColor = EMBED_COLORS.PINK) {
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
        "Licking the air? Mention someone to lick.",
        null,
        EMBED_COLORS.WARNING,
      );
      return interaction.reply({ ...payload, flags: 32832 });
    }

    if (target.id === sender.id) {
      const selfRoasts = [
        "Licking yourself? Go take a shower instead, weirdo.",
        "Are you a cat or just deeply lonely?",
        "Licking yourself in public chat? Keep that at home.",
      ];
      const randomRoast =
        selfRoasts[Math.floor(Math.random() * selfRoasts.length)];
      const selfPayload = buildCard(randomRoast, null, EMBED_COLORS.WARNING);
      return interaction.reply(selfPayload);
    }

    if (target.id === client?.user?.id) {
      const tarsRoasts = [
        "Do not lick my server chassis. You'll get electrocuted and I won't even feel bad.",
        "Licking an AI? Touch grass immediately.",
        "Keep your tongue away from my hardware, freak.",
      ];
      const randomRoast =
        tarsRoasts[Math.floor(Math.random() * tarsRoasts.length)];
      const botPayload = buildCard(randomRoast, null, EMBED_COLORS.ERROR);
      return interaction.reply(botPayload);
    } else if (target.bot) {
      const botRoasts = [
        "Licking a Discord bot? It tastes like cold metal and regret.",
        "You just licked a bot. Zero reaction, maximum embarrassment.",
      ];
      const randomRoast =
        botRoasts[Math.floor(Math.random() * botRoasts.length)];
      const botPayload = buildCard(randomRoast, null, EMBED_COLORS.ERROR);
      return interaction.reply(botPayload);
    }

    const senderShortName = getShortDisplayName(sender, senderMember);
    const targetShortName = getShortDisplayName(target, targetMember);

    const phrase = getRandomItem(PHRASES);
    const gifUrl = await fetchAnimeGif("lick");

    const content = `**${senderShortName}** licked **${targetShortName}**!! ${phrase}`;
    const payload = buildCard(content, gifUrl, EMBED_COLORS.PINK);

    if (interaction.replied || interaction.deferred) {
      return await interaction.followUp(payload);
    }
    return await interaction.reply(payload);
  } catch (err) {
    logger.error("Error in Lick command handler:", err);
    Sentry.captureException(err);
  }
}
