import { NextResponse } from "next/server";

import { notifyOverdueActivities } from "@/lib/notifications";

export const dynamic = "force-dynamic";

export async function GET() {
  await notifyOverdueActivities();
  return NextResponse.json({ ok: true });
}
