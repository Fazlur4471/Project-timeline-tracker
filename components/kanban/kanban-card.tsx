"use client";

import { useDraggable } from "@dnd-kit/core";
import { CSS } from "@dnd-kit/utilities";

import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { formatDate } from "@/lib/utils";
import type { ActivityViewModel } from "@/types/view-models";

export function KanbanCard({
  activity,
  overlay = false,
  onSelect
}: {
  activity: ActivityViewModel;
  overlay?: boolean;
  onSelect?: () => void;
}) {
  const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({
    id: activity.id,
    disabled: overlay,
    data: {
      activity
    }
  });

  const style = overlay
    ? undefined
    : {
        transform: CSS.Translate.toString(transform)
      };

  return (
    <Card
      ref={setNodeRef}
      style={style}
      className={`cursor-grab border-border/70 p-4 ${isDragging ? "opacity-40" : ""}`}
      onClick={onSelect}
      {...attributes}
      {...listeners}
    >
      <div className="flex items-start justify-between gap-3">
        <p className="font-medium">{activity.title}</p>
        <Badge>{activity.priority}</Badge>
      </div>
      <p className="mt-2 text-sm text-muted-foreground">{activity.project.name}</p>
      <div className="mt-4 flex items-center justify-between gap-3">
        {activity.assignee ? (
          <div className="flex items-center gap-2">
            <Avatar alt={activity.assignee.name} fallback={activity.assignee.name} src={activity.assignee.avatarUrl} className="h-8 w-8" />
            <span className="text-sm">{activity.assignee.name}</span>
          </div>
        ) : (
          <span className="text-sm text-muted-foreground">Unassigned</span>
        )}
        <div className="text-right text-xs text-muted-foreground">
          <p>{formatDate(activity.dueDate, "MMM d")}</p>
          <p>{activity._count.comments} comments</p>
        </div>
      </div>
    </Card>
  );
}
