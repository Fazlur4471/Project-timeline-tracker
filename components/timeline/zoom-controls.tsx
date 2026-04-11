"use client";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export type TimelineZoom = "day" | "week" | "month" | "quarter";

const zoomLevels: TimelineZoom[] = ["day", "week", "month", "quarter"];

export function ZoomControls({
  value,
  onChange
}: {
  value: TimelineZoom;
  onChange: (zoom: TimelineZoom) => void;
}) {
  return (
    <div className="flex flex-wrap gap-2">
      {zoomLevels.map((zoom) => (
        <Button
          key={zoom}
          variant="outline"
          className={cn(value === zoom ? "bg-primary text-primary-foreground hover:bg-primary" : "")}
          onClick={() => onChange(zoom)}
        >
          {zoom[0].toUpperCase() + zoom.slice(1)}
        </Button>
      ))}
    </div>
  );
}
