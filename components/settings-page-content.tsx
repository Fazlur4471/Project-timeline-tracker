"use client";

import { useEffect, useState } from "react";

import { AppShell } from "@/components/app-shell";
import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { api } from "@/lib/trpc";
import type { UserSummary } from "@/types/view-models";

export function SettingsPageContent() {
  const meQuery = api.user.me.useQuery();
  const usersQuery = api.user.list.useQuery();
  const updatePreferences = api.user.updatePreferences.useMutation({
    onSuccess: async () => {
      await meQuery.refetch();
    }
  });
  const updateRole = api.user.updateRole.useMutation({
    onSuccess: async () => {
      await usersQuery.refetch();
    }
  });

  const me = meQuery.data;
  const users = (usersQuery.data ?? []) as UserSummary[];
  const [slackWebhookUrl, setSlackWebhookUrl] = useState("");
  const [emailNotifications, setEmailNotifications] = useState(true);
  const [slackNotifications, setSlackNotifications] = useState(false);

  useEffect(() => {
    if (!me) {
      return;
    }

    setSlackWebhookUrl(me.preferences?.slackWebhookUrl ?? "");
    setEmailNotifications(me.preferences?.emailNotifications ?? true);
    setSlackNotifications(me.preferences?.slackNotifications ?? false);
  }, [me]);

  return (
    <AppShell title="Settings" subtitle="Profile details, role controls, and notification delivery preferences.">
      {meQuery.isLoading ? (
        <Skeleton className="h-[540px]" />
      ) : (
        <div className="grid gap-4 xl:grid-cols-[0.9fr_1.1fr]">
          <Card>
            <CardHeader>
              <CardTitle>User Profile</CardTitle>
              <CardDescription>Clerk-managed identity with local notification preferences.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {me ? (
                <div className="flex items-center gap-4 rounded-3xl border p-5">
                  <Avatar alt={me.name} fallback={me.name} src={me.avatarUrl} className="h-14 w-14" />
                  <div>
                    <p className="text-lg font-semibold">{me.name}</p>
                    <p className="text-sm text-muted-foreground">{me.email}</p>
                    <p className="text-xs uppercase tracking-[0.22em] text-muted-foreground">{me.role}</p>
                  </div>
                </div>
              ) : null}
              <div className="space-y-3">
                <label className="flex items-center justify-between gap-3 rounded-2xl border p-4 text-sm">
                  Email notifications
                  <input
                    type="checkbox"
                    checked={emailNotifications}
                    onChange={(event) => setEmailNotifications(event.target.checked)}
                  />
                </label>
                <label className="flex items-center justify-between gap-3 rounded-2xl border p-4 text-sm">
                  Slack notifications
                  <input
                    type="checkbox"
                    checked={slackNotifications}
                    onChange={(event) => setSlackNotifications(event.target.checked)}
                  />
                </label>
                <Input
                  placeholder="Personal Slack webhook URL"
                  value={slackWebhookUrl}
                  onChange={(event) => setSlackWebhookUrl(event.target.value)}
                />
                <Button
                  onClick={() =>
                    updatePreferences.mutate({
                      slackWebhookUrl: slackWebhookUrl || null,
                      emailNotifications,
                      slackNotifications
                    })
                  }
                  disabled={updatePreferences.isPending}
                >
                  Save Preferences
                </Button>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle>Team Roles</CardTitle>
              <CardDescription>Admins can change workspace roles for any teammate.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {usersQuery.isLoading ? (
                <Skeleton className="h-40" />
              ) : (
                users.map((user) => (
                  <div key={user.id} className="grid items-center gap-3 rounded-2xl border p-4 md:grid-cols-[1fr_180px_120px]">
                    <div className="flex items-center gap-3">
                      <Avatar alt={user.name} fallback={user.name} src={user.avatarUrl} />
                      <div>
                        <p className="font-medium">{user.name}</p>
                        <p className="text-sm text-muted-foreground">{user.email}</p>
                      </div>
                    </div>
                    <Select
                      options={[
                        { value: "ADMIN", label: "ADMIN" },
                        { value: "MANAGER", label: "MANAGER" },
                        { value: "MEMBER", label: "MEMBER" }
                      ]}
                      defaultValue={user.role}
                      onChange={(event) => {
                        updateRole.mutate({
                          userId: user.id,
                          role: event.target.value as "ADMIN" | "MANAGER" | "MEMBER"
                        });
                      }}
                    />
                    <p className="text-xs text-muted-foreground">Current: {user.role}</p>
                  </div>
                ))
              )}
            </CardContent>
          </Card>
        </div>
      )}
    </AppShell>
  );
}
