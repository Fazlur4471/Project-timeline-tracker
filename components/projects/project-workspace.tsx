"use client";

import { useMemo, useState } from "react";
import { ActivityStatus, Priority } from "@prisma/client";

import { ActivityDetailDrawer } from "@/components/activity/activity-detail";
import { KanbanBoard } from "@/components/kanban/kanban-board";
import { ActivityListView } from "@/components/list/activity-list-view";
import { TimelineView } from "@/components/timeline/timeline-view";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { useProjectRealtime } from "@/hooks/use-project-realtime";
import { api } from "@/lib/trpc";
import { useActivityUiStore } from "@/store/activity-ui-store";
import type { ActivityViewModel, ProjectSummary, UserSummary } from "@/types/view-models";

const viewLabels = [
  { value: "list", label: "List" },
  { value: "kanban", label: "Kanban" },
  { value: "timeline", label: "Timeline" }
] as const;

type CreateActivityFormState = {
  title: string;
  description: string;
  startDate: string;
  dueDate: string;
  status: ActivityStatus;
  priority: Priority;
  assigneeId: string;
};

export function ProjectWorkspace({ projectId }: { projectId: string }) {
  const { projectView, setProjectView, selectedActivityId, setSelectedActivityId, drawerOpen, setDrawerOpen } =
    useActivityUiStore();
  const projectsQuery = api.project.list.useQuery();
  const usersQuery = api.user.list.useQuery();
  const activitiesQuery = api.activity.list.useQuery({ projectId });
  const meQuery = api.user.me.useQuery();
  const [createForm, setCreateForm] = useState<CreateActivityFormState>({
    title: "",
    description: "",
    startDate: new Date().toISOString().slice(0, 10),
    dueDate: new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10),
    status: ActivityStatus.TODO,
    priority: Priority.MEDIUM,
    assigneeId: ""
  });
  const createActivity = api.activity.create.useMutation({
    onSuccess: async () => {
      setCreateForm((current) => ({ ...current, title: "", description: "" }));
      await activitiesQuery.refetch();
    }
  });

  useProjectRealtime(projectId);

  const project = useMemo(
    () => ((projectsQuery.data ?? []) as ProjectSummary[]).find((item) => item.id === projectId),
    [projectId, projectsQuery.data],
  );
  const users = (usersQuery.data ?? []) as UserSummary[];
  const activities = (activitiesQuery.data ?? []) as ActivityViewModel[];
  const selectedActivity = activities.find((activity) => activity.id === selectedActivityId) ?? null;

  if (projectsQuery.isLoading || usersQuery.isLoading || activitiesQuery.isLoading) {
    return <Skeleton className="h-[620px]" />;
  }

  if (!project) {
    return <p className="text-sm text-muted-foreground">Project not found.</p>;
  }

  async function handleCreateActivity() {
    await createActivity.mutateAsync({
      title: createForm.title,
      description: createForm.description,
      projectId,
      startDate: new Date(createForm.startDate),
      dueDate: new Date(createForm.dueDate),
      status: createForm.status,
      priority: createForm.priority,
      assigneeId: createForm.assigneeId || null
    });
  }

  return (
    <div className="space-y-4">
      <div className="grid gap-4 xl:grid-cols-[1.25fr_0.75fr]">
        <Card>
          <CardHeader>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <CardTitle>{project.name}</CardTitle>
                <p className="mt-2 text-sm text-muted-foreground">{project.description ?? "No project description set."}</p>
              </div>
              <Badge>{project.status}</Badge>
            </div>
          </CardHeader>
          <CardContent className="flex flex-wrap gap-3">
            <Badge>Total: {project.totalActivities}</Badge>
            <Badge>Done: {project.completedActivities}</Badge>
            <Badge>Overdue: {project.overdueActivities}</Badge>
            {viewLabels.map((item) => (
              <Button
                key={item.value}
                variant={projectView === item.value ? "default" : "outline"}
                onClick={() => setProjectView(item.value)}
              >
                {item.label}
              </Button>
            ))}
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Quick Create</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <Input value={createForm.title} onChange={(event) => setCreateForm((current) => ({ ...current, title: event.target.value }))} placeholder="Activity title" />
            <Textarea
              value={createForm.description}
              onChange={(event) => setCreateForm((current) => ({ ...current, description: event.target.value }))}
              placeholder="Short description"
              className="min-h-[88px]"
            />
            <div className="grid grid-cols-2 gap-3">
              <Input type="date" value={createForm.startDate} onChange={(event) => setCreateForm((current) => ({ ...current, startDate: event.target.value }))} />
              <Input type="date" value={createForm.dueDate} onChange={(event) => setCreateForm((current) => ({ ...current, dueDate: event.target.value }))} />
            </div>
            <div className="grid grid-cols-3 gap-3">
              <Select
                options={Object.values(ActivityStatus).map((value) => ({ value, label: value.replace("_", " ") }))}
                value={createForm.status}
                onChange={(event) => setCreateForm((current) => ({ ...current, status: event.target.value as ActivityStatus }))}
              />
              <Select
                options={Object.values(Priority).map((value) => ({ value, label: value }))}
                value={createForm.priority}
                onChange={(event) => setCreateForm((current) => ({ ...current, priority: event.target.value as Priority }))}
              />
              <Select
                options={[
                  { value: "", label: "Unassigned" },
                  ...users.map((user) => ({ value: user.id, label: user.name }))
                ]}
                value={createForm.assigneeId}
                onChange={(event) => setCreateForm((current) => ({ ...current, assigneeId: event.target.value }))}
              />
            </div>
            <Button onClick={handleCreateActivity} disabled={!createForm.title || createActivity.isPending}>
              Create Activity
            </Button>
            <p className="text-xs text-muted-foreground">Signed in as {meQuery.data?.name ?? "team member"}</p>
          </CardContent>
        </Card>
      </div>

      {projectView === "list" ? (
        <ActivityListView
          activities={activities}
          projects={[project]}
          users={users}
          lockedProjectId={projectId}
          onSelectActivity={(activityId) => setSelectedActivityId(activityId)}
        />
      ) : null}
      {projectView === "kanban" ? (
        <KanbanBoard activities={activities} projectId={projectId} onSelectActivity={(activityId) => setSelectedActivityId(activityId)} />
      ) : null}
      {projectView === "timeline" ? (
        <TimelineView
          activities={activities}
          projects={[project]}
          projectId={projectId}
          onSelectActivity={(activityId) => setSelectedActivityId(activityId)}
        />
      ) : null}

      <ActivityDetailDrawer
        activity={selectedActivity}
        users={users}
        open={drawerOpen}
        onClose={() => {
          setDrawerOpen(false);
          setSelectedActivityId(null);
        }}
      />
    </div>
  );
}
