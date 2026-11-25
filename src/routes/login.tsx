import { createFileRoute } from "@tanstack/react-router";
import { GROK_PROVIDERS, authEnabled, signIn } from "@/lib/auth/client";
import { useI18n } from "@/lib/i18n";

export const Route = createFileRoute("/login")({
  component: Login,
});

function Login() {
  const { t } = useI18n();
  return (
    <div className="mx-auto grid min-h-[70vh] max-w-md place-items-center">
      <div className="panel w-full p-6">
        <p className="text-sm text-accent">{t("heroKicker")}</p>
        <h1 className="mt-2 text-4xl">{t("loginTitle")}</h1>
        <p className="mt-3 text-muted">{t("loginSub")}</p>
        <div className="mt-6 grid gap-3">
          {authEnabled ? (
            GROK_PROVIDERS.map((provider) => (
              <button
                key={provider.providerId}
                type="button"
                className="btn btn-primary w-full"
                onClick={() => signIn(provider.providerId, { callbackURL: "/" })}
              >
                {provider.label}
              </button>
            ))
          ) : (
            <p className="text-sm text-muted">{t("error")}</p>
          )}
        </div>
      </div>
    </div>
  );
}
