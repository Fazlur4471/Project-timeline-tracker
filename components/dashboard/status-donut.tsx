"use client";

import type { ActivityViewModel } from "@/types/view-models";

const colors: Record<ActivityViewModel["status"], string> = {
  TODO: "#8b9cb8",
  IN_PROGRESS: "#18a0a5",
  REVIEW: "#ff9c55",
  DONE: "#2fbf71",
  BLOCKED: "#f05b5b"
};

export function StatusDonut({ activities }: { activities: ActivityViewModel[] }) {
  const total = activities.length || 1;
  const counts = {
    TODO: activities.filter((item) => item.status === "TODO").length,
    IN_PROGRESS: activities.filter((item) => item.status === "IN_PROGRESS").length,
    REVIEW: activities.filter((item) => item.status === "REVIEW").length,
    DONE: activities.filter((item) => item.status === "DONE").length,
    BLOCKED: activities.filter((item) => item.status === "BLOCKED").length
  };

  let offset = 0;
  const circumference = 2 * Math.PI * 42;
  const segments = Object.entries(counts).map(([status, count]) => {
    const value = (count / total) * circumference;
    const segment = {
      status,
      value,
      offset
    };
    offset += value;
    return segment;
  });

  return (
    <div className="flex flex-col gap-5 lg:flex-row lg:items-center">
      <svg viewBox="0 0 120 120" className="h-40 w-40">
        <circle cx="60" cy="60" r="42" fill="none" stroke="rgba(148,163,184,0.18)" strokeWidth="14" />
        {segments.map((segment) => (
          <circle
            key={segment.status}
            cx="60"
            cy="60"
            r="42"
            fill="none"
            stroke={colors[segment.status as ActivityViewModel["status"]]}
            strokeWidth="14"
            strokeDasharray={`${segment.value} ${circumference - segment.value}`}
            strokeDashoffset={-segment.offset}
            strokeLinecap="round"
            transform="rotate(-90 60 60)"
          />
        ))}
        <text x="50%" y="48%" textAnchor="middle" className="fill-current text-sm font-semibold">
          {activities.length}
        </text>
        <text x="50%" y="60%" textAnchor="middle" className="fill-current text-[10px] uppercase tracking-[0.2em]">
          Tasks
        </text>
      </svg>
      <div className="space-y-3">
        {Object.entries(counts).map(([status, count]) => (
          <div key={status} className="flex items-center gap-3 text-sm">
            <span className="h-3 w-3 rounded-full" style={{ backgroundColor: colors[status as ActivityViewModel["status"]] }} />
            <span className="min-w-28">{status.replace("_", " ")}</span>
            <span className="font-semibold">{count}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
