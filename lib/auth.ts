import { auth, currentUser } from "@clerk/nextjs/server";
import { Role, type User } from "@prisma/client";
import { TRPCError } from "@trpc/server";
import { roleRank } from "@/lib/utils";
import { db } from "@/server/db";

export async function syncClerkUser() {
  const clerkUser = await currentUser();
  if (!clerkUser) {
    return null;
  }

  const email = clerkUser.emailAddresses[0]?.emailAddress;
  if (!email) {
    return null;
  }

  return db.user.upsert({
    where: { clerkId: clerkUser.id },
    update: {
      name: [clerkUser.firstName, clerkUser.lastName].filter(Boolean).join(" ") || clerkUser.username || email,
      email,
      avatarUrl: clerkUser.imageUrl
    },
    create: {
      clerkId: clerkUser.id,
      name: [clerkUser.firstName, clerkUser.lastName].filter(Boolean).join(" ") || clerkUser.username || email,
      email,
      avatarUrl: clerkUser.imageUrl
    }
  });
}

export async function getCurrentDbUser() {
  const { userId } = auth();
  if (!userId) {
    return null;
  }

  return syncClerkUser();
}

export function ensureSignedIn<TUser extends User | null>(user: TUser): asserts user is Exclude<TUser, null> {
  if (!user) {
    throw new TRPCError({ code: "UNAUTHORIZED", message: "You must be signed in." });
  }
}

export function assertRole(user: Pick<User, "role"> | null, minimumRole: Role) {
  if (!user) {
    throw new TRPCError({ code: "UNAUTHORIZED", message: "You must be signed in." });
  }

  if (roleRank[user.role] < roleRank[minimumRole]) {
    throw new TRPCError({ code: "FORBIDDEN", message: "You do not have permission for this action." });
  }
}

export function canEditActivity(user: Pick<User, "role" | "id"> | null, assigneeId?: string | null) {
  if (!user) {
    return false;
  }

  return roleRank[user.role] >= roleRank.MANAGER || assigneeId === user.id;
}

export async function requireAuthContext() {
  const user = await getCurrentDbUser();
  ensureSignedIn(user);
  return user;
}
