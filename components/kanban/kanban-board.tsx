"use client";

import { useState } from "react";
import { DndContext, DragOverlay, type DragEndEvent, type DragStartEvent } from "@dnd-kit/core";

import { KanbanCard } from "@/components/kanban/kanban-card";
import { KanbanColumn } from "@/components/kanban/kanban-column";
import { api } from "@/lib/trpc";
import type { ActivityViewModel } from "@/types/view-models";

const statuses: ActivityViewModel["status"][] = ["TODO", "IN_PROGRESS", "REVIEW", "DONE", "BLOCKED"];

export function KanbanBoard({
  activities,
  projectId,
  onSelectActivity
}: {
  activities: ActivityViewModel[];
  projectId?: string;
  onSelectActivity: (activityId: string) => void;
}) {
  const utils = api.useUtils();
  const mutation = api.activity.update.useMutation({
    onSettled: async () => {
      await utils.activity.list.invalidate();
    }
  });
  const [activeActivity, setActiveActivity] = useState<ActivityViewModel | null>(null);

  async function handleDragEnd(event: DragEndEvent) {
    setActiveActivity(null);

    const activity = event.active.data.current?.activity as ActivityViewModel | undefined;
    const nextStatus = event.over?.id as ActivityViewModel["status"] | undefined;

    if (!activity || !nextStatus || activity.status === nextStatus) {
      return;
    }

    utils.activity.list.setData(undefined, (current) =>
      current?.map((item) => (item.id === activity.id ? { ...item, status: nextStatus } : item)),
    );

    await mutation.mutateAsync({
      id: activity.id,
      status: nextStatus
    });
  }

  return (
    <DndContext
      onDragStart={(event: DragStartEvent) => {
        setActiveActivity(event.active.data.current?.activity as ActivityViewModel);
      }}
      onDragEnd={handleDragEnd}
    >
      <div className="grid gap-4 xl:grid-cols-5">
        {statuses.map((status) => (
          <KanbanColumn
            key={status}
            status={status}
            activities={activities.filter((activity) => activity.status === status && (!projectId || activity.projectId === projectId))}
            onSelect={onSelectActivity}
          />
        ))}
      </div>
      <DragOverlay>{activeActivity ? <KanbanCard activity={activeActivity} overlay /> : null}</DragOverlay>
    </DndContext>
  );
}
