"use client";

import { useEffect } from "react";

import { getPusherClient } from "@/lib/pusher-client";
import { api } from "@/lib/trpc";

export function useProjectRealtime(projectId?: string) {
  const utils = api.useUtils();

  useEffect(() => {
    if (!projectId) {
      return;
    }

    const pusher = getPusherClient();

    if (!pusher) {
      return;
    }

    const channel = pusher.subscribe(`project-${projectId}`);
    const invalidate = () => {
      void utils.activity.list.invalidate();
      void utils.project.list.invalidate();
      void utils.notification.list.invalidate();
      void utils.auditLog.invalidate();
      void utils.comment.invalidate();
    };

    channel.bind_global(invalidate);

    return () => {
      channel.unbind_global(invalidate);
      pusher.unsubscribe(`project-${projectId}`);
    };
  }, [projectId, utils]);
}
