"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  addDays,
  differenceInCalendarDays,
  eachDayOfInterval,
  eachMonthOfInterval,
  eachWeekOfInterval,
  format,
  max,
  min,
  startOfMonth,
  startOfQuarter,
  startOfWeek
} from "date-fns";

import { ZoomControls, type TimelineZoom } from "@/components/timeline/zoom-controls";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { api } from "@/lib/trpc";
import type { ActivityViewModel, ProjectSummary } from "@/types/view-models";

type DragMode = "move" | "start" | "end";

type DragState = {
  activityId: string;
  mode: DragMode;
  startX: number;
  originalStart: Date;
  originalDue: Date;
  previewStart: Date;
  previewDue: Date;
};

function getTimelineMarks(start: Date, end: Date, zoom: TimelineZoom) {
  switch (zoom) {
    case "day":
      return eachDayOfInterval({ start, end }).map((date) => ({ label: format(date, "MMM d"), date }));
    case "week":
      return eachWeekOfInterval({ start, end }).map((date) => ({ label: format(date, "MMM d"), date: startOfWeek(date) }));
    case "month":
      return eachMonthOfInterval({ start, end }).map((date) => ({ label: format(date, "MMM"), date: startOfMonth(date) }));
    case "quarter":
      return eachMonthOfInterval({ start, end })
        .filter((date) => startOfQuarter(date).getMonth() === date.getMonth())
        .map((date) => ({ label: `Q${Math.floor(date.getMonth() / 3) + 1} ${format(date, "yyyy")}`, date: startOfQuarter(date) }));
  }
}

export function TimelineView({
  activities,
  projects,
  projectId,
  onSelectActivity
}: {
  activities: ActivityViewModel[];
  projects: ProjectSummary[];
  projectId?: string;
  onSelectActivity: (activityId: string) => void;
}) {
  const [zoom, setZoom] = useState<TimelineZoom>("week");
  const [dragState, setDragState] = useState<DragState | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const utils = api.useUtils();
  const updateActivity = api.activity.update.useMutation({
    onSettled: async () => {
      await utils.activity.list.invalidate();
    }
  });

  const filteredActivities = projectId ? activities.filter((activity) => activity.projectId === projectId) : activities;

  const rangeStart = useMemo(() => {
    if (!filteredActivities.length) {
      return new Date();
    }

    return min(filteredActivities.map((activity) => new Date(activity.startDate)));
  }, [filteredActivities]);

  const rangeEnd = useMemo(() => {
    if (!filteredActivities.length) {
      return addDays(new Date(), 30);
    }

    return max(filteredActivities.map((activity) => new Date(activity.dueDate)));
  }, [filteredActivities]);

  const totalDays = Math.max(differenceInCalendarDays(rangeEnd, rangeStart) + 1, 1);
  const marks = getTimelineMarks(rangeStart, rangeEnd, zoom);

  useEffect(() => {
    if (!dragState) {
      return;
    }

    const activeDrag = dragState;

    function handleMove(event: MouseEvent) {
      if (!containerRef.current) {
        return;
      }

      const width = containerRef.current.getBoundingClientRect().width || 1;
      const dayDelta = Math.round(((event.clientX - activeDrag.startX) / width) * totalDays);

      let nextStart = activeDrag.originalStart;
      let nextDue = activeDrag.originalDue;

      if (activeDrag.mode === "move") {
        nextStart = addDays(activeDrag.originalStart, dayDelta);
        nextDue = addDays(activeDrag.originalDue, dayDelta);
      }

      if (activeDrag.mode === "start") {
        nextStart = addDays(activeDrag.originalStart, dayDelta);
        if (nextStart > nextDue) {
          nextStart = nextDue;
        }
      }

      if (activeDrag.mode === "end") {
        nextDue = addDays(activeDrag.originalDue, dayDelta);
        if (nextDue < nextStart) {
          nextDue = nextStart;
        }
      }

      setDragState((current) =>
        current
          ? {
              ...current,
              previewStart: nextStart,
              previewDue: nextDue
            }
          : current,
      );
    }

    async function handleUp() {
      if (activeDrag.previewStart.getTime() !== activeDrag.originalStart.getTime() || activeDrag.previewDue.getTime() !== activeDrag.originalDue.getTime()) {
        utils.activity.list.setData(undefined, (current) =>
          current?.map((item) =>
            item.id === activeDrag.activityId
              ? { ...item, startDate: activeDrag.previewStart, dueDate: activeDrag.previewDue }
              : item,
          ),
        );

        await updateActivity.mutateAsync({
          id: activeDrag.activityId,
          startDate: activeDrag.previewStart,
          dueDate: activeDrag.previewDue
        });
      }

      setDragState(null);
    }

    window.addEventListener("mousemove", handleMove);
    window.addEventListener("mouseup", handleUp, { once: true });

    return () => {
      window.removeEventListener("mousemove", handleMove);
      window.removeEventListener("mouseup", handleUp);
    };
  }, [dragState, totalDays, updateActivity, utils]);

  const projectsById = new Map(projects.map((project) => [project.id, project]));
  const grouped = filteredActivities.reduce<Record<string, ActivityViewModel[]>>((accumulator, activity) => {
    accumulator[activity.projectId] = accumulator[activity.projectId] ?? [];
    accumulator[activity.projectId].push(activity);
    return accumulator;
  }, {});

  return (
    <Card>
      <CardHeader className="gap-4 lg:flex-row lg:items-center lg:justify-between">
        <CardTitle>Timeline View</CardTitle>
        <ZoomControls value={zoom} onChange={setZoom} />
      </CardHeader>
      <CardContent>
        {!filteredActivities.length ? (
          <p className="text-sm text-muted-foreground">No activities available for the selected project.</p>
        ) : (
          <div className="overflow-x-auto" ref={containerRef}>
            <div className="min-w-[980px]">
              <div className="grid grid-cols-[260px_minmax(720px,1fr)] border-b pb-3">
                <div className="px-4 text-xs font-semibold uppercase tracking-[0.2em] text-muted-foreground">Activities</div>
                <div className="grid" style={{ gridTemplateColumns: `repeat(${marks.length}, minmax(80px, 1fr))` }}>
                  {marks.map((mark) => (
                    <div key={mark.label + mark.date.toISOString()} className="px-2 text-xs font-medium text-muted-foreground">
                      {mark.label}
                    </div>
                  ))}
                </div>
              </div>
              <div className="space-y-8 pt-6">
                {Object.entries(grouped).map(([currentProjectId, projectActivities]) => (
                  <div key={currentProjectId}>
                    <div className="mb-4 flex items-center justify-between px-4">
                      <div>
                        <h3 className="font-display text-xl font-semibold">{projectsById.get(currentProjectId)?.name ?? "Project"}</h3>
                        <p className="text-sm text-muted-foreground">{projectsById.get(currentProjectId)?.description ?? "Project timeline"}</p>
                      </div>
                      <Badge>{projectActivities.length} items</Badge>
                    </div>
                    <div className="space-y-3">
                      {projectActivities.map((activity) => {
                        const preview = dragState?.activityId === activity.id ? dragState : null;
                        const start = preview?.previewStart ?? new Date(activity.startDate);
                        const due = preview?.previewDue ?? new Date(activity.dueDate);
                        const left = (differenceInCalendarDays(start, rangeStart) / totalDays) * 100;
                        const width = ((differenceInCalendarDays(due, start) + 1) / totalDays) * 100;

                        return (
                          <div key={activity.id} className="grid grid-cols-[260px_minmax(720px,1fr)] items-center gap-4">
                            <button className="rounded-2xl border p-4 text-left hover:bg-accent/30" onClick={() => onSelectActivity(activity.id)}>
                              <div className="flex items-center justify-between gap-3">
                                <p className="font-medium">{activity.title}</p>
                                <Badge>{activity.status}</Badge>
                              </div>
                              <div className="mt-3 flex items-center gap-3 text-sm text-muted-foreground">
                                {activity.assignee ? (
                                  <>
                                    <Avatar alt={activity.assignee.name} fallback={activity.assignee.name} src={activity.assignee.avatarUrl} className="h-7 w-7" />
                                    <span>{activity.assignee.name}</span>
                                  </>
                                ) : (
                                  <span>Unassigned</span>
                                )}
                              </div>
                            </button>
                            <div className="relative h-16 rounded-2xl bg-muted/40">
                              {marks.map((mark) => (
                                <div
                                  key={mark.label + mark.date.toISOString()}
                                  className="absolute inset-y-0 border-l border-border/60"
                                  style={{
                                    left: `${(differenceInCalendarDays(mark.date, rangeStart) / totalDays) * 100}%`
                                  }}
                                />
                              ))}
                              <div
                                className="absolute top-3 h-10 rounded-full bg-primary/90 text-primary-foreground shadow-lg"
                                style={{ left: `${left}%`, width: `${Math.max(width, 3)}%` }}
                              >
                                <button
                                  className="absolute inset-y-0 left-3 right-3 flex items-center justify-between gap-3 text-left text-xs font-semibold"
                                  onMouseDown={(event) =>
                                    setDragState({
                                      activityId: activity.id,
                                      mode: "move",
                                      startX: event.clientX,
                                      originalStart: new Date(activity.startDate),
                                      originalDue: new Date(activity.dueDate),
                                      previewStart: new Date(activity.startDate),
                                      previewDue: new Date(activity.dueDate)
                                    })
                                  }
                                  onClick={() => onSelectActivity(activity.id)}
                                >
                                  <span className="truncate">{activity.title}</span>
                                  <span>{format(due, "MMM d")}</span>
                                </button>
                                <button
                                  className="absolute inset-y-0 left-0 w-3 rounded-l-full bg-secondary/70"
                                  onMouseDown={(event) => {
                                    event.stopPropagation();
                                    setDragState({
                                      activityId: activity.id,
                                      mode: "start",
                                      startX: event.clientX,
                                      originalStart: new Date(activity.startDate),
                                      originalDue: new Date(activity.dueDate),
                                      previewStart: new Date(activity.startDate),
                                      previewDue: new Date(activity.dueDate)
                                    });
                                  }}
                                />
                                <button
                                  className="absolute inset-y-0 right-0 w-3 rounded-r-full bg-secondary/70"
                                  onMouseDown={(event) => {
                                    event.stopPropagation();
                                    setDragState({
                                      activityId: activity.id,
                                      mode: "end",
                                      startX: event.clientX,
                                      originalStart: new Date(activity.startDate),
                                      originalDue: new Date(activity.dueDate),
                                      previewStart: new Date(activity.startDate),
                                      previewDue: new Date(activity.dueDate)
                                    });
                                  }}
                                />
                              </div>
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
        )}
      </CardContent>
    </Card>
  );
}
