"use client";

import { useDroppable } from "@dnd-kit/core";

import { KanbanCard } from "@/components/kanban/kanban-card";
import { Badge } from "@/components/ui/badge";
import type { ActivityViewModel } from "@/types/view-models";

export function KanbanColumn({
  status,
  activities,
  onSelect
}: {
  status: ActivityViewModel["status"];
  activities: ActivityViewModel[];
  onSelect: (activityId: string) => void;
}) {
  const { isOver, setNodeRef } = useDroppable({
    id: status
  });

  return (
    <div ref={setNodeRef} className={`rounded-[1.75rem] border p-4 ${isOver ? "bg-accent/40" : "bg-card/60"}`}>
      <div className="mb-4 flex items-center justify-between">
        <h3 className="font-display text-lg font-semibold">{status.replace("_", " ")}</h3>
        <Badge>{activities.length}</Badge>
      </div>
      <div className="space-y-3">
        {activities.map((activity) => (
          <KanbanCard key={activity.id} activity={activity} onSelect={() => onSelect(activity.id)} />
        ))}
      </div>
    </div>
  );
}
