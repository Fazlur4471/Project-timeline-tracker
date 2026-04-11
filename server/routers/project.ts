import { ActivityStatus, ProjectStatus, Role } from "@prisma/client";
import { z } from "zod";
import { assertRole } from "@/lib/auth";
import { projectInput } from "@/lib/validators";
import { triggerProjectEvent } from "@/server/pusher";
import { createTRPCRouter, protectedProcedure } from "@/server/trpc";

export const projectRouter = createTRPCRouter({
  list: protectedProcedure
    .input(
      z
        .object({
          status: z.nativeEnum(ProjectStatus).optional()
        })
        .optional()
    )
    .query(async ({ ctx, input }) => {
      const projects = await ctx.db.project.findMany({
        where: {
          status: input?.status
        },
        include: {
          activities: {
            include: {
              assignee: true,
              comments: true,
              project: true,
              auditLogs: true,
              children: {
                include: {
                  assignee: true
                }
              },
              _count: {
                select: {
                  comments: true
                }
              }
            },
            orderBy: {
              startDate: "asc"
            }
          }
        },
        orderBy: {
          startDate: "asc"
        }
      });

      return projects.map((project) => ({
        ...project,
        totalActivities: project.activities.length,
        completedActivities: project.activities.filter((activity) => activity.status === ActivityStatus.DONE).length,
        overdueActivities: project.activities.filter(
          (activity) => activity.status !== ActivityStatus.DONE && new Date(activity.dueDate).getTime() < Date.now()
        ).length
      }));
    }),

  create: protectedProcedure.input(projectInput).mutation(async ({ ctx, input }) => {
    assertRole(ctx.user, Role.MANAGER);
    const project = await ctx.db.project.create({ data: input });
    await triggerProjectEvent(project.id, "project.created", { project });
    return project;
  }),

  update: protectedProcedure
    .input(projectInput.extend({ id: z.string().cuid() }))
    .mutation(async ({ ctx, input }) => {
      assertRole(ctx.user, Role.MANAGER);
      const { id, ...data } = input;
      const project = await ctx.db.project.update({
        where: { id },
        data
      });
      await triggerProjectEvent(project.id, "project.updated", { project });
      return project;
    }),

  delete: protectedProcedure
    .input(z.object({ id: z.string().cuid() }))
    .mutation(async ({ ctx, input }) => {
      assertRole(ctx.user, Role.ADMIN);

      const activityIds = (
        await ctx.db.activity.findMany({
          where: { projectId: input.id },
          select: { id: true }
        })
      ).map((activity) => activity.id);

      await ctx.db.$transaction([
        ctx.db.auditLog.deleteMany({ where: { activityId: { in: activityIds } } }),
        ctx.db.comment.deleteMany({ where: { activityId: { in: activityIds } } }),
        ctx.db.activity.deleteMany({ where: { projectId: input.id } }),
        ctx.db.project.delete({ where: { id: input.id } })
      ]);

      await triggerProjectEvent(input.id, "project.deleted", { projectId: input.id });
      return { success: true };
    })
});
