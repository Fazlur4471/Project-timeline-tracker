import {
  ActivityStatus,
  NotificationType,
  Priority,
  ProjectStatus,
  PrismaClient,
  Role
} from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  await prisma.notification.deleteMany();
  await prisma.userPreference.deleteMany();
  await prisma.auditLog.deleteMany();
  await prisma.comment.deleteMany();
  await prisma.activity.deleteMany();
  await prisma.project.deleteMany();
  await prisma.userPreference.deleteMany();
  await prisma.user.deleteMany();

  const [admin, manager, member] = await Promise.all([
    prisma.user.create({
      data: {
        clerkId: "clerk_admin_demo",
        name: "Avery Quinn",
        email: "avery@example.com",
        role: Role.ADMIN,
        avatarUrl: "https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=300&q=80",
        preferences: {
          create: {
            emailNotifications: true,
<<<<<<< HEAD
            slackNotifications: true,
            slackWebhookUrl: "https://hooks.slack.com/services/demo/admin"
=======
            slackNotifications: true
>>>>>>> origin/codex-handoff-runbook-fixes
          }
        }
      }
    }),
    prisma.user.create({
      data: {
        clerkId: "clerk_manager_demo",
        name: "Mason Hart",
        email: "mason@example.com",
        role: Role.MANAGER,
        avatarUrl: "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=300&q=80",
        preferences: {
          create: {
            emailNotifications: true,
            slackNotifications: false
          }
        }
      }
    }),
    prisma.user.create({
      data: {
        clerkId: "clerk_member_demo",
        name: "Nina Patel",
        email: "nina@example.com",
        role: Role.MEMBER,
        avatarUrl: "https://images.unsplash.com/photo-1438761681033-6461ffad8d80?auto=format&fit=crop&w=300&q=80",
        preferences: {
          create: {
            emailNotifications: true,
            slackNotifications: false
          }
        }
      }
    })
  ]);

  const projectAlpha = await prisma.project.create({
    data: {
      name: "Launch Readiness",
      description: "Cross-functional release planning and readiness tracking.",
      startDate: new Date("2026-04-01"),
      endDate: new Date("2026-06-30"),
      status: ProjectStatus.ACTIVE
    }
  });

  const projectBeta = await prisma.project.create({
    data: {
      name: "Platform Migration",
      description: "Internal tooling migration across infra and apps teams.",
      startDate: new Date("2026-04-15"),
      endDate: new Date("2026-07-15"),
      status: ProjectStatus.ACTIVE
    }
  });

  const activitySeeds = [
    {
      title: "Finalize launch scope",
      description: "Align teams on launch scope and must-have deliverables.",
      startDate: new Date("2026-04-01"),
      dueDate: new Date("2026-04-08"),
      status: ActivityStatus.DONE,
      priority: Priority.HIGH,
      completedAt: new Date("2026-04-08"),
      projectId: projectAlpha.id,
      assigneeId: manager.id
    },
    {
      title: "Prepare QA checklist",
      description: "Document functional and regression checks.",
      startDate: new Date("2026-04-03"),
      dueDate: new Date("2026-04-12"),
      status: ActivityStatus.IN_PROGRESS,
      priority: Priority.MEDIUM,
      projectId: projectAlpha.id,
      assigneeId: member.id
    },
    {
      title: "Stakeholder review",
      description: "Review launch updates with leadership.",
      startDate: new Date("2026-04-10"),
      dueDate: new Date("2026-04-18"),
      status: ActivityStatus.REVIEW,
      priority: Priority.HIGH,
      projectId: projectAlpha.id,
      assigneeId: admin.id
    },
    {
      title: "Launch communications",
      description: "Coordinate internal and external messaging.",
      startDate: new Date("2026-04-14"),
      dueDate: new Date("2026-04-25"),
      status: ActivityStatus.TODO,
      priority: Priority.MEDIUM,
      projectId: projectAlpha.id,
      assigneeId: manager.id
    },
    {
      title: "Support staffing plan",
      description: "Ensure support coverage for launch week.",
      startDate: new Date("2026-04-20"),
      dueDate: new Date("2026-05-01"),
      status: ActivityStatus.BLOCKED,
      priority: Priority.CRITICAL,
      projectId: projectAlpha.id,
      assigneeId: admin.id
    },
    {
      title: "Migration inventory",
      description: "Identify all services and owners affected by the migration.",
      startDate: new Date("2026-04-15"),
      dueDate: new Date("2026-04-22"),
      status: ActivityStatus.DONE,
      priority: Priority.HIGH,
      completedAt: new Date("2026-04-22"),
      projectId: projectBeta.id,
      assigneeId: manager.id
    },
    {
      title: "Database cutover plan",
      description: "Create the step-by-step production cutover checklist.",
      startDate: new Date("2026-04-21"),
      dueDate: new Date("2026-05-05"),
      status: ActivityStatus.IN_PROGRESS,
      priority: Priority.CRITICAL,
      projectId: projectBeta.id,
      assigneeId: admin.id
    },
    {
      title: "SDK compatibility audit",
      description: "Verify downstream consumers are ready for the new platform.",
      startDate: new Date("2026-04-23"),
      dueDate: new Date("2026-05-10"),
      status: ActivityStatus.TODO,
      priority: Priority.HIGH,
      projectId: projectBeta.id,
      assigneeId: member.id
    },
    {
      title: "Monitoring dashboard refresh",
      description: "Update dashboards and alert thresholds for the target platform.",
      startDate: new Date("2026-05-01"),
      dueDate: new Date("2026-05-16"),
      status: ActivityStatus.REVIEW,
      priority: Priority.MEDIUM,
      projectId: projectBeta.id,
      assigneeId: manager.id
    },
    {
      title: "Run shadow traffic tests",
      description: "Exercise target environment under mirrored traffic.",
      startDate: new Date("2026-05-03"),
      dueDate: new Date("2026-05-22"),
      status: ActivityStatus.TODO,
      priority: Priority.HIGH,
      projectId: projectBeta.id,
      assigneeId: admin.id
    },
    {
      title: "Launch rehearsal",
      description: "Practice the launch runbook with the delivery team.",
      startDate: new Date("2026-05-12"),
      dueDate: new Date("2026-05-20"),
      status: ActivityStatus.TODO,
      priority: Priority.HIGH,
      projectId: projectAlpha.id,
      assigneeId: member.id
    },
    {
      title: "Post-launch retrospective",
      description: "Capture lessons and follow-up actions.",
      startDate: new Date("2026-06-10"),
      dueDate: new Date("2026-06-18"),
      status: ActivityStatus.TODO,
      priority: Priority.MEDIUM,
      projectId: projectAlpha.id,
      assigneeId: manager.id
    },
    {
      title: "Migration dry run",
      description: "Run through the cutover plan in staging.",
      startDate: new Date("2026-05-18"),
      dueDate: new Date("2026-05-30"),
      status: ActivityStatus.IN_PROGRESS,
      priority: Priority.CRITICAL,
      projectId: projectBeta.id,
      assigneeId: member.id
    },
    {
      title: "Backout procedure review",
      description: "Validate rollback options with operations and product.",
      startDate: new Date("2026-05-25"),
      dueDate: new Date("2026-06-02"),
      status: ActivityStatus.BLOCKED,
      priority: Priority.HIGH,
      projectId: projectBeta.id,
      assigneeId: admin.id
    },
    {
      title: "Cutover sign-off",
      description: "Formal sign-off from engineering and support leads.",
      startDate: new Date("2026-06-05"),
      dueDate: new Date("2026-06-12"),
      status: ActivityStatus.TODO,
      priority: Priority.CRITICAL,
      projectId: projectBeta.id,
      assigneeId: manager.id
    }
  ];

  const activities = [];

  for (const seed of activitySeeds) {
    const activity = await prisma.activity.create({ data: seed });
    activities.push(activity);
  }

  await prisma.activity.update({
    where: { id: activities[10].id },
    data: {
      parentId: activities[3].id
    }
  });

  await prisma.activity.update({
    where: { id: activities[13].id },
    data: {
      parentId: activities[6].id
    }
  });

  const commentPairs = [
    [activities[1], admin, "Please tag @nina once the checklist is ready for review."],
    [activities[4], manager, "Blocked on support headcount confirmation from ops."],
    [activities[6], member, "Drafted the first pass. @avery can you review the cutover steps?"],
    [activities[8], admin, "Alert tuning looks good. Need final dashboard screenshots."],
    [activities[12], manager, "Dry run uncovered two schema sync issues."]
  ] as const;

  for (const [activity, author, content] of commentPairs) {
    await prisma.comment.create({
      data: {
        activityId: activity.id,
        authorId: author.id,
        content
      }
    });
  }

  for (const activity of activities) {
    await prisma.auditLog.create({
      data: {
        activityId: activity.id,
        userId: activity.assigneeId ?? admin.id,
        action: "seed.activity.create",
        newValue: activity
      }
    });
  }

  await prisma.notification.createMany({
    data: [
      {
        userId: member.id,
        type: NotificationType.MENTION,
        title: "Mentioned in QA checklist",
        message: "Avery Quinn mentioned you in a comment.",
        link: `/activities/${activities[1].id}`
      },
      {
        userId: admin.id,
        type: NotificationType.MENTION,
        title: "Mentioned in cutover plan",
        message: "Nina Patel mentioned you in a comment.",
        link: `/activities/${activities[6].id}`
      },
      {
        userId: admin.id,
        type: NotificationType.OVERDUE,
        title: "Activity overdue",
<<<<<<< HEAD
        message: '"Support staffing plan" is overdue.',
=======
        message: "\"Support staffing plan\" is overdue.",
>>>>>>> origin/codex-handoff-runbook-fixes
        link: `/activities/${activities[4].id}`
      }
    ]
  });
}

main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (error) => {
    console.error(error);
    await prisma.$disconnect();
    process.exit(1);
  });
