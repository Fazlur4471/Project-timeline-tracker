import { z } from "zod";
import { createTRPCRouter, protectedProcedure } from "@/server/trpc";

export const auditLogRouter = createTRPCRouter({
  list: protectedProcedure
    .input(z.object({ activityId: z.string().cuid() }))
    .query(async ({ ctx, input }) => {
      const logs = await ctx.db.auditLog.findMany({
        where: { activityId: input.activityId },
        orderBy: { createdAt: "desc" }
      });

      const userIds = Array.from(new Set(logs.map((log) => log.userId)));
      const users = await ctx.db.user.findMany({
        where: { id: { in: userIds } },
        select: { id: true, name: true, avatarUrl: true }
      });

      const usersById = Object.fromEntries(users.map((user) => [user.id, user]));

      return logs.map((log) => ({
        ...log,
        actor: usersById[log.userId] ?? null
      }));
    })
});
