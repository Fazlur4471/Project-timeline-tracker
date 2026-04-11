import { activityRouter } from "@/server/routers/activity";
import { auditLogRouter } from "@/server/routers/audit-log";
import { commentRouter } from "@/server/routers/comment";
import { notificationRouter } from "@/server/routers/notification";
import { projectRouter } from "@/server/routers/project";
import { userRouter } from "@/server/routers/user";
import { createTRPCRouter } from "@/server/trpc";

export const appRouter = createTRPCRouter({
  project: projectRouter,
  activity: activityRouter,
  comment: commentRouter,
  auditLog: auditLogRouter,
  notification: notificationRouter,
  user: userRouter
});

export type AppRouter = typeof appRouter;
