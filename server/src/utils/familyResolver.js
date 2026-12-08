import { RESTJSONErrorCodes } from "discord.js";
import {
  getFullFamilyNetwork,
  removeUserFromFamily,
} from "../services/database.js";

export async function resolveActiveFamilyNetwork(
  guild,
  client,
  serverId,
  targetUserId,
  forceFetch = false,
) {
  let network = await getFullFamilyNetwork(serverId, targetUserId);
  const memberIds = Object.keys(network);
  const userMap = {};
  const staleIds = [];

  await Promise.all(
    memberIds.map(async (id) => {
      if (guild) {
        if (!forceFetch) {
          const cached = guild.members?.cache?.get(id);
          if (cached) {
            userMap[id] = cached;
            return;
          }
        }
        try {
          const fetched = await guild.members.fetch(
            forceFetch ? { user: id, force: true } : id,
          );
          if (fetched) {
            userMap[id] = fetched;
            return;
          }
        } catch (err) {
          if (
            err?.code === RESTJSONErrorCodes.UnknownMember ||
            err?.code === 10007
          ) {
            staleIds.push(id);
            return;
          }
        }
      }

      const fallbackUser =
        (!forceFetch ? client.users?.cache?.get(id) : null) ||
        (await client.users
          .fetch(id, forceFetch ? { force: true } : undefined)
          .catch(() => null));
      if (fallbackUser) {
        userMap[id] = fallbackUser;
      }
    }),
  );

  if (staleIds.length > 0) {
    for (const id of staleIds) {
      await removeUserFromFamily(serverId, id).catch(() => null);
      delete userMap[id];
    }
    network = await getFullFamilyNetwork(serverId, targetUserId);
  }

  return { network, userMap };
}
