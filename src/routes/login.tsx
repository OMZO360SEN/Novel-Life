import { createFileRoute } from "@tanstack/react-router";
import { AuthForm } from "@/components/auth-form";
import { useI18n } from "@/lib/i18n";

type LoginSearch = { mode?: "signin" | "signup" };

export const Route = createFileRoute("/login")({
  validateSearch: (search: Record<string, unknown>): LoginSearch => ({
    mode: search.mode === "signup" ? "signup" : undefined,
  }),
  component: Login,
});

function Login() {
  const { t } = useI18n();
  const { mode } = Route.useSearch();
  return (
    <div className="mx-auto grid min-h-[70vh] max-w-md place-items-center">
      <div className="panel w-full p-6">
        <p className="text-sm text-accent">{t("heroKicker")}</p>
        <h1 className="mt-2 text-4xl">{t("loginTitle")}</h1>
        <p className="mt-3 text-muted">{t("loginSub")}</p>
        <div className="mt-6">
          <AuthForm key={mode ?? "signin"} initialMode={mode ?? "signin"} />
        </div>
      </div>
    </div>
  );
}
