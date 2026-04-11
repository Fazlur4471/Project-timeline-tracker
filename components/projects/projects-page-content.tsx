"use client";

import Link from "next/link";

import { AppShell } from "@/components/app-shell";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { formatDate } from "@/lib/utils";
import { api } from "@/lib/trpc";
import type { ProjectSummary } from "@/types/view-models";

export function ProjectsPageContent() {
  const projectsQuery = api.project.list.useQuery();

  return (
    <AppShell title="Projects" subtitle="Project-level timelines and delivery health across the workspace.">
      <div className="grid gap-4 lg:grid-cols-2">
        {projectsQuery.isLoading
          ? Array.from({ length: 4 }).map((_, index) => <Skeleton key={index} className="h-56" />)
          : ((projectsQuery.data ?? []) as ProjectSummary[]).map((project) => (
              <Link key={project.id} href={`/projects/${project.id}`}>
                <Card className="h-full">
                  <CardHeader>
                    <div className="flex items-center justify-between gap-3">
                      <CardTitle>{project.name}</CardTitle>
                      <Badge>{project.status}</Badge>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    <p className="text-sm text-muted-foreground">{project.description ?? "No description provided."}</p>
                    <div className="flex flex-wrap gap-2">
                      <Badge>Total {project.totalActivities}</Badge>
                      <Badge>Done {project.completedActivities}</Badge>
                      <Badge>Overdue {project.overdueActivities}</Badge>
                    </div>
                    <p className="text-sm text-muted-foreground">
                      {formatDate(project.startDate)} to {formatDate(project.endDate)}
                    </p>
                  </CardContent>
                </Card>
              </Link>
            ))}
      </div>
    </AppShell>
  );
}
