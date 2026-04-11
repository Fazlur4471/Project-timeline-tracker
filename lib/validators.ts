import { ActivityStatus, Priority, ProjectStatus, Role } from "@prisma/client";
import { z } from "zod";

export const projectInput = z.object({
  name: z.string().min(2).max(120),
  description: z.string().max(1000).optional().nullable(),
  startDate: z.coerce.date(),
  endDate: z.coerce.date(),
  status: z.nativeEnum(ProjectStatus).default(ProjectStatus.ACTIVE)
});

export const activityInput = z.object({
  title: z.string().min(2).max(160),
  description: z.string().max(5000).optional().nullable(),
  startDate: z.coerce.date(),
  dueDate: z.coerce.date(),
  status: z.nativeEnum(ActivityStatus).default(ActivityStatus.TODO),
  priority: z.nativeEnum(Priority).default(Priority.MEDIUM),
  projectId: z.string().cuid(),
  assigneeId: z.string().cuid().optional().nullable(),
  parentId: z.string().cuid().optional().nullable()
});

export const activityFilterInput = z.object({
  projectId: z.string().cuid().optional(),
  activityId: z.string().cuid().optional(),
  assigneeId: z.string().cuid().optional(),
  status: z.array(z.nativeEnum(ActivityStatus)).optional(),
  priority: z.array(z.nativeEnum(Priority)).optional(),
  query: z.string().optional(),
  dateRange: z
    .object({
      from: z.coerce.date(),
      to: z.coerce.date()
    })
    .optional()
});

export const commentInput = z.object({
  activityId: z.string().cuid(),
  content: z.string().min(1).max(4000)
});

export const roleUpdateInput = z.object({
  userId: z.string().cuid(),
  role: z.nativeEnum(Role)
});

export const bulkStatusInput = z.object({
  ids: z.array(z.string().cuid()).min(1),
  status: z.nativeEnum(ActivityStatus)
});
