import type { inferRouterInputs, inferRouterOutputs } from "@trpc/server";
import type {
  Activity,
  ActivityStatus,
  AuditLog,
  Comment,
  Notification,
  Priority,
  Project,
  ProjectStatus,
  Role,
  User
} from "@prisma/client";

import type { AppRouter } from "@/server/routers";

export type RouterInputs = inferRouterInputs<AppRouter>;
export type RouterOutputs = inferRouterOutputs<AppRouter>;
export type ActivityListOutput = RouterOutputs["activity"]["list"];
export type ProjectListOutput = RouterOutputs["project"]["list"];

export type AppUser = User;
export type AppRole = Role;
export type AppProject = Project;
export type AppProjectStatus = ProjectStatus;
export type AppActivity = Activity;
export type AppActivityStatus = ActivityStatus;
export type AppPriority = Priority;
export type AppComment = Comment;
export type AppAuditLog = AuditLog;
export type AppNotification = Notification;
