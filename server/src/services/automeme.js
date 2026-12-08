import cron from "node-cron";
import { EmbedBuilder } from "discord.js";
import logger from "../utils/logger.js";
import { getAutoMemeConfigs, saveAutoMemeConfig } from "./database.js";
import { EMOJI_IDS } from "../utils/emojis.js";

const SUBREDDITS = [
  "dankmemes",
  "BikiniBottomTwitter",
  "shitposting",
  "memes",
  "wholesomememes",
  "me_irl",
];

const postedMemeUrls = new Set();

function formatUpvotes(num) {
  if (!num) return "0";
  if (num >= 1_000_000)
    return (num / 1_000_000).toFixed(1).replace(/\.0$/, "") + "M";
  if (num >= 1_000) return (num / 1_000).toFixed(1).replace(/\.0$/, "") + "k";
  return num.toString();
}

async function fetchMeme() {
  const subreddit = SUBREDDITS[Math.floor(Math.random() * SUBREDDITS.length)];
  try {
    const res = await fetch(`https://meme-api.com/gimme/${subreddit}/50`);
    if (!res.ok) return null;
    const payload = await res.json();
    const memes = Array.isArray(payload.memes)
      ? payload.memes
      : payload.url
        ? [payload]
        : [];

    const validMemes = memes.filter(
      (m) =>
        m &&
        m.url &&
        !m.nsfw &&
        /\.(jpg|jpeg|png|webp|gif)(\?.*)?$/i.test(m.url.toLowerCase()),
    );
    if (validMemes.length === 0) return null;

    validMemes.sort((a, b) => (b.ups || 0) - (a.ups || 0));

    const topBatch = validMemes.slice(0, Math.min(30, validMemes.length));
    const freshBatch = topBatch.filter((m) => !postedMemeUrls.has(m.url));
    const selectionPool = freshBatch.length > 0 ? freshBatch : topBatch;

    const chosen =
      selectionPool[Math.floor(Math.random() * selectionPool.length)];
    if (chosen?.url) {
      postedMemeUrls.add(chosen.url);
      if (postedMemeUrls.size > 200) {
        const oldest = postedMemeUrls.values().next().value;
        postedMemeUrls.delete(oldest);
      }
    }
    return chosen;
  } catch (err) {
    logger.warn(`Failed to fetch auto-meme: ${err.message}`);
    return null;
  }
}

export function initAutoMemeService(client) {
  cron.schedule("* * * * *", async () => {
    try {
      const configs = await getAutoMemeConfigs();
      if (!configs || configs.length === 0) return;

      const now = Date.now();
      for (const cfg of configs) {
        if (!cfg.enabled || !cfg.channelId || !cfg.nextPostAt) continue;

        if (now >= cfg.nextPostAt) {
          const channel = await client.channels
            .fetch(cfg.channelId)
            .catch(() => null);
          if (!channel) continue;

          const meme = await fetchMeme();
          if (meme) {
            const randomColor = Math.floor(Math.random() * 16777215);
            const embed = new EmbedBuilder()
              .setTitle(
                meme.title.length > 256
                  ? meme.title.substring(0, 253) + "..."
                  : meme.title,
              )
              .setURL(meme.postLink)
              .setImage(meme.url)
              .setColor(randomColor)
              .setFooter({
                text: `AutoMeme • ${formatUpvotes(meme.ups)} ${meme.ups === 1 ? "upvote" : "upvotes"} • r/${meme.subreddit}`,
                iconURL: `https://cdn.discordapp.com/emojis/${EMOJI_IDS.Like}.png`,
              });

            await channel.send({ embeds: [embed] }).catch(() => null);
          }

          const intervalMs = (cfg.intervalHours || 1) * 3600 * 1000;
          let newNextPostAt = (cfg.nextPostAt || now) + intervalMs;
          while (newNextPostAt <= now) {
            newNextPostAt += intervalMs;
          }
          await saveAutoMemeConfig(cfg.serverId, {
            ...cfg,
            nextPostAt: newNextPostAt,
            lastPostedAt: now,
          });
        }
      }
    } catch (err) {
      logger.error("Error in AutoMeme service execution:", err);
    }
  });
}
