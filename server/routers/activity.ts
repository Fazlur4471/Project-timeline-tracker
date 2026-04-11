import { ActivityStatus, NotificationType, Prisma, Role } from "@prisma/client";
import { TRPCError } from "@trpc/server";
import { z } from "zod";
import { assertRole, canEditActivity } from "@/lib/auth";
import { activityFilterInput, activityInput, bulkStatusInput } from "@/lib/validators";
import { broadcastActivityEvent, notifyAssignee, writeAuditLog } from "@/server/router-helpers";
import { createTRPCRouter, protectedProcedure } from "@/server/trpc";

export const activityRouter = createTRPCRouter({
  list: protectedProcedure.input(activityFilterInput.optional()).query(async ({ ctx, input }) => {
    return ctx.db.activity.findMany({
      where: {
        id: input?.activityId,
        projectId: input?.projectId,
        assigneeId: input?.assigneeId,
        status: input?.status ? { in: input.status } : undefined,
        priority: input?.priority ? { in: input.priority } : undefined,
        OR: input?.query
          ? [
              { title: { contains: input.query, mode: "insensitive" } },
              { description: { contains: input.query, mode: "insensitive" } }
            ]
          : undefined,
        startDate: input?.dateRange
          ? {
              gte: input.dateRange.from,
              lte: input.dateRange.to
            }
          : undefined
      },
      include: {
        project: true,
        assignee: true,
        comments: {
          include: {
            author: true
          }
        },
        children: {
          include: {
            assignee: true
          }
        },
        auditLogs: true,
        _count: {
          select: {
            comments: true
          }
        }
      },
      orderBy: [{ dueDate: "asc" }, { updatedAt: "desc" }]
    });
  }),

  create: protectedProcedure.input(activityInput).mutation(async ({ ctx, input }) => {
    assertRole(ctx.user, Role.MANAGER);

    const activity = await ctx.db.activity.create({
      data: input,
      include: {
        assignee: true,
        project: true
      }
    });

    await writeAuditLog({
      activityId: activity.id,
      userId: ctx.user.id,
      action: "ACTIVITY_CREATED",
      newValue: input as Prisma.InputJsonValue
    });
    await broadcastActivityEvent(activity.projectId, "activity.created", activity);
    await notifyAssignee(activity.assigneeId, activity);
    return activity;
  }),

  update: protectedProcedure
    .input(activityInput.partial().extend({ id: z.string().cuid() }))
    .mutation(async ({ ctx, input }) => {
      const existing = await ctx.db.activity.findUnique({ where: { id: input.id } });
      if (!existing) {
        throw new TRPCError({ code: "NOT_FOUND", message: "Activity not found." });
      }

      if (!canEditActivity(ctx.user, existing.assigneeId)) {
        throw new TRPCError({ code: "FORBIDDEN", message: "You cannot edit this activity." });
      }

      const { id, ...data } = input;
      const activity = await ctx.db.activity.update({
        where: { id },
        data,
        include: {
          assignee: true,
          project: true
        }
      });

      await writeAuditLog({
        activityId: activity.id,
        userId: ctx.user.id,
        action: "ACTIVITY_UPDATED",
        oldValue: existing as unknown as Prisma.InputJsonValue,
        newValue: data as Prisma.InputJsonValue
      });

      if (data.assigneeId && data.assigneeId !== existing.assigneeId) {
        await notifyAssignee(data.assigneeId, activity);
      }

      if (activity.status !== ActivityStatus.DONE && new Date(activity.dueDate).getTime() < Date.now() && activity.assigneeId) {
        await ctx.db.notification.create({
          data: {
            userId: activity.assigneeId,
            title: "Activity overdue",
            message: `${activity.title} is overdue.`,
            type: NotificationType.OVERDUE,
            link: `/activities/${activity.id}`
          }
        });
      }

      await broadcastActivityEvent(activity.projectId, "activity.updated", activity);
      return activity;
    }),

  delete: protectedProcedure
    .input(z.object({ id: z.string().cuid() }))
    .mutation(async ({ ctx, input }) => {
      assertRole(ctx.user, Role.MANAGER);
      const activity = await ctx.db.activity.findUnique({ where: { id: input.id } });
      if (!activity) {
        throw new TRPCError({ code: "NOT_FOUND", message: "Activity not found." });
      }

      await ctx.db.$transaction([
        ctx.db.auditLog.deleteMany({ where: { activityId: input.id } }),
        ctx.db.comment.deleteMany({ where: { activityId: input.id } }),
        ctx.db.activity.delete({ where: { id: input.id } })
      ]);

      await broadcastActivityEvent(activity.projectId, "activity.deleted", { id: input.id, projectId: activity.projectId });
      return { success: true };
    }),

  complete: protectedProcedure
    .input(z.object({ id: z.string().cuid() }))
    .mutation(async ({ ctx, input }) => {
      const existing = await ctx.db.activity.findUnique({ where: { id: input.id } });
      if (!existing) {
        throw new TRPCError({ code: "NOT_FOUND", message: "Activity not found." });
      }

      if (!canEditActivity(ctx.user, existing.assigneeId)) {
        throw new TRPCError({ code: "FORBIDDEN", message: "You cannot complete this activity." });
      }

      const activity = await ctx.db.activity.update({
        where: { id: input.id },
        data: {
          status: ActivityStatus.DONE,
          completedAt: new Date()
        }
      });

      await writeAuditLog({
        activityId: activity.id,
        userId: ctx.user.id,
        action: "ACTIVITY_COMPLETED",
        oldValue: { status: existing.status } as Prisma.InputJsonValue,
        newValue: { status: ActivityStatus.DONE, completedAt: activity.completedAt } as Prisma.InputJsonValue
      });
      await broadcastActivityEvent(activity.projectId, "activity.completed", activity);
      return activity;
    }),

  bulkUpdateStatus: protectedProcedure.input(bulkStatusInput).mutation(async ({ ctx, input }) => {
    assertRole(ctx.user, Role.MANAGER);

    const activities = await ctx.db.activity.findMany({
      where: {
        id: { in: input.ids }
      }
    });

    await ctx.db.activity.updateMany({
      where: { id: { in: input.ids } },
      data: {
        status: input.status,
        completedAt: input.status === ActivityStatus.DONE ? new Date() : null
      }
    });

    await Promise.all(
      activities.map(async (activity) => {
        await writeAuditLog({
          activityId: activity.id,
          userId: ctx.user.id,
          action: "ACTIVITY_BULK_STATUS_UPDATED",
          oldValue: { status: activity.status } as Prisma.InputJsonValue,
          newValue: { status: input.status } as Prisma.InputJsonValue
        });
        await broadcastActivityEvent(activity.projectId, "activity.updated", { id: activity.id, status: input.status });
      })
    );

    return { success: true };
  })
});
