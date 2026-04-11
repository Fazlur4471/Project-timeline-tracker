import { ActivityStatus, Priority, ProjectStatus, type Prisma } from "@prisma/client";
import { z } from "zod";

import { db } from "@/server/db";
import { triggerProjectEvent } from "@/server/pusher";

export const activityFiltersSchema = z.object({
  projectId: z.string().optional(),
  assigneeId: z.string().optional(),
  status: z.nativeEnum(ActivityStatus).optional(),
  priority: z.nativeEnum(Priority).optional(),
  dateRange: z
    .object({
      start: z.coerce.date(),
      end: z.coerce.date()
    })
    .optional(),
  search: z.string().optional(),
  includeCompleted: z.boolean().default(true)
});

export const projectInputSchema = z.object({
  name: z.string().min(2),
  description: z.string().optional(),
  startDate: z.coerce.date(),
  endDate: z.coerce.date(),
  status: z.nativeEnum(ProjectStatus).default(ProjectStatus.ACTIVE)
});

export const activityInputSchema = z.object({
  title: z.string().min(2),
  description: z.string().optional(),
  startDate: z.coerce.date(),
  dueDate: z.coerce.date(),
  status: z.nativeEnum(ActivityStatus).default(ActivityStatus.TODO),
  priority: z.nativeEnum(Priority).default(Priority.MEDIUM),
  projectId: z.string(),
  assigneeId: z.string().nullable().optional(),
  parentId: z.string().nullable().optional()
});

export const activityDetailInclude = {
  project: true,
  assignee: true,
  children: {
    include: {
      assignee: true
    }
  },
  comments: {
    include: {
      author: true
    },
    orderBy: {
      createdAt: "asc"
    }
  },
  auditLogs: {
    orderBy: {
      createdAt: "desc"
    }
  },
  _count: {
    select: {
      comments: true
    }
  }
} satisfies Prisma.ActivityInclude;

export async function writeActivityAuditLog(input: {
  activityId: string;
  userId: string;
  action: string;
  oldValue?: Prisma.InputJsonValue;
  newValue?: Prisma.InputJsonValue;
}) {
  await db.auditLog.create({
    data: {
      activityId: input.activityId,
      userId: input.userId,
      action: input.action,
      oldValue: input.oldValue,
      newValue: input.newValue
    }
  });
}

export async function broadcastProjectMutation(input: {
  projectId: string;
  entity: string;
  action: string;
  id: string;
}) {
  await triggerProjectEvent(input.projectId, `${input.entity}.${input.action}`, {
    id: input.id,
    projectId: input.projectId,
    action: input.action,
    entity: input.entity,
    updatedAt: new Date().toISOString()
  });
}

export function extractMentionKeys(content: string) {
  return [...content.matchAll(/@([\w.-]+)/g)].map((match) => match[1].toLowerCase());
}
