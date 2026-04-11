import { ActivityStatus, NotificationType, type UserPreference } from "@prisma/client";
import { Resend } from "resend";
import { db } from "@/server/db";

const resend = process.env.RESEND_API_KEY ? new Resend(process.env.RESEND_API_KEY) : null;

export async function createInAppNotification(input: {
  userId: string;
  title: string;
  message: string;
  type: NotificationType;
  link?: string;
}) {
  return db.notification.create({ data: input });
}

export async function sendAssignmentEmail(email: string, activityTitle: string) {
  if (!resend) {
    return;
  }

  await resend.emails.send({
    from: "Timeline Tracker <noreply@timeline.local>",
    to: email,
    subject: `Assigned: ${activityTitle}`,
    html: `<p>You were assigned <strong>${activityTitle}</strong>.</p>`
  });
}

export async function sendMentionEmail(email: string, activityTitle: string) {
  if (!resend) {
    return;
  }

  await resend.emails.send({
    from: "Timeline Tracker <noreply@timeline.local>",
    to: email,
    subject: `Mentioned on ${activityTitle}`,
    html: `<p>You were mentioned in a comment on <strong>${activityTitle}</strong>.</p>`
  });
}

export async function postSlackNotification(
  preferences: Pick<UserPreference, "slackNotifications" | "slackWebhookUrl"> | null,
  message: string
) {
  const webhookUrl = preferences?.slackWebhookUrl || process.env.SLACK_WEBHOOK_URL;
  if (!preferences?.slackNotifications || !webhookUrl) {
    return;
  }

  await fetch(webhookUrl, {
    method: "POST",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify({ text: message })
  });
}

export async function notifyOverdueActivities() {
  const overdueActivities = await db.activity.findMany({
    where: {
      status: {
        not: ActivityStatus.DONE
      },
      dueDate: {
        lt: new Date()
      },
      assigneeId: {
        not: null
      }
    },
    include: {
      assignee: {
        include: {
          preferences: true
        }
      }
    }
  });

  await Promise.all(
    overdueActivities.map(async (activity) => {
      if (!activity.assignee) {
        return;
      }

      await createInAppNotification({
        userId: activity.assignee.id,
        title: "Activity overdue",
        message: `${activity.title} is overdue and needs a new date or status update.`,
        type: NotificationType.OVERDUE,
        link: `/activities/${activity.id}`
      });

      if (resend) {
        await resend.emails.send({
          from: "Timeline Tracker <noreply@timeline.local>",
          to: activity.assignee.email,
          subject: `Overdue: ${activity.title}`,
          html: `<p><strong>${activity.title}</strong> is overdue.</p>`
        });
      }

      await postSlackNotification(activity.assignee.preferences, `Overdue: ${activity.title}`);
    })
  );
}
