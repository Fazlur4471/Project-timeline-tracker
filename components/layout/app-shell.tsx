"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Bell, LayoutDashboard, Settings2, TimerReset } from "lucide-react";
import { trpc } from "@/lib/trpc";
import { roleLabels } from "@/lib/utils";
import { Avatar, Badge, ThemeToggle } from "@/components/ui";

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const isAuthScreen = pathname.startsWith("/sign-in") || pathname.startsWith("/sign-up");
  const { data: me } = trpc.user.me.useQuery(undefined, { retry: false, enabled: !isAuthScreen });
  const unreadCount = me?.notifications.filter((notification) => !notification.readAt).length ?? 0;

  if (isAuthScreen) {
    return <div className="min-h-screen">{children}</div>;
  }

  return (
    <div className="min-h-screen bg-background text-foreground">
      <div className="mx-auto grid min-h-screen max-w-[1600px] grid-cols-1 lg:grid-cols-[280px_minmax(0,1fr)]">
        <aside className="border-b border-border bg-slate-950 px-5 py-6 text-slate-50 lg:border-b-0 lg:border-r lg:px-6">
          <div className="mb-10 flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-amber-400 text-slate-950">
              <TimerReset className="h-6 w-6" />
            </div>
            <div>
              <p className="text-sm uppercase tracking-[0.32em] text-slate-400">Internal Ops</p>
              <h1 className="text-lg font-semibold">Timeline Tracker</h1>
            </div>
          </div>

          <nav className="space-y-2">
            {[
              { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
              { href: "/settings", label: "Settings", icon: Settings2 }
            ].map((item) => (
              <Link key={item.href} href={item.href} className="flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium text-slate-200 transition hover:bg-slate-900">
                <item.icon className="h-4 w-4" />
                {item.label}
              </Link>
            ))}
          </nav>

          <div className="mt-10 rounded-2xl border border-slate-800 bg-slate-900/70 p-4">
            <div className="flex items-center gap-3">
              <Avatar name={me?.name ?? "User"} src={me?.avatarUrl} />
              <div>
                <p className="font-medium">{me?.name ?? "Loading..."}</p>
                <p className="text-xs text-slate-400">{me?.email}</p>
              </div>
            </div>
            <div className="mt-4 flex items-center justify-between">
              <Badge className="border-slate-700 bg-slate-950 text-slate-100">{me ? roleLabels[me.role] : "Member"}</Badge>
              <div className="flex items-center gap-2 rounded-full border border-slate-800 px-3 py-1 text-xs text-slate-300">
                <Bell className="h-3.5 w-3.5" />
                {unreadCount} unread
              </div>
            </div>
            <Link href="/projects/demo" className="mt-4 inline-flex rounded-lg border border-slate-700 px-3 py-2 text-sm text-slate-100 transition hover:bg-slate-800">
              Open demo route
            </Link>
          </div>
        </aside>

        <main className="min-w-0">
          <header className="sticky top-0 z-20 flex items-center justify-between border-b border-border bg-background/90 px-4 py-4 backdrop-blur md:px-8">
            <div>
              <p className="text-sm text-muted-foreground">Team visibility for work in motion</p>
            </div>
            <ThemeToggle />
          </header>
          <div className="px-4 py-6 md:px-8 md:py-8">{children}</div>
        </main>
      </div>
    </div>
  );
}
