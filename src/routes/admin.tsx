import { useEffect, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { RedirectToSignIn } from "@/lib/auth/gates";
import { useCurrentUserState } from "@/lib/auth/use-current-user";
import { useI18n } from "@/lib/i18n";
import { formatMoney } from "@/lib/payments";
import { adminBoard, postNews, reviewSubmission, setRole } from "@/lib/omzo.functions";
import type { Role } from "@/lib/catalog-types";

export const Route = createFileRoute("/admin")({
  component: AdminPage,
});

type Board = Awaited<ReturnType<typeof adminBoard>>;

function AdminPage() {
  const { t, lang } = useI18n();
  const { user, isPending } = useCurrentUserState();
  const [board, setBoard] = useState<Board | null>(null);
  const [denied, setDenied] = useState(false);
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [note, setNote] = useState("");

  function load() {
    return adminBoard()
      .then((res) => {
        setBoard(res);
        setDenied(false);
      })
      .catch(() => setDenied(true));
  }

  useEffect(() => {
    if (!user) return;
    let live = true;
    load().catch(() => {
      if (live) setDenied(true);
    });
    return () => {
      live = false;
    };
  }, [user?.id]);

  if (isPending) return <p className="text-muted">{t("loading")}</p>;
  if (!user) return <RedirectToSignIn />;
  if (denied) {
    return (
      <div className="panel p-5">
        <h1 className="text-4xl">{t("adminTitle")}</h1>
        <p className="mt-3 text-muted">{t("studioNeedRole")}</p>
      </div>
    );
  }
  if (!board) return <p className="text-muted">{t("loading")}</p>;

  return (
    <div className="grid gap-8">
      <div>
        <h1 className="text-4xl">{t("adminTitle")}</h1>
        <p className="mt-2 text-muted">
          {t("adminRevenue")} · {formatMoney(board.revenue?.amount_cents ?? 0, board.revenue?.currency ?? "EUR", lang)} · {board.revenue?.n ?? 0}
        </p>
      </div>

      <section className="grid gap-3">
        <h2 className="text-3xl">{t("adminUsers")}</h2>
        {board.users.map((person) => (
          <div key={person.user_id} className="panel flex flex-wrap items-center justify-between gap-3 p-4">
            <p className="font-display text-xl">{person.display_name}</p>
            {person.is_owner ? (
              <p className="text-sm text-muted">
                {t("adminRole")} · <span className="text-foreground">{t("roleAdmin")}</span>
              </p>
            ) : (
            <label className="text-sm text-muted">
              {t("adminRole")}
              <select
                className="field field-sm ml-2"
                value={person.role}
                onChange={(event) => {
                  setRole({ data: { userId: person.user_id, role: event.target.value as Role } })
                    .then(() => {
                      setNote(t("saved"));
                      return load();
                    })
                    .catch(() => setNote(t("error")));
                }}
              >
                <option value="reader">{t("roleReader")}</option>
                <option value="author">{t("roleAuthor")}</option>
              </select>
            </label>
            )}
          </div>
        ))}
      </section>

      <section className="grid gap-3">
        <h2 className="text-3xl">{t("adminSubmissions")}</h2>
        {board.submissions.length === 0 ? <p className="text-muted">{t("adminNone")}</p> : null}
        {board.submissions.map((item) => (
          <article key={item.id} className="panel p-4">
            <p className="text-sm text-accent">{item.kind} · {item.status}</p>
            <h3 className="text-2xl">{item.title}</h3>
            <p className="text-sm text-muted">{item.author_name}</p>
            <p className="mt-2">{item.pitch}</p>
            {item.status === "pending" ? (
              <div className="mt-3 flex gap-2">
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  onClick={() => reviewSubmission({ data: { id: item.id, accept: true } }).then(() => load())}
                >
                  {t("adminApprove")}
                </button>
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  onClick={() => reviewSubmission({ data: { id: item.id, accept: false } }).then(() => load())}
                >
                  {t("adminReject")}
                </button>
              </div>
            ) : null}
          </article>
        ))}
      </section>

      <form
        className="panel grid gap-3 p-5"
        onSubmit={(event) => {
          event.preventDefault();
          postNews({ data: { title, body } })
            .then(() => {
              setTitle("");
              setBody("");
              setNote(t("saved"));
            })
            .catch(() => setNote(t("error")));
        }}
      >
        <h2 className="text-3xl">{t("adminNews")}</h2>
        <input className="field" value={title} onChange={(e) => setTitle(e.target.value)} placeholder={t("fieldTitle")} />
        <textarea className="field" value={body} onChange={(e) => setBody(e.target.value)} placeholder={t("adminNewsPh")} />
        <button className="btn btn-primary w-fit" type="submit">{t("adminPost")}</button>
      </form>
      {note ? <p className="text-accent">{note}</p> : null}
    </div>
  );
}
