"use client";

import { Pie, PieChart, ResponsiveContainer, Cell } from "recharts";
import Link from "next/link";
import { trpc } from "@/lib/trpc";
import { formatDate, isOverdue, relativeDate, statusLabels } from "@/lib/utils";
import { Avatar, Badge, Card, CardContent, CardHeader, Skeleton } from "@/components/ui";

const chartColors = ["hsl(var(--chart-1))", "hsl(var(--chart-2))", "hsl(var(--chart-3))", "hsl(var(--chart-4))", "hsl(var(--chart-5))"];

export function DashboardView() {
  const projectsQuery = trpc.project.list.useQuery();
  const meQuery = trpc.user.me.useQuery();

  if (projectsQuery.isLoading || meQuery.isLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-12 w-72" />
        <div className="grid gap-4 xl:grid-cols-4 md:grid-cols-2">
          {Array.from({ length: 4 }).map((_, index) => (
            <Skeleton key={index} className="h-32 rounded-2xl" />
          ))}
        </div>
        <Skeleton className="h-[420px] rounded-2xl" />
      </div>
    );
  }

  const projects = projectsQuery.data ?? [];
  const me = meQuery.data;
  const activities = projects.flatMap((project) => project.activities);
  const myTasks = activities.filter((activity) => activity.assigneeId === me?.id);
  const overdue = activities.filter((activity) => isOverdue(activity.dueDate, activity.status));
  const completeCount = activities.filter((activity) => activity.status === "DONE").length;
  const completionPct = activities.length ? Math.round((completeCount / activities.length) * 100) : 0;
  const deadlines = [...activities]
    .filter((activity) => new Date(activity.dueDate).getTime() <= Date.now() + 7 * 24 * 60 * 60 * 1000)
    .sort((a, b) => +new Date(a.dueDate) - +new Date(b.dueDate))
    .slice(0, 5);

  const chartData = Object.entries(
    activities.reduce<Record<string, number>>((accumulator, activity) => {
      accumulator[activity.status] = (accumulator[activity.status] ?? 0) + 1;
      return accumulator;
    }, {})
  ).map(([name, value]) => ({ name, value }));

  const recentFeed = [...activities].sort((a, b) => +new Date(b.updatedAt) - +new Date(a.updatedAt)).slice(0, 6);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-2">
        <p className="text-sm uppercase tracking-[0.26em] text-primary">Dashboard</p>
        <h1 className="text-3xl font-semibold">Team timeline pulse</h1>
        <p className="max-w-2xl text-sm text-muted-foreground">See completion health, approaching deadlines, and what your team is moving right now.</p>
      </div>

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        {[
          { label: "Total activities", value: activities.length, hint: `${projects.length} active projects` },
          { label: "Complete", value: `${completionPct}%`, hint: `${completeCount} tasks done` },
          { label: "Overdue", value: overdue.length, hint: "Needs manager attention" },
          { label: "My tasks", value: myTasks.length, hint: `${myTasks.filter((task) => task.status !== "DONE").length} open` }
        ].map((stat) => (
          <Card key={stat.label}>
            <CardHeader>
              <p className="text-sm text-muted-foreground">{stat.label}</p>
              <h2 className="text-3xl font-semibold">{stat.value}</h2>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground">{stat.hint}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid gap-6 xl:grid-cols-[1.2fr_0.8fr]">
        <Card>
          <CardHeader>
            <h2 className="text-xl font-semibold">Activity by status</h2>
            <p className="text-sm text-muted-foreground">Realtime breakdown across all tracked work.</p>
          </CardHeader>
          <CardContent className="grid gap-4 lg:grid-cols-[320px_minmax(0,1fr)] lg:items-center">
            <div className="h-[260px]">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={chartData} dataKey="value" innerRadius={70} outerRadius={100} paddingAngle={4}>
                    {chartData.map((entry, index) => (
                      <Cell key={entry.name} fill={chartColors[index % chartColors.length]} />
                    ))}
                  </Pie>
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className="space-y-3">
              {chartData.map((entry, index) => (
                <div key={entry.name} className="flex items-center justify-between rounded-xl border border-border px-4 py-3">
                  <div className="flex items-center gap-3">
                    <span className="h-3 w-3 rounded-full" style={{ backgroundColor: chartColors[index % chartColors.length] }} />
                    <span className="text-sm font-medium">{statusLabels[entry.name as keyof typeof statusLabels]}</span>
                  </div>
                  <span className="text-sm text-muted-foreground">{entry.value}</span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <h2 className="text-xl font-semibold">Upcoming in 7 days</h2>
            <p className="text-sm text-muted-foreground">Deadlines that are close enough to coordinate now.</p>
          </CardHeader>
          <CardContent className="space-y-3">
            {deadlines.map((activity) => (
              <Link key={activity.id} href={`/activities/${activity.id}`} className="block rounded-xl border border-border p-4 transition hover:bg-accent/20">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="font-medium">{activity.title}</p>
                    <p className="text-sm text-muted-foreground">{activity.project.name}</p>
                  </div>
                  <Badge>{formatDate(activity.dueDate, "dd MMM")}</Badge>
                </div>
              </Link>
            ))}
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-6 xl:grid-cols-2">
        <Card>
          <CardHeader>
            <h2 className="text-xl font-semibold">My tasks</h2>
          </CardHeader>
          <CardContent className="space-y-3">
            {myTasks.slice(0, 6).map((activity) => (
              <Link key={activity.id} href={`/activities/${activity.id}`} className="flex items-center justify-between rounded-xl border border-border p-4 transition hover:bg-accent/20">
                <div>
                  <p className="font-medium">{activity.title}</p>
                  <p className="text-sm text-muted-foreground">Due {formatDate(activity.dueDate)}</p>
                </div>
                <Badge>{statusLabels[activity.status]}</Badge>
              </Link>
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <h2 className="text-xl font-semibold">Recent activity feed</h2>
          </CardHeader>
          <CardContent className="space-y-3">
            {recentFeed.map((activity) => (
              <div key={activity.id} className="rounded-xl border border-border p-4">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <p className="font-medium">{activity.title}</p>
                    <p className="text-sm text-muted-foreground">{activity.project.name} updated {relativeDate(activity.updatedAt)}</p>
                  </div>
                  {activity.assignee ? <Avatar name={activity.assignee.name} src={activity.assignee.avatarUrl} /> : null}
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
