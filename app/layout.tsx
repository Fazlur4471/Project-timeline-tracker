import type { Metadata } from "next";
import type { ReactNode } from "react";
import { ClerkProvider } from "@clerk/nextjs";
import { Manrope, Space_Grotesk } from "next/font/google";

import "@/app/globals.css";

import { ThemeProvider } from "@/components/providers/theme-provider";
import { TrpcProvider } from "@/components/providers/trpc-provider";

const bodyFont = Manrope({
  subsets: ["latin"],
  variable: "--font-body"
});

const displayFont = Space_Grotesk({
  subsets: ["latin"],
  variable: "--font-display"
});

export const metadata: Metadata = {
  title: "Timeline Tracker",
  description: "Internal team timeline tracker with list, kanban, and gantt views."
};

export default function RootLayout({ children }: { children: ReactNode }) {
  const hasValidClerkKeys =
    Boolean(process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY) &&
    Boolean(process.env.CLERK_SECRET_KEY) &&
    !String(process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY).includes("replace_me") &&
    !String(process.env.CLERK_SECRET_KEY).includes("replace_me");

  const app = (
    <html lang="en" suppressHydrationWarning>
      <body className={`${bodyFont.variable} ${displayFont.variable} font-sans`}>
        <ThemeProvider>
          <TrpcProvider>{children}</TrpcProvider>
        </ThemeProvider>
      </body>
    </html>
  );

  return hasValidClerkKeys ? <ClerkProvider>{app}</ClerkProvider> : app;
}
