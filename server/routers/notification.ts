import { z } from "zod";
import { createTRPCRouter, protectedProcedure } from "@/server/trpc";

export const notificationRouter = createTRPCRouter({
  list: protectedProcedure.query(async ({ ctx }) => {
    const notifications = await ctx.db.notification.findMany({
      where: {
        userId: ctx.user.id
      },
      orderBy: {
        createdAt: "desc"
      },
      take: 25
    });

    return notifications.map((notification) => ({
      ...notification,
      activityId: notification.link?.startsWith("/activities/") ? notification.link.replace("/activities/", "") : null
    }));
  }),
  markRead: protectedProcedure
    .input(
      z.object({
        id: z.string()
      })
    )
    .mutation(async ({ ctx, input }) => {
      return ctx.db.notification.updateMany({
        where: {
          id: input.id,
          userId: ctx.user.id
        },
        data: {
          readAt: new Date()
        }
      });
    })
});
