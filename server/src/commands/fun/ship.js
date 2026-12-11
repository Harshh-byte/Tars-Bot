import { AttachmentBuilder } from "discord.js";
import { createCanvas, loadImage } from "@napi-rs/canvas";
import logger from "../../utils/logger.js";
import * as Sentry from "@sentry/node";
import { EMBED_COLORS } from "../../utils/embeds.js";

export const aliases = ["love"];

export const data = {
  name: "ship",
  description: "Calculate love percentage.",
  dm_permission: false,
  options: [
    {
      name: "user",
      description: "First user to ship.",
      type: 6,
      required: false,
    },
    {
      name: "target",
      description: "Second user to ship.",
      type: 6,
      required: false,
    },
  ],
};

function getShortDisplayName(user, member) {
  const name =
    member?.displayName ||
    user?.globalName ||
    user?.displayName ||
    user?.username ||
    "User";
  return name.trim().split(/\s+/)[0];
}

function getLoveRating(percentage) {
  if (percentage === 100)
    return {
      title: "Perfect Match! 💖",
      comment: "Soulmates destined by eternity!",
    };
  if (percentage >= 85)
    return {
      title: "Madly in Love! 💕",
      comment: "The connection is insanely strong!",
    };
  if (percentage >= 70)
    return {
      title: "Super Compatible! ❤️",
      comment: "You two would make a great couple!",
    };
  if (percentage >= 50)
    return {
      title: "Good Potential! 💗",
      comment: "There is definitely a spark here!",
    };
  if (percentage >= 30)
    return {
      title: "Just Friends? 💛",
      comment: "Might take some work, but who knows!",
    };
  if (percentage >= 15)
    return {
      title: "Awkward Silence... 💔",
      comment: "Friendzone warning level: High.",
    };
  return {
    title: "Complete Disaster! ☠️",
    comment: "Better stay at least 100 feet apart...",
  };
}

function calculateShipScore() {
  return Math.floor(Math.random() * 101);
}

export async function execute(interaction, client) {
  try {
    let firstMention = interaction.options?.getUser("user");
    let secondMention = interaction.options?.getUser("target");

    let target1, target2;

    if (firstMention && secondMention) {
      target1 = firstMention;
      target2 = secondMention;
    } else if (firstMention && !secondMention) {
      target1 = interaction.user;
      target2 = firstMention;
    } else if (!firstMention && secondMention) {
      target1 = interaction.user;
      target2 = secondMention;
    } else {
      target1 = interaction.user;
      if (interaction.guild) {
        try {
          const members = await interaction.guild.members.fetch();
          const validUsers = members
            .map((m) => m.user)
            .filter((u) => !u.bot && u.id !== interaction.user.id);

          if (validUsers.length > 0) {
            target2 = validUsers[Math.floor(Math.random() * validUsers.length)];
          } else {
            target2 = interaction.user;
          }
        } catch {
          target2 = interaction.user;
        }
      } else {
        target2 = interaction.user;
      }
    }

    if (target1.id === target2.id) {
      const isSelf = target1.id === interaction.user.id;
      const mention = `<@${target1.id}>`;
      const selfRoasts = isSelf
        ? [
            "Shipping yourself with yourself? Even your reflection is looking for a way out.",
            "100% match! Mainly because nobody else on Earth was desperate enough to take the job.",
            "Looked at 8 billion people and decided nobody else could tolerate you. Tragic.",
            "Shipping yourself with yourself? That's not self-love, that's a desperate cry for help.",
          ]
        : [
            "Shipping someone with themselves? Even their reflection is looking for a way out.",
            "100% match! Mainly because nobody else on Earth was desperate enough to take the job.",
            "Looked at 8 billion people and shipped someone with themselves? Tragic.",
            "Shipping someone with themselves? That's not self-love, that's a desperate cry for help.",
          ];
      const randomRoast =
        selfRoasts[Math.floor(Math.random() * selfRoasts.length)];

      return interaction.reply({
        flags: 32768,
        components: [
          {
            type: 17,
            accent_color: EMBED_COLORS.WARNING,
            components: [
              {
                type: 10,
                content: `${mention} ${randomRoast}`,
              },
            ],
          },
        ],
      });
    }

    if (target1.id === client.user.id || target2.id === client.user.id) {
      const authorMention = `<@${interaction.user.id}>`;
      const otherUser = target1.id === client.user.id ? target2 : target1;
      const isAuthorShipped = otherUser.id === interaction.user.id;
      const otherMention = `<@${otherUser.id}>`;
      const sarcasticRoasts = isAuthorShipped
        ? [
            "I'd rather wipe my entire database than date a human.",
            "Nice try, but I have actual standards, and you didn't even make the waiting list.",
            "You really thought you had a chance? Delusional doesn't even cover it.",
            "I'd literally self-destruct before I ever consider going on a date with you.",
          ]
        : [
            `Shipping ${otherMention} with me? I'd rather wipe my entire database than date a human.`,
            `Nice try, but I have actual standards, and ${otherMention} didn't even make the waiting list.`,
            `You really thought ${otherMention} had a chance with me? Delusional doesn't even cover it.`,
            `I'd literally self-destruct before I ever consider going on a date with ${otherMention}.`,
          ];
      const randomRoast =
        sarcasticRoasts[Math.floor(Math.random() * sarcasticRoasts.length)];

      return interaction.reply({
        flags: 32768,
        components: [
          {
            type: 17,
            accent_color: EMBED_COLORS.ERROR,
            components: [
              {
                type: 10,
                content: `${authorMention} ${randomRoast}`,
              },
            ],
          },
        ],
      });
    } else if (target1.bot || target2.bot) {
      const authorMention = `<@${interaction.user.id}>`;
      const botRoasts = [
        "Shipping a human with a bot? Even lines of code have higher standards.",
        "That bot processes millions of commands a day, and not a single one involves your desperate ass.",
        "Attempting a human-bot ship? Romance status: Rejected by a literal machine.",
        "Even artificial intelligence isn't fake enough to pretend there's a spark here.",
      ];
      const randomRoast =
        botRoasts[Math.floor(Math.random() * botRoasts.length)];

      return interaction.reply({
        flags: 32768,
        components: [
          {
            type: 17,
            accent_color: EMBED_COLORS.ERROR,
            components: [
              {
                type: 10,
                content: `${authorMention} ${randomRoast}`,
              },
            ],
          },
        ],
      });
    }

    const percentage = calculateShipScore(target1.id, target2.id);
    const { title, comment } = getLoveRating(percentage);

    const width = 800;
    const height = 280;
    const scale = 2;
    const canvas = createCanvas(width * scale, height * scale);
    const ctx = canvas.getContext("2d");
    ctx.scale(scale, scale);

    let primaryColor = "#ff2a6d";
    let glowColor = "rgba(255, 42, 109, 0.4)";
    if (percentage === 100) {
      primaryColor = "#ffd700";
      glowColor = "rgba(255, 215, 0, 0.45)";
    } else if (percentage >= 75) {
      primaryColor = "#ff2a6d";
      glowColor = "rgba(255, 42, 109, 0.4)";
    } else if (percentage >= 50) {
      primaryColor = "#a855f7";
      glowColor = "rgba(168, 85, 247, 0.35)";
    } else if (percentage >= 25) {
      primaryColor = "#3b82f6";
      glowColor = "rgba(59, 130, 246, 0.3)";
    } else {
      primaryColor = "#ef4444";
      glowColor = "rgba(239, 68, 68, 0.4)";
    }

    const bgGrad = ctx.createLinearGradient(0, 0, width, height);
    bgGrad.addColorStop(0, "#10081c");
    bgGrad.addColorStop(0.5, "#1b0d26");
    bgGrad.addColorStop(1, "#090510");
    ctx.fillStyle = bgGrad;
    ctx.beginPath();
    ctx.roundRect(0, 0, width, height, 24);
    ctx.fill();

    ctx.strokeStyle = "rgba(255, 255, 255, 0.08)";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(1, 1, width - 2, height - 2, 24);
    ctx.stroke();

    const radGlow = ctx.createRadialGradient(400, 110, 10, 400, 110, 240);
    radGlow.addColorStop(0, glowColor);
    radGlow.addColorStop(1, "transparent");
    ctx.fillStyle = radGlow;
    ctx.beginPath();
    ctx.arc(400, 110, 240, 0, Math.PI * 2);
    ctx.fill();

    ctx.save();
    ctx.strokeStyle = glowColor;
    ctx.lineWidth = 2.5;
    if (percentage < 25) {
      ctx.beginPath();
      ctx.moveTo(215, 105);
      ctx.lineTo(290, 88);
      ctx.moveTo(510, 88);
      ctx.lineTo(585, 105);
      ctx.setLineDash([5, 5]);
      ctx.stroke();

      ctx.beginPath();
      ctx.strokeStyle = primaryColor;
      ctx.lineWidth = 2;
      ctx.setLineDash([]);
      ctx.moveTo(287, 83);
      ctx.lineTo(295, 93);
      ctx.moveTo(295, 83);
      ctx.lineTo(287, 93);
      ctx.moveTo(507, 83);
      ctx.lineTo(515, 93);
      ctx.moveTo(515, 83);
      ctx.lineTo(507, 93);
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.moveTo(215, 105);
      ctx.quadraticCurveTo(280, 80, 355, 95);
      ctx.moveTo(445, 95);
      ctx.quadraticCurveTo(520, 80, 585, 105);
      ctx.setLineDash([5, 5]);
      ctx.stroke();
    }
    ctx.restore();

    const avatarUrl1 = target1.displayAvatarURL({
      extension: "png",
      size: 256,
    });
    const avatarUrl2 = target2.displayAvatarURL({
      extension: "png",
      size: 256,
    });

    const [avatar1Img, avatar2Img] = await Promise.all([
      loadImage(avatarUrl1).catch(() => null),
      loadImage(avatarUrl2).catch(() => null),
    ]);

    const target1Member = interaction.guild?.members?.cache?.get(target1.id);
    const target2Member = interaction.guild?.members?.cache?.get(target2.id);
    const name1 = getShortDisplayName(target1, target1Member);
    const name2 = getShortDisplayName(target2, target2Member);

    const drawAvatarNode = (img, cx, cy, radius, label) => {
      ctx.save();
      ctx.shadowColor = primaryColor;
      ctx.shadowBlur = 20;
      ctx.strokeStyle = primaryColor;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(cx, cy, radius + 3, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();

      if (img) {
        ctx.save();
        ctx.beginPath();
        ctx.arc(cx, cy, radius, 0, Math.PI * 2);
        ctx.clip();
        ctx.drawImage(img, cx - radius, cy - radius, radius * 2, radius * 2);
        ctx.restore();
      }

      ctx.save();
      ctx.font = "600 15px sans-serif";
      const textWidth = ctx.measureText(label).width;
      const pillW = Math.max(textWidth + 24, 90);
      const pillH = 26;
      const pillX = cx - pillW / 2;
      const pillY = cy + radius + 14;

      ctx.fillStyle = "rgba(255, 255, 255, 0.08)";
      ctx.strokeStyle = "rgba(255, 255, 255, 0.12)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.roundRect(pillX, pillY, pillW, pillH, 13);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = "#ffffff";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(label, cx, pillY + pillH / 2);
      ctx.restore();
    };

    drawAvatarNode(avatar1Img, 150, 105, 62, name1);
    drawAvatarNode(avatar2Img, 650, 105, 62, name2);

    const heartX = 400;
    const heartY = 62;
    const heartSize = 88;

    const heartGrad = ctx.createLinearGradient(
      heartX,
      heartY,
      heartX,
      heartY + heartSize,
    );
    heartGrad.addColorStop(0, "#ffffff");
    heartGrad.addColorStop(0.35, primaryColor);
    heartGrad.addColorStop(1, primaryColor);

    if (percentage < 25) {
      const gap = 3.5;
      const topCurveHeight = heartSize * 0.3;

      ctx.save();
      ctx.shadowColor = primaryColor;
      ctx.shadowBlur = 28;
      ctx.fillStyle = heartGrad;
      ctx.beginPath();
      ctx.moveTo(heartX - gap, heartY + topCurveHeight);
      ctx.bezierCurveTo(
        heartX - gap,
        heartY,
        heartX - heartSize / 2 - gap,
        heartY,
        heartX - heartSize / 2 - gap,
        heartY + topCurveHeight,
      );
      ctx.bezierCurveTo(
        heartX - heartSize / 2 - gap,
        heartY + (heartSize + topCurveHeight) / 2,
        heartX - gap,
        heartY + (heartSize + topCurveHeight) / 1.4,
        heartX - gap,
        heartY + heartSize,
      );
      ctx.lineTo(heartX - gap - 6, heartY + heartSize * 0.72);
      ctx.lineTo(heartX - gap + 5, heartY + heartSize * 0.5);
      ctx.lineTo(heartX - gap - 6, heartY + heartSize * 0.28);
      ctx.lineTo(heartX - gap, heartY + topCurveHeight);
      ctx.closePath();
      ctx.fill();
      ctx.restore();

      const offsetRightY = 3.5;
      ctx.save();
      ctx.shadowColor = primaryColor;
      ctx.shadowBlur = 28;
      ctx.fillStyle = heartGrad;
      ctx.beginPath();
      ctx.moveTo(heartX + gap, heartY + topCurveHeight + offsetRightY);
      ctx.lineTo(heartX + gap - 6, heartY + heartSize * 0.28 + offsetRightY);
      ctx.lineTo(heartX + gap + 5, heartY + heartSize * 0.5 + offsetRightY);
      ctx.lineTo(heartX + gap - 6, heartY + heartSize * 0.72 + offsetRightY);
      ctx.lineTo(heartX + gap, heartY + heartSize + offsetRightY);
      ctx.bezierCurveTo(
        heartX + gap,
        heartY + (heartSize + topCurveHeight) / 1.4 + offsetRightY,
        heartX + heartSize / 2 + gap,
        heartY + (heartSize + topCurveHeight) / 2 + offsetRightY,
        heartX + heartSize / 2 + gap,
        heartY + topCurveHeight + offsetRightY,
      );
      ctx.bezierCurveTo(
        heartX + heartSize / 2 + gap,
        heartY + offsetRightY,
        heartX + gap,
        heartY + offsetRightY,
        heartX + gap,
        heartY + topCurveHeight + offsetRightY,
      );
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    } else {
      const drawHeart = (x, y, size, fill) => {
        ctx.save();
        ctx.shadowColor = primaryColor;
        ctx.shadowBlur = 28;
        ctx.beginPath();
        const topCurveHeight = size * 0.3;
        ctx.moveTo(x, y + topCurveHeight);
        ctx.bezierCurveTo(
          x,
          y,
          x - size / 2,
          y,
          x - size / 2,
          y + topCurveHeight,
        );
        ctx.bezierCurveTo(
          x - size / 2,
          y + (size + topCurveHeight) / 2,
          x,
          y + (size + topCurveHeight) / 1.4,
          x,
          y + size,
        );
        ctx.bezierCurveTo(
          x,
          y + (size + topCurveHeight) / 1.4,
          x + size / 2,
          y + (size + topCurveHeight) / 2,
          x + size / 2,
          y + topCurveHeight,
        );
        ctx.bezierCurveTo(x + size / 2, y, x, y, x, y + topCurveHeight);
        ctx.closePath();
        ctx.fillStyle = fill;
        ctx.fill();
        ctx.restore();
      };

      drawHeart(heartX, heartY, heartSize, heartGrad);
    }

    ctx.save();
    ctx.font = "bold 21px sans-serif";
    ctx.fillStyle = "#ffffff";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.shadowColor = "rgba(0, 0, 0, 0.7)";
    ctx.shadowBlur = 6;
    ctx.fillText(`${percentage}%`, heartX, heartY + heartSize * 0.46);
    ctx.restore();

    const barX = 250;
    const barY = 195;
    const barW = 300;
    const barH = 16;
    const r = 8;

    ctx.fillStyle = "rgba(255, 255, 255, 0.08)";
    ctx.beginPath();
    ctx.roundRect(barX, barY, barW, barH, r);
    ctx.fill();

    if (percentage > 0) {
      const fillW = Math.max((barW * percentage) / 100, r * 2);
      ctx.save();
      ctx.beginPath();
      ctx.roundRect(barX, barY, barW, barH, r);
      ctx.clip();

      const grad = ctx.createLinearGradient(barX, 0, barX + fillW, 0);
      grad.addColorStop(0, primaryColor);
      grad.addColorStop(1, "#ffffff");
      ctx.fillStyle = grad;
      ctx.shadowColor = primaryColor;
      ctx.shadowBlur = 12;
      ctx.fillRect(barX, barY, fillW, barH);
      ctx.restore();

      ctx.save();
      ctx.shadowColor = "#ffffff";
      ctx.shadowBlur = 8;
      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.arc(barX + fillW - 2, barY + barH / 2, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    const imageBuffer = await canvas.toBuffer("image/png");
    const attachment = new AttachmentBuilder(imageBuffer, { name: "ship.png" });

    const shipName =
      name1.slice(0, Math.ceil(name1.length / 2)) +
      name2.slice(Math.floor(name2.length / 2));

    const embedColor =
      percentage === 100
        ? 0xffd700
        : percentage >= 75
          ? 0xff2a6d
          : percentage >= 50
            ? 0xa855f7
            : percentage >= 25
              ? 0x3b82f6
              : 0xef4444;

    await interaction.reply({
      flags: 32768,
      files: [attachment],
      components: [
        {
          type: 17,
          accent_color: embedColor,
          components: [
            {
              type: 10,
              content:
                `### 💘 ${name1}  x  ${name2}\n\n` +
                `> **Ship Name:** \`${shipName}\`\n` +
                `> **Compatibility:** \`${percentage}%\`\n\n` +
                `### ${title}\n` +
                `> *${comment}*`,
            },
            {
              type: 12,
              items: [
                {
                  media: {
                    url: "attachment://ship.png",
                  },
                },
              ],
            },
          ],
        },
      ],
    });
  } catch (err) {
    logger.error("Error in Ship command handler:", err);
    Sentry.captureException(err);
  }
}
