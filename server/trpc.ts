import { initTRPC, TRPCError } from "@trpc/server";
import superjson from "superjson";
import { ZodError } from "zod";
import { requireAuthContext } from "@/lib/auth";
import { type TrpcContext } from "@/server/trpc-context";

const t = initTRPC.context<TrpcContext>().create({
  transformer: superjson,
  errorFormatter({ shape, error }) {
    return {
      ...shape,
      data: {
        ...shape.data,
        zodError: error.cause instanceof ZodError ? error.cause.flatten() : null
      }
    };
  }
});

const timingMiddleware = t.middleware(async ({ next, path }) => {
  const start = performance.now();
  const result = await next();
  const durationMs = performance.now() - start;

  if (process.env.NODE_ENV === "development") {
    console.info(`[tRPC] ${path} ${Math.round(durationMs)}ms`);
  }

  return result;
});

const authMiddleware = t.middleware(async ({ ctx, next }) => {
  const user = await requireAuthContext();
  return next({
    ctx: {
      ...ctx,
      user
    }
  });
});

export const createTRPCRouter = t.router;
export const publicProcedure = t.procedure.use(timingMiddleware);
export const protectedProcedure = t.procedure.use(timingMiddleware).use(authMiddleware);
export { TRPCError };
