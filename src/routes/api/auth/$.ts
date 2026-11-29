import { createFileRoute } from "@tanstack/react-router";
import { ensureDbReady } from "@/lib/db";
import { auth } from "@/lib/auth/server";

/**
 * Ensure the database is reachable and its tables exist before Better Auth
 * runs. On failure, answer with a JSON error the login form can show instead
 * of an opaque 500.
 */
async function handle(request: Request): Promise<Response> {
  try {
    await ensureDbReady();
  } catch (err) {
    console.error("[auth] database unavailable:", err);
    return Response.json(
      {
        code: "DATABASE_UNAVAILABLE",
        message: "La base de données est inaccessible. Vérifiez DATABASE_URL et réessayez.",
      },
      { status: 503 },
    );
  }
  try {
    return await auth.handler(request);
  } catch (err) {
    console.error("[auth] handler error:", err);
    return Response.json(
      { code: "AUTH_SERVER_ERROR", message: "Erreur interne du serveur d'authentification." },
      { status: 500 },
    );
  }
}

export const Route = createFileRoute("/api/auth/$")({
  server: {
    handlers: {
      GET: ({ request }) => handle(request),
      POST: ({ request }) => handle(request),
    },
  },
});
