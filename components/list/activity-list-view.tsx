"use client";

import { useState } from "react";
import { ActivityStatus, Priority } from "@prisma/client";

import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow
} from "@/components/ui/table";
import { formatDate } from "@/lib/utils";
import { api } from "@/lib/trpc";
import type { ActivityViewModel, ProjectSummary, UserSummary } from "@/types/view-models";

const statusOptions = [{ value: "", label: "All statuses" }].concat(
  Object.values(ActivityStatus).map((value) => ({ value, label: value.replace("_", " ") })),
);
const priorityOptions = [{ value: "", label: "All priorities" }].concat(
  Object.values(Priority).map((value) => ({ value, label: value })),
);

type ActivityListViewProps = {
  activities: ActivityViewModel[];
  projects: ProjectSummary[];
  users: UserSummary[];
  onSelectActivity: (activityId: string) => void;
  lockedProjectId?: string;
};

export function ActivityListView({
  activities,
  projects,
  users,
  onSelectActivity,
  lockedProjectId
}: ActivityListViewProps) {
  const utils = api.useUtils();
  const updateActivity = api.activity.update.useMutation();
  const [search, setSearch] = useState("");
  const [projectId, setProjectId] = useState(lockedProjectId ?? "");
  const [assigneeId, setAssigneeId] = useState("");
  const [status, setStatus] = useState("");
  const [priority, setPriority] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [bulkStatus, setBulkStatus] = useState<ActivityStatus>(ActivityStatus.IN_PROGRESS);

  const filtered = activities.filter((activity) => {
    const matchesSearch =
      !search ||
      activity.title.toLowerCase().includes(search.toLowerCase()) ||
      activity.project.name.toLowerCase().includes(search.toLowerCase());
    const matchesProject = !projectId || activity.projectId === projectId;
    const matchesAssignee = !assigneeId || activity.assigneeId === assigneeId;
    const matchesStatus = !status || activity.status === status;
    const matchesPriority = !priority || activity.priority === priority;
    const matchesStart = !startDate || new Date(activity.startDate) >= new Date(startDate);
    const matchesEnd = !endDate || new Date(activity.dueDate) <= new Date(endDate);

    return (
      matchesSearch &&
      matchesProject &&
      matchesAssignee &&
      matchesStatus &&
      matchesPriority &&
      matchesStart &&
      matchesEnd
    );
  });

  async function applyBulkStatus() {
    const selectedActivities = filtered.filter((activity) => selectedIds.includes(activity.id));

    for (const activity of selectedActivities) {
      utils.activity.list.setData(undefined, (current) =>
        current?.map((item) => (item.id === activity.id ? { ...item, status: bulkStatus } : item)),
      );
      await updateActivity.mutateAsync({
        id: activity.id,
        status: bulkStatus
      });
    }

    setSelectedIds([]);
    void utils.activity.list.invalidate();
  }

  return (
    <Card>
      <CardHeader className="gap-4">
        <div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
          <CardTitle>All Activities</CardTitle>
          <div className="flex flex-wrap items-center gap-3">
            <Select
              className="w-40"
              options={Object.values(ActivityStatus).map((value) => ({ value, label: value.replace("_", " ") }))}
              value={bulkStatus}
              onChange={(event) => setBulkStatus(event.target.value as ActivityStatus)}
            />
            <Button variant="outline" onClick={applyBulkStatus} disabled={!selectedIds.length || updateActivity.isPending}>
              Bulk Update Status
            </Button>
          </div>
        </div>
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-6">
          <Input placeholder="Search by title or project" value={search} onChange={(event) => setSearch(event.target.value)} />
          <Select
            disabled={Boolean(lockedProjectId)}
            options={[{ value: "", label: "All projects" }, ...projects.map((project) => ({ value: project.id, label: project.name }))]}
            value={projectId}
            onChange={(event) => setProjectId(event.target.value)}
          />
          <Select
            options={[{ value: "", label: "All assignees" }, ...users.map((user) => ({ value: user.id, label: user.name }))]}
            value={assigneeId}
            onChange={(event) => setAssigneeId(event.target.value)}
          />
          <Select options={statusOptions} value={status} onChange={(event) => setStatus(event.target.value)} />
          <Select options={priorityOptions} value={priority} onChange={(event) => setPriority(event.target.value)} />
          <div className="grid grid-cols-2 gap-2">
            <Input type="date" value={startDate} onChange={(event) => setStartDate(event.target.value)} />
            <Input type="date" value={endDate} onChange={(event) => setEndDate(event.target.value)} />
          </div>
        </div>
      </CardHeader>
      <CardContent className="overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead />
              <TableHead>Title</TableHead>
              <TableHead>Project</TableHead>
              <TableHead>Assignee</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Priority</TableHead>
              <TableHead>Start</TableHead>
              <TableHead>Due</TableHead>
              <TableHead>Updated</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filtered.map((activity) => (
              <TableRow key={activity.id} className="cursor-pointer" onClick={() => onSelectActivity(activity.id)}>
                <TableCell onClick={(event) => event.stopPropagation()}>
                  <input
                    aria-label={`Select ${activity.title}`}
                    type="checkbox"
                    checked={selectedIds.includes(activity.id)}
                    onChange={(event) => {
                      setSelectedIds((current) =>
                        event.target.checked
                          ? [...current, activity.id]
                          : current.filter((value) => value !== activity.id),
                      );
                    }}
                  />
                </TableCell>
                <TableCell>
                  <div>
                    <p className="font-medium">{activity.title}</p>
                    <p className="text-xs text-muted-foreground">{activity._count.comments} comments</p>
                  </div>
                </TableCell>
                <TableCell>{activity.project.name}</TableCell>
                <TableCell>
                  {activity.assignee ? (
                    <div className="flex items-center gap-2">
                      <Avatar alt={activity.assignee.name} fallback={activity.assignee.name} src={activity.assignee.avatarUrl} className="h-8 w-8" />
                      <span>{activity.assignee.name}</span>
                    </div>
                  ) : (
                    <span className="text-muted-foreground">Unassigned</span>
                  )}
                </TableCell>
                <TableCell>
                  <Badge>{activity.status}</Badge>
                </TableCell>
                <TableCell>
                  <Badge className="bg-secondary/15 text-secondary">{activity.priority}</Badge>
                </TableCell>
                <TableCell>{formatDate(activity.startDate)}</TableCell>
                <TableCell>{formatDate(activity.dueDate)}</TableCell>
                <TableCell>{formatDate(activity.updatedAt, "MMM d, p")}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
}
