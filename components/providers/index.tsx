"use client";

import { ThemeProvider } from "next-themes";
import { ReactQueryDevtools } from "@tanstack/react-query-devtools";
import { TrpcReactProvider } from "@/lib/trpc";

export function AppProviders({ children }: { children: React.ReactNode }) {
  return (
    <ThemeProvider attribute="class" defaultTheme="system" enableSystem disableTransitionOnChange>
      <TrpcReactProvider>
        {children}
        <ReactQueryDevtools initialIsOpen={false} />
      </TrpcReactProvider>
    </ThemeProvider>
  );
}
