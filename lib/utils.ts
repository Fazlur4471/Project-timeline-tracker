import { ActivityStatus, Priority, ProjectStatus, Role } from "@prisma/client";
import { type ClassValue, clsx } from "clsx";
import { format, formatDistanceToNowStrict, isPast } from "date-fns";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatDate(date: Date | string, pattern = "dd MMM yyyy") {
  return format(new Date(date), pattern);
}

export function relativeDate(date: Date | string) {
  return formatDistanceToNowStrict(new Date(date), { addSuffix: true });
}

export const formatRelativeDate = relativeDate;

export function isOverdue(date: Date | string, status?: ActivityStatus) {
  return status !== ActivityStatus.DONE && isPast(new Date(date));
}

export const roleRank: Record<Role, number> = {
  ADMIN: 3,
  MANAGER: 2,
  MEMBER: 1
};

export const roleLabels: Record<Role, string> = {
  ADMIN: "Admin",
  MANAGER: "Manager",
  MEMBER: "Member"
};

export const statusLabels: Record<ActivityStatus, string> = {
  TODO: "Todo",
  IN_PROGRESS: "In Progress",
  REVIEW: "Review",
  DONE: "Done",
  BLOCKED: "Blocked"
};

export const priorityLabels: Record<Priority, string> = {
  LOW: "Low",
  MEDIUM: "Medium",
  HIGH: "High",
  CRITICAL: "Critical"
};

export const projectStatusLabels: Record<ProjectStatus, string> = {
  ACTIVE: "Active",
  PAUSED: "Paused",
  COMPLETED: "Completed",
  ARCHIVED: "Archived"
};

export function groupBy<T, K extends PropertyKey>(items: T[], keyGetter: (item: T) => K) {
  return items.reduce(
    (accumulator, item) => {
      const key = keyGetter(item);
      accumulator[key] ??= [];
      accumulator[key].push(item);
      return accumulator;
    },
    {} as Record<K, T[]>
  );
}
