"use client";

import { useEffect, useMemo, useState } from "react";
import { addDays, differenceInCalendarDays, eachWeekOfInterval, endOfQuarter, endOfWeek, format, startOfQuarter, startOfWeek } from "date-fns";
import type { ActivityListOutput } from "@/types";
import { Avatar, Badge, Button, Card, CardContent, CardHeader } from "@/components/ui";
import { formatDate, groupBy, priorityLabels, statusLabels } from "@/lib/utils";

type ActivityRecord = ActivityListOutput[number];
type ZoomLevel = "day" | "week" | "month" | "quarter";
type DragMode = "move" | "start" | "end";

const dayWidthMap: Record<ZoomLevel, number> = {
  day: 36,
  week: 18,
  month: 10,
  quarter: 6
};

function getDayWidth(zoom: ZoomLevel) {
  return dayWidthMap[zoom];
}

function getTimelineColumns(start: Date, end: Date, zoom: ZoomLevel) {
  if (zoom === "day") {
    return Array.from({ length: Math.max(differenceInCalendarDays(end, start) + 1, 1) }).map((_, index) => addDays(start, index));
  }

  if (zoom === "week") {
    return eachWeekOfInterval({ start, end });
  }

  if (zoom === "month") {
    return Array.from({ length: Math.max(differenceInCalendarDays(end, start) / 7, 1) }).map((_, index) => addDays(start, index * 7));
  }

  return [startOfQuarter(start), endOfQuarter(end)];
}

export function TimelineBoard({
  activities,
  onReschedule,
  onOpenActivity
}: {
  activities: ActivityRecord[];
  onReschedule: (activityId: string, startDate: Date, dueDate: Date) => void;
  onOpenActivity: (activityId: string) => void;
}) {
  const [zoom, setZoom] = useState<ZoomLevel>("week");
  const [dragging, setDragging] = useState<{
    id: string;
    mode: DragMode;
    originX: number;
    startDate: Date;
    dueDate: Date;
  } | null>(null);

  const bounds = useMemo(() => {
    const start = new Date(Math.min(...activities.map((activity) => +new Date(activity.startDate)), Date.now()));
    const end = new Date(Math.max(...activities.map((activity) => +new Date(activity.dueDate)), Date.now() + 10 * 24 * 60 * 60 * 1000));
    return {
      start: startOfWeek(addDays(start, -7)),
      end: endOfWeek(addDays(end, 7))
    };
  }, [activities]);

  useEffect(() => {
    function onMove(event: MouseEvent) {
      if (!dragging) {
        return;
      }

      const delta = Math.round((event.clientX - dragging.originX) / getDayWidth(zoom));
      if (delta === 0) {
        return;
      }

      const nextStart = dragging.mode === "end" ? dragging.startDate : addDays(dragging.startDate, delta);
      const nextEnd = dragging.mode === "start" ? dragging.dueDate : addDays(dragging.dueDate, delta);

      if (dragging.mode === "start") {
        const adjustedStart = addDays(dragging.startDate, delta);
        if (+adjustedStart <= +dragging.dueDate) {
          onReschedule(dragging.id, adjustedStart, dragging.dueDate);
        }
      } else if (dragging.mode === "end") {
        const adjustedEnd = addDays(dragging.dueDate, delta);
        if (+adjustedEnd >= +dragging.startDate) {
          onReschedule(dragging.id, dragging.startDate, adjustedEnd);
        }
      } else {
        onReschedule(dragging.id, nextStart, nextEnd);
      }
    }

    function onUp() {
      setDragging(null);
    }

    window.addEventListener("mousemove", onMove);
    window.addEventListener("mouseup", onUp);
    return () => {
      window.removeEventListener("mousemove", onMove);
      window.removeEventListener("mouseup", onUp);
    };
  }, [dragging, onReschedule, zoom]);

  const projects = groupBy(activities, (activity) => activity.project.name);
  const columns = getTimelineColumns(bounds.start, bounds.end, zoom);
  const dayWidth = getDayWidth(zoom);
  const totalDays = Math.max(differenceInCalendarDays(bounds.end, bounds.start) + 1, 1);

  return (
    <Card>
      <CardHeader className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h3 className="text-xl font-semibold">Timeline view</h3>
          <p className="text-sm text-muted-foreground">Drag a bar to shift dates. Resize from the edge handles for start and due changes.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          {(["day", "week", "month", "quarter"] as ZoomLevel[]).map((level) => (
            <Button key={level} variant={zoom === level ? "default" : "outline"} size="sm" onClick={() => setZoom(level)}>
              {level[0].toUpperCase() + level.slice(1)}
            </Button>
          ))}
        </div>
      </CardHeader>
      <CardContent>
        <div className="overflow-auto">
          <div style={{ minWidth: Math.max(totalDays * dayWidth, 960) }}>
            <div className="sticky top-0 z-10 grid border-b border-border bg-background/95 backdrop-blur" style={{ gridTemplateColumns: `240px repeat(${columns.length}, minmax(${dayWidth}px, 1fr))` }}>
              <div className="border-r border-border px-4 py-3 text-sm font-semibold">Project / Activity</div>
              {columns.map((column, index) => (
                <div key={index} className="border-r border-border px-2 py-3 text-center text-xs text-muted-foreground">
                  {zoom === "quarter" ? format(column, "QQQ yyyy") : format(column, zoom === "month" ? "MMM dd" : "dd MMM")}
                </div>
              ))}
            </div>
            <div className="space-y-4 pt-4">
              {Object.entries(projects).map(([projectName, projectActivities]) => (
                <div key={projectName}>
                  <div className="mb-2 flex items-center gap-3 px-2">
                    <Badge>{projectName}</Badge>
                    <span className="text-sm text-muted-foreground">{projectActivities.length} activities</span>
                  </div>
                  <div className="space-y-3">
                    {projectActivities.map((activity) => {
                      const offset = differenceInCalendarDays(new Date(activity.startDate), bounds.start);
                      const duration = Math.max(differenceInCalendarDays(new Date(activity.dueDate), new Date(activity.startDate)) + 1, 1);
                      return (
                        <div key={activity.id} className="grid items-center gap-0" style={{ gridTemplateColumns: `240px minmax(0, 1fr)` }}>
                          <button className="flex items-center gap-3 px-4 py-3 text-left" onClick={() => onOpenActivity(activity.id)}>
                            {activity.assignee ? <Avatar name={activity.assignee.name} src={activity.assignee.avatarUrl} className="h-8 w-8" /> : null}
                            <div>
                              <p className="font-medium">{activity.title}</p>
                              <p className="text-xs text-muted-foreground">{statusLabels[activity.status]} • {priorityLabels[activity.priority]}</p>
                            </div>
                          </button>
                          <div className="relative h-12 rounded-xl border border-border bg-muted/20">
                            <button
                              className="absolute top-1.5 flex h-9 items-center rounded-xl bg-primary/90 px-3 text-left text-primary-foreground shadow-soft"
                              style={{ left: offset * dayWidth, width: duration * dayWidth }}
                              onClick={() => onOpenActivity(activity.id)}
                              onMouseDown={(event) => {
                                if ((event.target as HTMLElement).dataset.handle) {
                                  return;
                                }
                                setDragging({
                                  id: activity.id,
                                  mode: "move",
                                  originX: event.clientX,
                                  startDate: new Date(activity.startDate),
                                  dueDate: new Date(activity.dueDate)
                                });
                              }}
                            >
                              <span data-handle="start" className="mr-2 h-6 w-1.5 cursor-ew-resize rounded-full bg-white/80" onMouseDown={(event) => {
                                event.stopPropagation();
                                setDragging({
                                  id: activity.id,
                                  mode: "start",
                                  originX: event.clientX,
                                  startDate: new Date(activity.startDate),
                                  dueDate: new Date(activity.dueDate)
                                });
                              }} />
                              <div className="min-w-0 flex-1 overflow-hidden text-ellipsis whitespace-nowrap text-sm font-medium">{activity.title}</div>
                              <span data-handle="end" className="ml-2 h-6 w-1.5 cursor-ew-resize rounded-full bg-white/80" onMouseDown={(event) => {
                                event.stopPropagation();
                                setDragging({
                                  id: activity.id,
                                  mode: "end",
                                  originX: event.clientX,
                                  startDate: new Date(activity.startDate),
                                  dueDate: new Date(activity.dueDate)
                                });
                              }} />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
        <div className="mt-4 rounded-xl border border-border bg-muted/30 p-3 text-sm text-muted-foreground">
          Range: {formatDate(bounds.start)} to {formatDate(bounds.end)}
        </div>
      </CardContent>
    </Card>
  );
}
