import { Role } from "@prisma/client";
import { z } from "zod";
import { assertRole } from "@/lib/auth";
import { roleUpdateInput } from "@/lib/validators";
import { createTRPCRouter, protectedProcedure } from "@/server/trpc";

export const userRouter = createTRPCRouter({
  me: protectedProcedure.query(async ({ ctx }) => {
    return ctx.db.user.findUnique({
      where: { id: ctx.user.id },
      include: {
        preferences: true,
        notifications: {
          orderBy: { createdAt: "desc" },
          take: 10
        }
      }
    });
  }),

  list: protectedProcedure.query(async ({ ctx }) => {
    assertRole(ctx.user, Role.MEMBER);
    return ctx.db.user.findMany({
      include: { preferences: true },
      orderBy: { name: "asc" }
    });
  }),

  updateRole: protectedProcedure.input(roleUpdateInput).mutation(async ({ ctx, input }) => {
    assertRole(ctx.user, Role.ADMIN);
    return ctx.db.user.update({
      where: { id: input.userId },
      data: { role: input.role }
    });
  }),

  updateProfile: protectedProcedure
    .input(
      z.object({
        name: z.string().min(2).max(120),
        avatarUrl: z.string().url().optional().nullable()
      })
    )
    .mutation(async ({ ctx, input }) => {
      return ctx.db.user.update({
        where: { id: ctx.user.id },
        data: input
      });
    }),

  updatePreferences: protectedProcedure
    .input(
      z.object({
        emailNotifications: z.boolean(),
        slackNotifications: z.boolean(),
        slackWebhookUrl: z.string().url().optional().nullable()
      })
    )
    .mutation(async ({ ctx, input }) => {
      return ctx.db.userPreference.upsert({
        where: { userId: ctx.user.id },
        update: input,
        create: {
          userId: ctx.user.id,
          ...input
        }
      });
    }),

  markNotificationRead: protectedProcedure
    .input(z.object({ notificationId: z.string().cuid() }))
    .mutation(async ({ ctx, input }) => {
      await ctx.db.notification.updateMany({
        where: { id: input.notificationId, userId: ctx.user.id },
        data: { readAt: new Date() }
      });

      return { success: true };
    })
});
