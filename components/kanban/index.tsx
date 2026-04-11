"use client";

import { DndContext, DragEndEvent, PointerSensor, closestCorners, useSensor, useSensors } from "@dnd-kit/core";
import { SortableContext, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { ActivityStatus } from "@prisma/client";
import { CalendarDays, MessageSquare } from "lucide-react";
import { formatDate, priorityLabels, statusLabels } from "@/lib/utils";
import type { ActivityListOutput } from "@/types";
import { Avatar, Badge, Card, CardContent, CardHeader } from "@/components/ui";

type ActivityRecord = ActivityListOutput[number];

const columns: ActivityStatus[] = ["TODO", "IN_PROGRESS", "REVIEW", "DONE", "BLOCKED"];

export function KanbanBoard({
  activities,
  onStatusChange,
  onOpenActivity
}: {
  activities: ActivityRecord[];
  onStatusChange: (activityId: string, status: ActivityStatus) => void;
  onOpenActivity: (activityId: string) => void;
}) {
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 8 } }));

  function handleDragEnd(event: DragEndEvent) {
    const activityId = event.active.id.toString();
    const nextColumn = event.over?.id?.toString() as ActivityStatus | undefined;
    if (!nextColumn || !columns.includes(nextColumn)) {
      return;
    }
    onStatusChange(activityId, nextColumn);
  }

  return (
    <DndContext sensors={sensors} collisionDetection={closestCorners} onDragEnd={handleDragEnd}>
      <div className="grid gap-4 xl:grid-cols-5">
        {columns.map((status) => {
          const items = activities.filter((activity) => activity.status === status);
          return (
            <Card key={status} id={status} className="overflow-hidden">
              <CardHeader className="border-b border-border bg-muted/30">
                <div className="flex items-center justify-between gap-3">
                  <h3 className="font-semibold">{statusLabels[status]}</h3>
                  <Badge>{items.length}</Badge>
                </div>
              </CardHeader>
              <CardContent className="space-y-3 p-4">
                <SortableContext items={items.map((item) => item.id)} strategy={verticalListSortingStrategy}>
                  {items.map((activity) => (
                    <button
                      key={activity.id}
                      className="w-full rounded-2xl border border-border bg-background p-4 text-left transition hover:border-primary/30 hover:bg-accent/20"
                      onClick={() => onOpenActivity(activity.id)}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <p className="font-medium">{activity.title}</p>
                          <p className="mt-1 text-sm text-muted-foreground">{activity.project.name}</p>
                        </div>
                        <Badge className="text-[10px] uppercase">{priorityLabels[activity.priority]}</Badge>
                      </div>
                      <div className="mt-4 flex items-center justify-between gap-3 text-sm text-muted-foreground">
                        <div className="flex items-center gap-2">
                          <CalendarDays className="h-4 w-4" />
                          {formatDate(activity.dueDate, "dd MMM")}
                        </div>
                        <div className="flex items-center gap-2">
                          <MessageSquare className="h-4 w-4" />
                          {activity.comments.length}
                        </div>
                      </div>
                      <div className="mt-4 flex items-center justify-between gap-3">
                        {activity.assignee ? <Avatar name={activity.assignee.name} src={activity.assignee.avatarUrl} className="h-8 w-8" /> : <span className="text-xs text-muted-foreground">Unassigned</span>}
                        <Badge>{statusLabels[activity.status]}</Badge>
                      </div>
                    </button>
                  ))}
                </SortableContext>
              </CardContent>
            </Card>
          );
        })}
      </div>
    </DndContext>
  );
}
