import PusherServer from "pusher";

export const pusherServer = process.env.PUSHER_APP_ID
  ? new PusherServer({
      appId: process.env.PUSHER_APP_ID,
      key: process.env.PUSHER_KEY ?? "",
      secret: process.env.PUSHER_SECRET ?? "",
      cluster: process.env.NEXT_PUBLIC_PUSHER_CLUSTER ?? "ap2",
      useTLS: true
    })
  : null;

export async function triggerProjectEvent(projectId: string, event: string, payload: unknown) {
  if (!pusherServer) {
    return;
  }

  await pusherServer.trigger(`project-${projectId}`, event, payload);
}
