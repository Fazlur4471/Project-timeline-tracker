import { NextResponse } from "next/server";

import { notifyOverdueActivities } from "@/lib/notifications";

export async function GET() {
  await notifyOverdueActivities();
  return NextResponse.json({ ok: true });
}
