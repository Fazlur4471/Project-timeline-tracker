import { Role } from "@prisma/client";
import { TRPCError } from "@trpc/server";
import { z } from "zod";
import { canEditActivity } from "@/lib/auth";
import { commentInput } from "@/lib/validators";
import { broadcastActivityEvent, notifyMentionedUsers, writeAuditLog } from "@/server/router-helpers";
import { createTRPCRouter, protectedProcedure } from "@/server/trpc";

export const commentRouter = createTRPCRouter({
  list: protectedProcedure
    .input(z.object({ activityId: z.string().cuid() }))
    .query(async ({ ctx, input }) => {
      return ctx.db.comment.findMany({
        where: { activityId: input.activityId },
        include: { author: true },
        orderBy: { createdAt: "asc" }
      });
    }),

  create: protectedProcedure.input(commentInput).mutation(async ({ ctx, input }) => {
    const activity = await ctx.db.activity.findUnique({ where: { id: input.activityId } });
    if (!activity) {
      throw new TRPCError({ code: "NOT_FOUND", message: "Activity not found." });
    }

    const comment = await ctx.db.comment.create({
      data: {
        ...input,
        authorId: ctx.user.id
      },
      include: {
        author: true
      }
    });

    await writeAuditLog({
      activityId: input.activityId,
      userId: ctx.user.id,
      action: "COMMENT_CREATED",
      newValue: { content: input.content }
    });
    await notifyMentionedUsers({
      activityId: activity.id,
      activityTitle: activity.title,
      content: input.content,
      authorId: ctx.user.id
    });
    await broadcastActivityEvent(activity.projectId, "comment.created", { id: activity.id });
    return comment;
  }),

  delete: protectedProcedure
    .input(z.object({ id: z.string().cuid() }))
    .mutation(async ({ ctx, input }) => {
      const comment = await ctx.db.comment.findUnique({
        where: { id: input.id },
        include: {
          activity: true
        }
      });

      if (!comment) {
        throw new TRPCError({ code: "NOT_FOUND", message: "Comment not found." });
      }

      if (ctx.user.role === Role.MEMBER && comment.authorId !== ctx.user.id && !canEditActivity(ctx.user, comment.activity.assigneeId)) {
        throw new TRPCError({ code: "FORBIDDEN", message: "You cannot delete this comment." });
      }

      await ctx.db.comment.delete({ where: { id: input.id } });
      await writeAuditLog({
        activityId: comment.activityId,
        userId: ctx.user.id,
        action: "COMMENT_DELETED",
        oldValue: { content: comment.content }
      });
      await broadcastActivityEvent(comment.activity.projectId, "comment.deleted", { id: comment.activityId });
      return { success: true };
    })
});
