"use client";

import { useEffect, useMemo, useState } from "react";
import Pusher from "pusher-js";
import { ActivityStatus, Priority } from "@prisma/client";
import { CheckCircle2, Filter, MessageSquarePlus } from "lucide-react";
import { trpc } from "@/lib/trpc";
import { formatDate, isOverdue, priorityLabels, relativeDate, statusLabels } from "@/lib/utils";
import { useUiStore } from "@/store/ui-store";
import type { ActivityListOutput } from "@/types";
import { Avatar, Badge, Button, Card, CardContent, CardHeader, Input, Select, Separator, Sheet, Textarea } from "@/components/ui";

type ActivityRecord = ActivityListOutput[number];

function parseDateInput(value: string, fallback: Date | string) {
  return value ? new Date(`${value}T00:00:00`) : new Date(fallback);
}

function useActivityPresence(activityId?: string) {
  const [members, setMembers] = useState<Array<{ id: string; name: string }>>([]);

  useEffect(() => {
    if (!activityId || !process.env.NEXT_PUBLIC_PUSHER_KEY) {
      return;
    }

    const pusher = new Pusher(process.env.NEXT_PUBLIC_PUSHER_KEY, {
      cluster: process.env.NEXT_PUBLIC_PUSHER_CLUSTER,
      authEndpoint: "/api/pusher/auth"
    });

    const channel = pusher.subscribe(`presence-activity-${activityId}`) as any;
    channel.bind("pusher:subscription_succeeded", () => {
      const currentMembers = Object.values(channel.members.members).map((member) => ({
        id: member.id,
        name: ((member.info as { name?: string })?.name ?? "Someone") as string
      }));
      setMembers(currentMembers);
    });
    channel.bind("pusher:member_added", () => {
      const currentMembers = Object.values(channel.members.members).map((member) => ({
        id: member.id,
        name: ((member.info as { name?: string })?.name ?? "Someone") as string
      }));
      setMembers(currentMembers);
    });
    channel.bind("pusher:member_removed", () => {
      const currentMembers = Object.values(channel.members.members).map((member) => ({
        id: member.id,
        name: ((member.info as { name?: string })?.name ?? "Someone") as string
      }));
      setMembers(currentMembers);
    });

    return () => {
      channel.unbind_all();
      pusher.unsubscribe(`presence-activity-${activityId}`);
      pusher.disconnect();
    };
  }, [activityId]);

  return members;
}

function DetailContent({ activityId, mode = "drawer" }: { activityId: string; mode?: "drawer" | "page" }) {
  const utils = trpc.useUtils();
  const { data } = trpc.activity.list.useQuery({ activityId });
  const commentsQuery = trpc.comment.list.useQuery({ activityId });
  const auditQuery = trpc.auditLog.list.useQuery({ activityId });
  const usersQuery = trpc.user.list.useQuery();
  const presence = useActivityPresence(activityId);
  const activity = data?.[0];

  const [draft, setDraft] = useState({
    title: "",
    description: "",
    startDate: "",
    dueDate: "",
    status: ActivityStatus.TODO,
    priority: Priority.MEDIUM,
    assigneeId: ""
  });
  const [comment, setComment] = useState("");

  useEffect(() => {
    if (!activity) {
      return;
    }
    setDraft({
      title: activity.title,
      description: activity.description ?? "",
      startDate: new Date(activity.startDate).toISOString().slice(0, 10),
      dueDate: new Date(activity.dueDate).toISOString().slice(0, 10),
      status: activity.status,
      priority: activity.priority,
      assigneeId: activity.assigneeId ?? ""
    });
  }, [activity]);

  const updateMutation = trpc.activity.update.useMutation({
    onSuccess: async () => {
      await Promise.all([
        utils.activity.list.invalidate(),
        utils.project.list.invalidate(),
        utils.auditLog.list.invalidate({ activityId })
      ]);
    }
  });

  const completeMutation = trpc.activity.complete.useMutation({
    onMutate: async ({ id }) => {
      await utils.activity.list.cancel();
      const previous = utils.activity.list.getData({ activityId: id });
      utils.activity.list.setData({ activityId: id }, (old) =>
        old?.map((item) => (item.id === id ? { ...item, status: ActivityStatus.DONE, completedAt: new Date() } : item)) ?? old
      );
      return { previous };
    },
    onError: (_error, variables, context) => {
      if (context?.previous) {
        utils.activity.list.setData({ activityId: variables.id }, context.previous);
      }
    },
    onSettled: async () => {
      await Promise.all([utils.activity.list.invalidate(), utils.project.list.invalidate(), utils.auditLog.list.invalidate({ activityId })]);
    }
  });

  const commentMutation = trpc.comment.create.useMutation({
    onSuccess: async () => {
      setComment("");
      await Promise.all([utils.comment.list.invalidate({ activityId }), utils.activity.list.invalidate({ activityId })]);
    }
  });

  if (!activity) {
    return <Card><CardContent className="p-6 text-sm text-muted-foreground">Loading activity details...</CardContent></Card>;
  }

  return (
    <div className={mode === "page" ? "grid gap-6 xl:grid-cols-[1.1fr_0.9fr]" : "space-y-6"}>
      <div className="space-y-6">
        <Card>
          <CardHeader className="space-y-3">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="text-2xl font-semibold">{activity.title}</h2>
                <p className="text-sm text-muted-foreground">{activity.project.name}</p>
              </div>
              <div className="flex flex-wrap gap-2">
                <Badge>{statusLabels[activity.status]}</Badge>
                <Badge>{priorityLabels[activity.priority]}</Badge>
                {isOverdue(activity.dueDate, activity.status) ? <Badge className="border-red-300 text-red-600">Overdue</Badge> : null}
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-3 text-sm text-muted-foreground">
              {activity.assignee ? (
                <div className="flex items-center gap-2">
                  <Avatar name={activity.assignee.name} src={activity.assignee.avatarUrl} className="h-8 w-8" />
                  <span>{activity.assignee.name}</span>
                </div>
              ) : (
                <span>Unassigned</span>
              )}
              <span>Start {formatDate(activity.startDate)}</span>
              <span>Due {formatDate(activity.dueDate)}</span>
              <span>Updated {relativeDate(activity.updatedAt)}</span>
            </div>
            <div className="rounded-xl border border-border bg-muted/30 p-3 text-sm text-muted-foreground">
              {presence.length > 1 ? `${presence.filter((member) => member.name).map((member) => member.name).join(", ")} are viewing this activity.` : "Live presence enabled for this activity."}
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-4 md:grid-cols-2">
              <div className="space-y-2">
                <label className="text-sm font-medium">Title</label>
                <Input value={draft.title} onChange={(event) => setDraft((current) => ({ ...current, title: event.target.value }))} />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium">Assignee</label>
                <Select value={draft.assigneeId} onChange={(event) => setDraft((current) => ({ ...current, assigneeId: event.target.value }))}>
                  <option value="">Unassigned</option>
                  {(usersQuery.data ?? []).map((user) => (
                    <option key={user.id} value={user.id}>{user.name}</option>
                  ))}
                </Select>
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium">Status</label>
                <Select value={draft.status} onChange={(event) => setDraft((current) => ({ ...current, status: event.target.value as ActivityStatus }))}>
                  {Object.values(ActivityStatus).map((status) => (
                    <option key={status} value={status}>{statusLabels[status]}</option>
                  ))}
                </Select>
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium">Priority</label>
                <Select value={draft.priority} onChange={(event) => setDraft((current) => ({ ...current, priority: event.target.value as Priority }))}>
                  {Object.values(Priority).map((priority) => (
                    <option key={priority} value={priority}>{priorityLabels[priority]}</option>
                  ))}
                </Select>
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium">Start date</label>
                <Input type="date" value={draft.startDate} onChange={(event) => setDraft((current) => ({ ...current, startDate: event.target.value }))} />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium">Due date</label>
                <Input type="date" value={draft.dueDate} onChange={(event) => setDraft((current) => ({ ...current, dueDate: event.target.value }))} />
              </div>
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">Description</label>
              <Textarea value={draft.description} onChange={(event) => setDraft((current) => ({ ...current, description: event.target.value }))} />
            </div>
            <div className="flex flex-wrap gap-3">
              <Button
                onClick={() =>
                  updateMutation.mutate({
                    id: activityId,
                    title: draft.title,
                    description: draft.description,
                    startDate: parseDateInput(draft.startDate, activity.startDate),
                    dueDate: parseDateInput(draft.dueDate, activity.dueDate),
                    status: draft.status,
                    priority: draft.priority,
                    assigneeId: draft.assigneeId || null,
                    projectId: activity.projectId
                  })
                }
              >
                Save changes
              </Button>
              <Button variant="outline" onClick={() => completeMutation.mutate({ id: activityId })}>
                <CheckCircle2 className="mr-2 h-4 w-4" />
                Mark as complete
              </Button>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <h3 className="text-lg font-semibold">Sub-tasks</h3>
          </CardHeader>
          <CardContent className="space-y-3">
            {activity.children.length ? activity.children.map((child) => (
              <div key={child.id} className="rounded-xl border border-border p-4">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <p className="font-medium">{child.title}</p>
                    <p className="text-sm text-muted-foreground">{statusLabels[child.status]} - Due {formatDate(child.dueDate)}</p>
                  </div>
                  {child.assignee ? <Avatar name={child.assignee.name} src={child.assignee.avatarUrl} className="h-8 w-8" /> : null}
                </div>
              </div>
            )) : <p className="text-sm text-muted-foreground">No nested sub-tasks yet.</p>}
          </CardContent>
        </Card>
      </div>

      <div className="space-y-6">
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between gap-3">
              <h3 className="text-lg font-semibold">Comments</h3>
              <Badge>{commentsQuery.data?.length ?? 0}</Badge>
            </div>
            <p className="text-sm text-muted-foreground">Use @name@example.com to trigger mention emails.</p>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-3">
              {(commentsQuery.data ?? []).map((item) => (
                <div key={item.id} className="rounded-xl border border-border p-4">
                  <div className="flex items-center gap-3">
                    <Avatar name={item.author.name} src={item.author.avatarUrl} className="h-8 w-8" />
                    <div>
                      <p className="text-sm font-medium">{item.author.name}</p>
                      <p className="text-xs text-muted-foreground">{relativeDate(item.createdAt)}</p>
                    </div>
                  </div>
                  <p className="mt-3 text-sm leading-6">{item.content}</p>
                </div>
              ))}
            </div>
            <Separator />
            <div className="space-y-3">
              <Textarea placeholder="Add a comment or mention someone with @email..." value={comment} onChange={(event) => setComment(event.target.value)} />
              <Button onClick={() => commentMutation.mutate({ activityId, content: comment })} disabled={!comment.trim()}>
                <MessageSquarePlus className="mr-2 h-4 w-4" />
                Add comment
              </Button>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <h3 className="text-lg font-semibold">Audit trail</h3>
          </CardHeader>
          <CardContent className="space-y-3">
            {(auditQuery.data ?? []).map((log) => (
              <div key={log.id} className="rounded-xl border border-border p-4">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <p className="font-medium">{log.action.replaceAll("_", " ")}</p>
                    <p className="text-sm text-muted-foreground">{log.actor?.name ?? "Unknown teammate"}</p>
                  </div>
                  <span className="text-xs text-muted-foreground">{relativeDate(log.createdAt)}</span>
                </div>
                {log.newValue ? <pre className="mt-3 overflow-auto rounded-lg bg-muted p-3 text-xs">{JSON.stringify(log.newValue, null, 2)}</pre> : null}
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

export function ActivityDetailDrawer() {
  const activityId = useUiStore((state) => state.selectedActivityId);
  const closeActivity = useUiStore((state) => state.closeActivity);

  return (
    <Sheet open={!!activityId} onOpenChange={(open) => !open && closeActivity()} title="Activity details">
      {activityId ? <DetailContent activityId={activityId} /> : null}
    </Sheet>
  );
}

export function ActivityDetailPage({ activityId }: { activityId: string }) {
  return <DetailContent activityId={activityId} mode="page" />;
}

export function ActivityTable({ activities }: { activities: ActivityRecord[] }) {
  const openActivity = useUiStore((state) => state.openActivity);
  const utils = trpc.useUtils();
  const usersQuery = trpc.user.list.useQuery();
  const bulkMutation = trpc.activity.bulkUpdateStatus.useMutation({
    onSuccess: async () => {
      await Promise.all([utils.activity.list.invalidate(), utils.project.list.invalidate()]);
    }
  });

  const [query, setQuery] = useState("");
  const [assigneeId, setAssigneeId] = useState("all");
  const [status, setStatus] = useState<"all" | ActivityStatus>("all");
  const [priority, setPriority] = useState<"all" | Priority>("all");
  const [sortKey, setSortKey] = useState<"title" | "dueDate" | "updatedAt">("dueDate");
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  const rows = useMemo(() => {
    return [...activities]
      .filter((activity) => {
        return (
          (!query || activity.title.toLowerCase().includes(query.toLowerCase()) || activity.project.name.toLowerCase().includes(query.toLowerCase())) &&
          (assigneeId === "all" || activity.assigneeId === assigneeId) &&
          (status === "all" || activity.status === status) &&
          (priority === "all" || activity.priority === priority)
        );
      })
      .sort((left, right) => {
        if (sortKey === "title") {
          return left.title.localeCompare(right.title);
        }
        return +new Date(left[sortKey]) - +new Date(right[sortKey]);
      });
  }, [activities, assigneeId, priority, query, sortKey, status]);

  return (
    <Card>
      <CardHeader className="space-y-4">
        <div className="flex flex-col gap-2 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h3 className="text-xl font-semibold">List view</h3>
            <p className="text-sm text-muted-foreground">Sortable, filterable activity table with bulk status updates.</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search title or project" className="w-60" />
            <Select value={assigneeId} onChange={(event) => setAssigneeId(event.target.value)} className="w-48">
              <option value="all">All assignees</option>
              {(usersQuery.data ?? []).map((user) => (
                <option key={user.id} value={user.id}>{user.name}</option>
              ))}
            </Select>
            <Select value={status} onChange={(event) => setStatus(event.target.value as "all" | ActivityStatus)} className="w-44">
              <option value="all">All statuses</option>
              {Object.values(ActivityStatus).map((value) => (
                <option key={value} value={value}>{statusLabels[value]}</option>
              ))}
            </Select>
            <Select value={priority} onChange={(event) => setPriority(event.target.value as "all" | Priority)} className="w-40">
              <option value="all">All priorities</option>
              {Object.values(Priority).map((value) => (
                <option key={value} value={value}>{priorityLabels[value]}</option>
              ))}
            </Select>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <Badge className="gap-2"><Filter className="h-3.5 w-3.5" /> {rows.length} shown</Badge>
          <Select value={sortKey} onChange={(event) => setSortKey(event.target.value as "title" | "dueDate" | "updatedAt")} className="w-40">
            <option value="dueDate">Sort by due</option>
            <option value="updatedAt">Sort by updated</option>
            <option value="title">Sort by title</option>
          </Select>
          <Select defaultValue="TODO" onChange={(event) => selectedIds.length ? bulkMutation.mutate({ ids: selectedIds, status: event.target.value as ActivityStatus }) : undefined} className="w-48">
            <option value="TODO">Bulk update status</option>
            {Object.values(ActivityStatus).map((value) => (
              <option key={value} value={value}>{statusLabels[value]}</option>
            ))}
          </Select>
        </div>
      </CardHeader>
      <CardContent>
        <div className="overflow-auto">
          <table className="min-w-full text-left text-sm">
            <thead>
              <tr className="border-b border-border text-muted-foreground">
                <th className="px-3 py-3"><input type="checkbox" checked={selectedIds.length > 0 && selectedIds.length === rows.length} onChange={(event) => setSelectedIds(event.target.checked ? rows.map((item) => item.id) : [])} /></th>
                <th className="px-3 py-3">Title</th>
                <th className="px-3 py-3">Project</th>
                <th className="px-3 py-3">Assignee</th>
                <th className="px-3 py-3">Status</th>
                <th className="px-3 py-3">Priority</th>
                <th className="px-3 py-3">Start</th>
                <th className="px-3 py-3">Due</th>
                <th className="px-3 py-3">Updated</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((activity) => (
                <tr key={activity.id} className="cursor-pointer border-b border-border/60 transition hover:bg-accent/20" onClick={() => openActivity(activity.id)}>
                  <td className="px-3 py-4" onClick={(event) => event.stopPropagation()}>
                    <input type="checkbox" checked={selectedIds.includes(activity.id)} onChange={(event) => setSelectedIds((current) => event.target.checked ? [...current, activity.id] : current.filter((id) => id !== activity.id))} />
                  </td>
                  <td className="px-3 py-4 font-medium">{activity.title}</td>
                  <td className="px-3 py-4 text-muted-foreground">{activity.project.name}</td>
                  <td className="px-3 py-4">{activity.assignee ? <div className="flex items-center gap-2"><Avatar name={activity.assignee.name} src={activity.assignee.avatarUrl} className="h-7 w-7" /><span>{activity.assignee.name}</span></div> : "Unassigned"}</td>
                  <td className="px-3 py-4"><Badge>{statusLabels[activity.status]}</Badge></td>
                  <td className="px-3 py-4"><Badge>{priorityLabels[activity.priority]}</Badge></td>
                  <td className="px-3 py-4 text-muted-foreground">{formatDate(activity.startDate)}</td>
                  <td className="px-3 py-4 text-muted-foreground">{formatDate(activity.dueDate)}</td>
                  <td className="px-3 py-4 text-muted-foreground">{relativeDate(activity.updatedAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </CardContent>
    </Card>
  );
}
