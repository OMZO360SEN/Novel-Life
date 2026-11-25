import { createMiddleware } from "@tanstack/react-start";

/** Optional session: public pages stay readable, paid chapters stay gated. */
export const softAuth = createMiddleware({ type: "function" })
  .client(async ({ next }) => {
    const { getBearerToken } = await import("@/lib/auth/client");
    return next({ sendContext: { bearerToken: getBearerToken() ?? undefined } });
  })
  .server(async ({ next, context }) => {
    const { assertSameSiteRequest } = await import("@/lib/auth/isolation.server");
    const { getSessionUser } = await import("@/lib/auth/verify.server");
    try {
      assertSameSiteRequest();
    } catch {
      return next({ context: { userId: null as string | null } });
    }
    const token = (context as { bearerToken?: string }).bearerToken;
    const user = await getSessionUser(token);
    return next({ context: { userId: user?.id ?? null } });
  });
