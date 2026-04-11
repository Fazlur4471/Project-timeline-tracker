import { auth } from "@clerk/nextjs/server";
import { fetchRequestHandler } from "@trpc/server/adapters/fetch";
import { db } from "@/server/db";

export async function createTrpcContext() {
  return {
    db,
    auth: auth()
  };
}

export type TrpcContext = Awaited<ReturnType<typeof createTrpcContext>>;
export { fetchRequestHandler };
