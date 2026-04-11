"use client";

import { Button, Card, CardContent, CardHeader } from "@/components/ui";

export default function RootError({ error, reset }: { error: Error; reset: () => void }) {
  return (
    <Card>
      <CardHeader>
        <h2 className="text-xl font-semibold">Something went sideways</h2>
        <p className="text-sm text-muted-foreground">{error.message}</p>
      </CardHeader>
      <CardContent>
        <Button onClick={() => reset()}>Try again</Button>
      </CardContent>
    </Card>
  );
}
