export type UserSummary = {
  id: string;
  name: string;
  email: string;
  avatarUrl: string | null;
  role: "ADMIN" | "MANAGER" | "MEMBER";
};

export type ActivityViewModel = {
  id: string;
  title: string;
  description: string | null;
  startDate: Date;
  dueDate: Date;
  completedAt: Date | null;
  status: "TODO" | "IN_PROGRESS" | "REVIEW" | "DONE" | "BLOCKED";
  priority: "LOW" | "MEDIUM" | "HIGH" | "CRITICAL";
  projectId: string;
  assigneeId: string | null;
  parentId: string | null;
  updatedAt: Date;
  project: {
    id: string;
    name: string;
  };
  assignee: UserSummary | null;
  children: Array<{
    id: string;
    title: string;
    status: "TODO" | "IN_PROGRESS" | "REVIEW" | "DONE" | "BLOCKED";
    assignee: UserSummary | null;
  }>;
  comments: Array<{
    id: string;
    content: string;
    createdAt: Date;
    author: UserSummary;
  }>;
  auditLogs: Array<{
    id: string;
    action: string;
    userId: string;
    createdAt: Date;
    oldValue: unknown;
    newValue: unknown;
  }>;
  _count: {
    comments: number;
  };
};

export type ProjectSummary = {
  id: string;
  name: string;
  description: string | null;
  startDate: Date;
  endDate: Date;
  status: "ACTIVE" | "PAUSED" | "COMPLETED" | "ARCHIVED";
  createdAt: Date;
  totalActivities: number;
  completedActivities: number;
  overdueActivities: number;
};
