"use client";

import type { ReactNode } from "react";
import type { Route } from "next";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { LayoutDashboard, ListChecks, Settings, UserCircle2 } from "lucide-react";
import { UserButton } from "@clerk/nextjs";

import { NotificationBell } from "@/components/notification-bell";
import { ThemeToggle } from "@/components/theme-toggle";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { api } from "@/lib/trpc";

type AppShellProps = {
  title: string;
  subtitle: string;
  children: ReactNode;
};

const navItems = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/projects", label: "Projects", icon: ListChecks },
  { href: "/settings", label: "Settings", icon: Settings }
] as const satisfies ReadonlyArray<{ href: Route; label: string; icon: typeof LayoutDashboard }>;

export function AppShell({ title, subtitle, children }: AppShellProps) {
  const pathname = usePathname();
  const projects = api.project.list.useQuery();
  const hasClerkPublishableKey =
    Boolean(process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY) &&
    !String(process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY).includes("replace_me");

  return (
    <div className="min-h-screen px-4 py-4 lg:px-6">
      <div className="mx-auto grid max-w-[1600px] gap-4 lg:grid-cols-[260px_minmax(0,1fr)]">
        <Card className="sticky top-4 h-fit p-5">
          <div>
            <p className="font-display text-2xl font-semibold">Timeline</p>
            <p className="mt-1 text-sm text-muted-foreground">Internal delivery tracker</p>
          </div>
          <nav className="mt-8 space-y-2">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = pathname === item.href || pathname.startsWith(`${item.href}/`);

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    "flex items-center gap-3 rounded-2xl px-4 py-3 text-sm font-medium transition",
                    active ? "bg-primary text-primary-foreground" : "hover:bg-accent/70",
                  )}
                >
                  <Icon className="h-4 w-4" />
                  {item.label}
                </Link>
              );
            })}
          </nav>
          <div className="mt-8">
            <p className="mb-3 text-xs font-semibold uppercase tracking-[0.2em] text-muted-foreground">Projects</p>
            <div className="space-y-2">
              {projects.data?.slice(0, 6).map((project) => (
                <Link
                  key={project.id}
                  href={`/projects/${project.id}` as Route}
                  className="block rounded-2xl border border-transparent px-4 py-3 text-sm hover:border-border hover:bg-accent/40"
                >
                  <p className="font-medium">{project.name}</p>
                  <p className="text-xs text-muted-foreground">{project.totalActivities} activities</p>
                </Link>
              ))}
            </div>
          </div>
        </Card>
        <div className="space-y-4">
          <Card className="flex flex-col gap-4 p-5 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <p className="text-sm uppercase tracking-[0.26em] text-muted-foreground">Workspace</p>
              <h1 className="mt-2 font-display text-3xl font-semibold">{title}</h1>
              <p className="mt-2 max-w-2xl text-sm text-muted-foreground">{subtitle}</p>
            </div>
            <div className="flex items-center gap-3 self-start lg:self-auto">
              <NotificationBell />
              <ThemeToggle />
              <div className="flex items-center gap-3 rounded-full border px-3 py-2">
                <UserCircle2 className="h-4 w-4 text-muted-foreground" />
                {hasClerkPublishableKey ? (
                  <UserButton afterSignOutUrl="/sign-in" />
                ) : (
                  <span className="text-xs text-muted-foreground">Auth not configured</span>
                )}
              </div>
            </div>
          </Card>
          <main>{children}</main>
        </div>
      </div>
    </div>
  );
}
