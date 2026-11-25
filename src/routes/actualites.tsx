import { useEffect, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { getNews, submitPitch } from "@/lib/omzo.functions";
import type { Kind, NewsItem } from "@/lib/catalog-types";
import { useI18n } from "@/lib/i18n";
import { useCurrentUserState } from "@/lib/auth/use-current-user";

export const Route = createFileRoute("/actualites")({
  component: NewsPage,
});

function NewsPage() {
  const { t, lang } = useI18n();
  const { user } = useCurrentUserState();
  const [items, setItems] = useState<NewsItem[] | null>(null);
  const [title, setTitle] = useState("");
  const [pitch, setPitch] = useState("");
  const [kind, setKind] = useState<Kind>("lightnovel");
  const [note, setNote] = useState("");

  useEffect(() => {
    let live = true;
    getNews({ data: lang })
      .then((rows) => {
        if (live) setItems(rows);
      })
      .catch(() => {
        if (live) setItems([]);
      });
    return () => {
      live = false;
    };
  }, [lang]);

  return (
    <div className="grid gap-8">
      <div>
        <h1 className="text-4xl">{t("newsTitle")}</h1>
        <div className="mt-6 grid gap-4">
          {(items ?? []).map((item) => (
            <article key={item.id} className="panel p-5">
              <p className="text-sm text-accent">{item.kind === "call" ? t("newsPitch") : t("secNews")}</p>
              <h2 className="mt-1 text-3xl">{item.title}</h2>
              <p className="mt-3 max-w-3xl text-muted">{item.body}</p>
            </article>
          ))}
          {!items ? <p className="text-muted">{t("loading")}</p> : null}
        </div>
      </div>
      <section className="panel p-5">
        <h2 className="text-3xl">{t("newsPitch")}</h2>
        <p className="mt-2 text-sm text-muted">{t("studioLead")}</p>
        {user ? (
          <form
            className="mt-4 grid gap-3"
            onSubmit={(event) => {
              event.preventDefault();
              submitPitch({ data: { title, pitch, kind } })
                .then(() => {
                  setNote(t("newsThanks"));
                  setTitle("");
                  setPitch("");
                })
                .catch(() => setNote(t("error")));
            }}
          >
            <input className="field" value={title} onChange={(e) => setTitle(e.target.value)} placeholder={t("pitchTitle")} />
            <select className="field" value={kind} onChange={(e) => setKind(e.target.value as Kind)}>
              <option value="lightnovel">{t("kindNovel")}</option>
              <option value="book">{t("kindBook")}</option>
              <option value="manga">{t("kindManga")}</option>
            </select>
            <textarea className="field" value={pitch} onChange={(e) => setPitch(e.target.value)} placeholder={t("newsPitchPh")} />
            <button className="btn btn-primary w-fit" type="submit">{t("newsSend")}</button>
          </form>
        ) : (
          <p className="mt-3 text-sm">{t("readerNeedAccount")}</p>
        )}
        {note ? <p className="mt-3 text-accent">{note}</p> : null}
      </section>
    </div>
  );
}
