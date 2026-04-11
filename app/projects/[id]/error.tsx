"use client";

import { Button, Card, CardContent, CardHeader } from "@/components/ui";

export default function ProjectError({ reset }: { reset: () => void }) {
  return (
    <Card>
      <CardHeader>
        <h2 className="text-xl font-semibold">Project view failed to load</h2>
      </CardHeader>
      <CardContent>
        <Button onClick={reset}>Retry</Button>
      </CardContent>
    </Card>
  );
}
