"use client";

import { AppShell } from "@/components/app-shell";
import { ActivityDetailCard } from "@/components/activity/activity-detail";
import { Card, CardContent } from "@/components/ui/card";
import { api } from "@/lib/trpc";
import type { ActivityViewModel, UserSummary } from "@/types/view-models";

export default function ActivityDetailRoute({
  params
}: {
  params: {
    id: string;
  };
}) {
  const activitiesQuery = api.activity.list.useQuery();
  const usersQuery = api.user.list.useQuery();
  const activity = ((activitiesQuery.data ?? []) as ActivityViewModel[]).find((item) => item.id === params.id);
  const users = (usersQuery.data ?? []) as UserSummary[];

  return (
    <AppShell title="Activity" subtitle="Deep link view for a single activity.">
      {activity ? (
        <ActivityDetailCard activity={activity} users={users} />
      ) : (
        <Card>
          <CardContent className="p-6 text-sm text-muted-foreground">Activity not found.</CardContent>
        </Card>
      )}
    </AppShell>
  );
}
