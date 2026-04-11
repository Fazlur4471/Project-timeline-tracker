import { AppShell } from "@/components/app-shell";
import { ProjectWorkspace } from "@/components/projects/project-workspace";

export default function ProjectDetailRoute({
  params
}: {
  params: {
    id: string;
  };
}) {
  return (
    <AppShell title="Project Workspace" subtitle="Switch between list, kanban, and timeline views for this project.">
      <ProjectWorkspace projectId={params.id} />
    </AppShell>
  );
}
