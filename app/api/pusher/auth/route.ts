import { auth, currentUser } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";
import { pusherServer } from "@/server/pusher";

export async function POST(request: Request) {
  if (!pusherServer) {
    return NextResponse.json({ error: "Pusher not configured" }, { status: 400 });
  }

  const { userId } = auth();
  const user = await currentUser();
  if (!userId || !user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const formData = await request.formData();
  const socketId = formData.get("socket_id")?.toString();
  const channelName = formData.get("channel_name")?.toString();

  if (!socketId || !channelName) {
    return NextResponse.json({ error: "Missing auth payload" }, { status: 400 });
  }

  const authResponse = pusherServer.authorizeChannel(socketId, channelName, {
    user_id: userId,
    user_info: {
      name: [user.firstName, user.lastName].filter(Boolean).join(" ") || user.username || user.primaryEmailAddress?.emailAddress,
      avatarUrl: user.imageUrl
    }
  });

  return NextResponse.json(authResponse);
}
