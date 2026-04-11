"use client";

import { formatRelativeDate } from "@/lib/utils";
import type { ActivityViewModel, UserSummary } from "@/types/view-models";

function stringifyValue(value: unknown) {
  if (!value) {
    return "";
  }

  try {
    return JSON.stringify(value).slice(0, 180);
  } catch {
    return "";
  }
}

export function AuditLogList({
  activity,
  users
}: {
  activity: ActivityViewModel;
  users: UserSummary[];
}) {
  return (
    <div className="space-y-3">
      {activity.auditLogs.length ? (
        activity.auditLogs.map((log) => {
          const user = users.find((item) => item.id === log.userId);
          return (
            <div key={log.id} className="rounded-2xl border p-4">
              <div className="flex items-center justify-between gap-3">
                <p className="font-medium">{log.action}</p>
                <p className="text-xs text-muted-foreground">{formatRelativeDate(log.createdAt)}</p>
              </div>
              <p className="mt-2 text-sm text-muted-foreground">{user?.name ?? "Unknown user"}</p>
              {log.oldValue ? <p className="mt-2 text-xs text-muted-foreground">Before: {stringifyValue(log.oldValue)}</p> : null}
              {log.newValue ? <p className="mt-1 text-xs text-muted-foreground">After: {stringifyValue(log.newValue)}</p> : null}
            </div>
          );
        })
      ) : (
        <p className="text-sm text-muted-foreground">No audit entries yet.</p>
      )}
    </div>
  );
}
