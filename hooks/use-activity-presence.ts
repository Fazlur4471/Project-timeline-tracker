"use client";

import { useEffect, useState } from "react";

import { getPusherClient } from "@/lib/pusher-client";

type PresenceUser = {
  id: string;
  name: string;
  avatarUrl?: string | null;
};

export function useActivityPresence(activityId?: string) {
  const [editors, setEditors] = useState<PresenceUser[]>([]);

  useEffect(() => {
    if (!activityId) {
      return;
    }

    const pusher = getPusherClient();

    if (!pusher) {
      return;
    }

    const channel = pusher.subscribe(`presence-activity-${activityId}`) as any;

    const readMembers = () => {
      const members = Object.values(channel.members?.members ?? {}).map((member: any) => ({
        id: String(member.id),
        name: String(member.info?.name ?? "Unknown"),
        avatarUrl: typeof member.info?.avatarUrl === "string" ? member.info.avatarUrl : null
      }));

      setEditors(members);
    };

    channel.bind("pusher:subscription_succeeded", readMembers);
    channel.bind("pusher:member_added", readMembers);
    channel.bind("pusher:member_removed", readMembers);

    return () => {
      channel.unbind("pusher:subscription_succeeded", readMembers);
      channel.unbind("pusher:member_added", readMembers);
      channel.unbind("pusher:member_removed", readMembers);
      pusher.unsubscribe(`presence-activity-${activityId}`);
    };
  }, [activityId]);

  return editors;
}
