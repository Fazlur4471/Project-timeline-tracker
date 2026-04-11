import { createTRPCRouter } from "@/server/trpc";
import { activityRouter } from "@/server/routers/activity";
import { auditLogRouter } from "@/server/routers/audit-log";
import { commentRouter } from "@/server/routers/comment";
import { notificationRouter } from "@/server/routers/notification";
import { projectRouter } from "@/server/routers/project";
import { userRouter } from "@/server/routers/user";

export const appRouter = createTRPCRouter({
  project: projectRouter,
  activity: activityRouter,
  comment: commentRouter,
  auditLog: auditLogRouter,
  user: userRouter,
  notification: notificationRouter
});

export type AppRouter = typeof appRouter;
