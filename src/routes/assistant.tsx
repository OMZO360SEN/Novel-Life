import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { askIris } from "@/lib/omzo.functions";
import { useI18n } from "@/lib/i18n";
import { useCurrentUserState } from "@/lib/auth/use-current-user";
import { RedirectToSignIn } from "@/lib/auth/gates";

export const Route = createFileRoute("/assistant")({
  component: AssistantPage,
});

type Msg = { role: "user" | "assistant"; content: string };

function AssistantPage() {
  const { t, lang } = useI18n();
  const { user, isPending } = useCurrentUserState();
  const [messages, setMessages] = useState<Msg[]>([]);
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  if (isPending) return <p className="text-muted">{t("loading")}</p>;
  if (!user) return <RedirectToSignIn />;

  async function send(text: string) {
    const content = text.trim();
    if (!content || busy) return;
    const next = [...messages, { role: "user" as const, content }];
    setMessages(next);
    setDraft("");
    setBusy(true);
    setError("");
    try {
      const res = await askIris({ data: { lang, messages: next } });
      if (!res.ok) {
        setError(t("assistantOff"));
        return;
      }
      setMessages([...next, { role: "assistant", content: res.text }]);
    } catch {
      setError(t("error"));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mx-auto max-w-2xl">
      <h1 className="text-4xl">{t("assistantTitle")}</h1>
      <p className="mt-3 text-muted">{t("assistantIntro")}</p>
      <p className="mt-1 text-sm text-muted">{t("assistantHint")}</p>
      <div className="mt-4 flex flex-wrap gap-2">
        {[t("suggest1"), t("suggest2"), t("suggest3")].map((hint) => (
          <button key={hint} type="button" className="btn btn-ghost btn-sm" onClick={() => send(hint)}>
            {hint}
          </button>
        ))}
      </div>
      <div className="mt-6 grid gap-3">
        {messages.map((message, index) => (
          <p
            key={index}
            className={`panel p-4 ${message.role === "assistant" ? "border-primary" : ""}`}
          >
            {message.content}
          </p>
        ))}
      </div>
      {error ? <p className="mt-3 text-danger">{error}</p> : null}
      <form
        className="mt-4 flex gap-2"
        onSubmit={(event) => {
          event.preventDefault();
          void send(draft);
        }}
      >
        <input className="field" value={draft} onChange={(e) => setDraft(e.target.value)} placeholder={t("assistantPh")} />
        <button className="btn btn-primary" type="submit" disabled={busy}>{t("assistantSend")}</button>
      </form>
    </div>
  );
}
