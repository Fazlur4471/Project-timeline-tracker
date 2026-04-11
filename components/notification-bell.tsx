"use client";

import Link from "next/link";
import { Bell } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatRelativeDate } from "@/lib/utils";
import { api } from "@/lib/trpc";

export function NotificationBell() {
  const notifications = api.notification.list.useQuery();
  const markRead = api.notification.markRead.useMutation({
    onSuccess: () => {
      void notifications.refetch();
    }
  });

  const unreadCount = notifications.data?.filter((item) => !item.readAt).length ?? 0;

  return (
    <div className="relative">
      <details className="group">
        <summary className="list-none">
          <Button variant="outline" size="icon">
            <Bell className="h-4 w-4" />
          </Button>
          {unreadCount > 0 ? (
            <Badge className="absolute -right-2 -top-2 h-6 min-w-6 justify-center bg-secondary text-secondary-foreground">
              {unreadCount}
            </Badge>
          ) : null}
        </summary>
        <Card className="absolute right-0 top-14 z-30 w-[22rem]">
          <CardHeader className="pb-3">
            <CardTitle>Notifications</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {notifications.data?.length ? (
              notifications.data.map((notification) => (
                <button
                  key={notification.id}
                  className="block w-full rounded-2xl border p-3 text-left hover:bg-accent/40"
                  onClick={() => {
                    if (!notification.readAt) {
                      markRead.mutate({ id: notification.id });
                    }
                  }}
                >
                  <div className="flex items-center justify-between gap-3">
                    <p className="font-medium">{notification.title}</p>
                    {!notification.readAt ? <span className="h-2.5 w-2.5 rounded-full bg-secondary" /> : null}
                  </div>
                  <p className="mt-1 text-sm text-muted-foreground">{notification.message}</p>
                  {notification.activityId ? (
                    <Link className="mt-2 inline-block text-xs text-primary" href={`/activities/${notification.activityId}`}>
                      Open activity
                    </Link>
                  ) : null}
                  <p className="mt-2 text-xs text-muted-foreground">{formatRelativeDate(notification.createdAt)}</p>
                </button>
              ))
            ) : (
              <p className="text-sm text-muted-foreground">No notifications yet.</p>
            )}
          </CardContent>
        </Card>
      </details>
    </div>
  );
}
