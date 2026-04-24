import { NotificationType, Prisma, type Activity, type UserPreference } from "@prisma/client";
import {
  createInAppNotification,
  postSlackNotification,
  sendAssignmentEmail,
  sendMentionEmail
} from "@/lib/notifications";
import { db } from "@/server/db";
import { triggerProjectEvent } from "@/server/pusher";

export async function writeAuditLog(input: {
  activityId: string;
  userId: string;
  action: string;
  oldValue?: Prisma.InputJsonValue | null;
  newValue?: Prisma.InputJsonValue | null;
}) {
  const normalizeJson = (value: Prisma.InputJsonValue | null | undefined) =>
    value === null ? Prisma.JsonNull : value;

  return db.auditLog.create({
    data: {
      activityId: input.activityId,
      userId: input.userId,
      action: input.action,
      oldValue: normalizeJson(input.oldValue),
      newValue: normalizeJson(input.newValue)
    }
  });
}

export async function broadcastActivityEvent(projectId: string, type: string, activity: Partial<Activity>) {
  await triggerProjectEvent(projectId, type, { activity });
}

export async function notifyAssignee(assigneeId: string | null | undefined, activity: Pick<Activity, "id" | "title">) {
  if (!assigneeId) {
    return;
  }

  const user = await db.user.findUnique({
    where: { id: assigneeId },
    include: { preferences: true }
  });

  if (!user) {
    return;
  }

  await createInAppNotification({
    userId: assigneeId,
    title: "Activity assigned",
    message: `You were assigned ${activity.title}.`,
    type: NotificationType.ASSIGNED,
    link: `/activities/${activity.id}`
  });
  await sendAssignmentEmail(user.email, activity.title);
  await postSlackNotification(user.preferences as Pick<UserPreference, "slackNotifications" | "slackWebhookUrl"> | null, `Assigned: ${activity.title}`);
}

function normalizeMentionKey(value: string) {
  return value.trim().replace(/^@/, "").toLowerCase();
}

export async function notifyMentionedUsers(params: {
  activityId: string;
  activityTitle: string;
  content: string;
  authorId: string;
}) {
  const mentionKeys = Array.from(new Set((params.content.match(/@([\w.-]+)/g) ?? []).map((token) => normalizeMentionKey(token))));

  if (mentionKeys.length === 0) {
    return;
  }

  const users = await db.user.findMany({
    where: {
      NOT: { id: params.authorId }
    },
    include: { preferences: true }
  });

  const matchedUsers = users.filter((user) => {
    const emailLocalPart = user.email.split("@")[0]?.toLowerCase() ?? "";
    const normalizedName = user.name.toLowerCase().replace(/\s+/g, "");

    return mentionKeys.some(
      (key) =>
        user.email.toLowerCase() === key ||
        emailLocalPart.startsWith(key) ||
        normalizedName.includes(key.replace(/[^a-z0-9]/g, ""))
    );
  });

  await Promise.all(
    matchedUsers.map(async (user) => {
      await createInAppNotification({
        userId: user.id,
        title: "Mentioned in comment",
        message: `You were mentioned on ${params.activityTitle}.`,
        type: NotificationType.MENTION,
        link: `/activities/${params.activityId}`
      });
      await sendMentionEmail(user.email, params.activityTitle);
      await postSlackNotification(user.preferences as Pick<UserPreference, "slackNotifications" | "slackWebhookUrl"> | null, `Mentioned on ${params.activityTitle}`);
    })
  );
}
