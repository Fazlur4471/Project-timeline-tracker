"use client";

import Link from "next/link";

import { AppShell } from "@/components/app-shell";
import { StatusDonut } from "@/components/dashboard/status-donut";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { formatDate, formatRelativeDate } from "@/lib/utils";
import { api } from "@/lib/trpc";
import type { ActivityViewModel, ProjectSummary } from "@/types/view-models";

function StatCard({
  label,
  value,
  detail
}: {
  label: string;
  value: string;
  detail: string;
}) {
  return (
    <Card>
      <CardHeader className="pb-2">
        <CardDescription>{label}</CardDescription>
        <CardTitle className="text-3xl">{value}</CardTitle>
      </CardHeader>
      <CardContent>
        <p className="text-sm text-muted-foreground">{detail}</p>
      </CardContent>
    </Card>
  );
}

export function DashboardPageContent() {
  const projectsQuery = api.project.list.useQuery();
  const activitiesQuery = api.activity.list.useQuery();
  const meQuery = api.user.me.useQuery();

  if (projectsQuery.isLoading || activitiesQuery.isLoading || meQuery.isLoading) {
    return (
      <AppShell title="Dashboard" subtitle="Team workload, delivery confidence, and what needs attention next.">
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          {Array.from({ length: 4 }).map((_, index) => (
            <Skeleton key={index} className="h-36" />
          ))}
        </div>
      </AppShell>
    );
  }

  const projects = (projectsQuery.data ?? []) as ProjectSummary[];
  const activities = (activitiesQuery.data ?? []) as ActivityViewModel[];
  const me = meQuery.data;
  const myTasks = activities.filter((item) => item.assigneeId === me?.id);
  const overdue = activities.filter((item) => item.status !== "DONE" && new Date(item.dueDate) < new Date());
  const completed = activities.filter((item) => item.status === "DONE").length;
  const upcoming = activities
    .filter((item) => {
      const due = new Date(item.dueDate).getTime();
      const now = Date.now();
      return due >= now && due <= now + 7 * 24 * 60 * 60 * 1000;
    })
    .slice(0, 6);
  const recent = [...activities].sort((a, b) => +new Date(b.updatedAt) - +new Date(a.updatedAt)).slice(0, 6);
  const completionRate = activities.length ? Math.round((completed / activities.length) * 100) : 0;

  return (
    <AppShell title="Dashboard" subtitle="Team workload, delivery confidence, and what needs attention next.">
      <div className="space-y-4">
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          <StatCard label="Total Activities" value={`${activities.length}`} detail={`${projects.length} active project spaces`} />
          <StatCard label="Completion" value={`${completionRate}%`} detail={`${completed} items marked done`} />
          <StatCard label="Overdue" value={`${overdue.length}`} detail="Needs action or date adjustment" />
          <StatCard label="My Tasks" value={`${myTasks.length}`} detail={`${myTasks.filter((item) => item.status === "DONE").length} completed`} />
        </div>
        <div className="grid gap-4 xl:grid-cols-[1.2fr_0.8fr]">
          <Card>
            <CardHeader>
              <CardTitle>Status Breakdown</CardTitle>
              <CardDescription>Live snapshot of delivery flow across every activity.</CardDescription>
            </CardHeader>
            <CardContent>
              <StatusDonut activities={activities} />
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle>Upcoming Deadlines</CardTitle>
              <CardDescription>Next seven days across all projects.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {upcoming.length ? (
                upcoming.map((activity) => (
                  <Link key={activity.id} href={`/activities/${activity.id}`} className="block rounded-2xl border p-4 hover:bg-accent/30">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="font-medium">{activity.title}</p>
                        <p className="mt-1 text-sm text-muted-foreground">{activity.project.name}</p>
                      </div>
                      <Badge>{activity.priority}</Badge>
                    </div>
                    <p className="mt-3 text-sm text-muted-foreground">Due {formatDate(activity.dueDate)}</p>
                  </Link>
                ))
              ) : (
                <p className="text-sm text-muted-foreground">Nothing due in the next week.</p>
              )}
            </CardContent>
          </Card>
        </div>
        <div className="grid gap-4 xl:grid-cols-[1.1fr_0.9fr]">
          <Card>
            <CardHeader>
              <CardTitle>My Tasks</CardTitle>
              <CardDescription>Current user ownership view.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {myTasks.slice(0, 6).map((activity) => (
                <div key={activity.id} className="flex items-center justify-between gap-3 rounded-2xl border p-4">
                  <div>
                    <p className="font-medium">{activity.title}</p>
                    <p className="text-sm text-muted-foreground">
                      {activity.project.name} • Due {formatDate(activity.dueDate)}
                    </p>
                  </div>
                  <Badge>{activity.status}</Badge>
                </div>
              ))}
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle>Recent Activity Feed</CardTitle>
              <CardDescription>Most recently touched items.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {recent.map((activity) => (
                <Link key={activity.id} href={`/activities/${activity.id}`} className="flex items-center gap-3 rounded-2xl border p-4 hover:bg-accent/30">
                  <Avatar
                    alt={activity.assignee?.name ?? "Unassigned"}
                    fallback={activity.assignee?.name ?? "NA"}
                    src={activity.assignee?.avatarUrl}
                  />
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-medium">{activity.title}</p>
                    <p className="text-sm text-muted-foreground">{formatRelativeDate(activity.updatedAt)}</p>
                  </div>
                  <Badge>{activity.status}</Badge>
                </Link>
              ))}
            </CardContent>
          </Card>
        </div>
      </div>
    </AppShell>
  );
}
