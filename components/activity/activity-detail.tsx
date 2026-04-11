"use client";

import { useEffect, useState } from "react";
import { ActivityStatus, Priority } from "@prisma/client";

import { CommentThread } from "@/components/activity/comment-thread";
import { AuditLogList } from "@/components/activity/audit-log-list";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Drawer } from "@/components/ui/drawer";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { useActivityPresence } from "@/hooks/use-activity-presence";
import { formatDate } from "@/lib/utils";
import { api } from "@/lib/trpc";
import type { ActivityViewModel, UserSummary } from "@/types/view-models";

const statusOptions = Object.values(ActivityStatus).map((value) => ({ value, label: value.replace("_", " ") }));
const priorityOptions = Object.values(Priority).map((value) => ({ value, label: value }));

function ActivityDetailContent({
  activity,
  users
}: {
  activity: ActivityViewModel;
  users: UserSummary[];
}) {
  const editors = useActivityPresence(activity.id);
  const utils = api.useUtils();
  const updateActivity = api.activity.update.useMutation({
    onSuccess: async () => {
      await utils.activity.list.invalidate();
    }
  });
  const completeActivity = api.activity.complete.useMutation({
    onSuccess: async () => {
      await utils.activity.list.invalidate();
    }
  });

  const [form, setForm] = useState({
    title: activity.title,
    description: activity.description ?? "",
    startDate: formatDate(activity.startDate, "yyyy-MM-dd"),
    dueDate: formatDate(activity.dueDate, "yyyy-MM-dd"),
    status: activity.status,
    priority: activity.priority,
    assigneeId: activity.assigneeId ?? ""
  });

  useEffect(() => {
    setForm({
      title: activity.title,
      description: activity.description ?? "",
      startDate: formatDate(activity.startDate, "yyyy-MM-dd"),
      dueDate: formatDate(activity.dueDate, "yyyy-MM-dd"),
      status: activity.status,
      priority: activity.priority,
      assigneeId: activity.assigneeId ?? ""
    });
  }, [activity]);

  async function saveChanges() {
    await updateActivity.mutateAsync({
      id: activity.id,
      title: form.title,
      description: form.description,
      startDate: new Date(form.startDate),
      dueDate: new Date(form.dueDate),
      status: form.status,
      priority: form.priority,
      assigneeId: form.assigneeId || null
    });
  }

  return (
    <div className="space-y-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="font-display text-2xl font-semibold">{activity.title}</h2>
          <p className="mt-1 text-sm text-muted-foreground">{activity.project.name}</p>
        </div>
        <Badge>{activity.status}</Badge>
      </div>
      {editors.length > 0 ? (
        <div className="rounded-2xl border border-secondary/30 bg-secondary/10 p-3 text-sm">
          {editors.length === 1 ? `${editors[0]?.name} is editing` : `${editors.length} users are editing`}
        </div>
      ) : null}
      <Card>
        <CardHeader>
          <CardTitle>Edit Activity</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <Input value={form.title} onChange={(event) => setForm((current) => ({ ...current, title: event.target.value }))} />
          <Textarea
            value={form.description}
            onChange={(event) => setForm((current) => ({ ...current, description: event.target.value }))}
          />
          <div className="grid gap-3 md:grid-cols-2">
            <Input
              type="date"
              value={form.startDate}
              onChange={(event) => setForm((current) => ({ ...current, startDate: event.target.value }))}
            />
            <Input
              type="date"
              value={form.dueDate}
              onChange={(event) => setForm((current) => ({ ...current, dueDate: event.target.value }))}
            />
          </div>
          <div className="grid gap-3 md:grid-cols-3">
            <Select
              options={statusOptions}
              value={form.status}
              onChange={(event) => setForm((current) => ({ ...current, status: event.target.value as ActivityViewModel["status"] }))}
            />
            <Select
              options={priorityOptions}
              value={form.priority}
              onChange={(event) => setForm((current) => ({ ...current, priority: event.target.value as ActivityViewModel["priority"] }))}
            />
            <Select
              options={[{ value: "", label: "Unassigned" }, ...users.map((user) => ({ value: user.id, label: user.name }))]}
              value={form.assigneeId}
              onChange={(event) => setForm((current) => ({ ...current, assigneeId: event.target.value }))}
            />
          </div>
          <div className="flex flex-wrap gap-3">
            <Button onClick={saveChanges} disabled={updateActivity.isPending}>
              Save Changes
            </Button>
            <Button variant="secondary" onClick={() => completeActivity.mutate({ id: activity.id })} disabled={completeActivity.isPending}>
              Mark Complete
            </Button>
          </div>
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle>Sub-tasks</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {activity.children.length ? (
            activity.children.map((child) => (
              <div key={child.id} className="flex items-center justify-between rounded-2xl border p-4">
                <div className="flex items-center gap-3">
                  {child.assignee ? (
                    <Avatar alt={child.assignee.name} fallback={child.assignee.name} src={child.assignee.avatarUrl} className="h-8 w-8" />
                  ) : null}
                  <div>
                    <p className="font-medium">{child.title}</p>
                    <p className="text-xs text-muted-foreground">Status: {child.status}</p>
                  </div>
                </div>
                <Badge>{child.status}</Badge>
              </div>
            ))
          ) : (
            <p className="text-sm text-muted-foreground">No sub-tasks attached yet.</p>
          )}
        </CardContent>
      </Card>
      <CommentThread activity={activity} />
      <Card>
        <CardHeader>
          <CardTitle>Audit Trail</CardTitle>
        </CardHeader>
        <CardContent>
          <AuditLogList activity={activity} users={users} />
        </CardContent>
      </Card>
    </div>
  );
}

export function ActivityDetailDrawer({
  activity,
  users,
  open,
  onClose
}: {
  activity: ActivityViewModel | null;
  users: UserSummary[];
  open: boolean;
  onClose: () => void;
}) {
  return (
    <Drawer open={open} onClose={onClose}>
      {activity ? <ActivityDetailContent activity={activity} users={users} /> : null}
    </Drawer>
  );
}

export function ActivityDetailCard({
  activity,
  users
}: {
  activity: ActivityViewModel;
  users: UserSummary[];
}) {
  return (
    <Card>
      <CardContent className="p-6">
        <ActivityDetailContent activity={activity} users={users} />
      </CardContent>
    </Card>
  );
}
