import { useEffect, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { CONTINENTS, formatMoney } from "@/lib/payments";
import { useI18n } from "@/lib/i18n";
import { Cover, Stars, WorkCardView } from "@/components/cards";
import {
  deleteComment,
  getWork,
  postComment,
  purchaseWork,
  rateWork,
  recordView,
  translateChapter,
} from "@/lib/omzo.functions";
import type { CommentItem, WorkCard } from "@/lib/catalog-types";
import { useCurrentUserState } from "@/lib/auth/use-current-user";

export const Route = createFileRoute("/oeuvre/$slug")({
  component: WorkPage,
});

function WorkPage() {
  const { slug } = Route.useParams();
  const { t, lang } = useI18n();
  const { user } = useCurrentUserState();
  const [data, setData] = useState<Awaited<ReturnType<typeof getWork>> | null>(null);
  const [failed, setFailed] = useState(false);
  const [comment, setComment] = useState("");
  const [note, setNote] = useState("");
  const [preview, setPreview] = useState(false);
  const [continent, setContinent] = useState<(typeof CONTINENTS)[number]["id"]>("europe");
  const [method, setMethod] = useState<string>(CONTINENTS[0].methods[0]);
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState("");

  async function load() {
    const res = await getWork({ data: { slug, lang } });
    setData(res);
    setFailed(false);
  }

  useEffect(() => {
    let live = true;
    setData(null);
    getWork({ data: { slug, lang } })
      .then((res) => {
        if (live) setData(res);
      })
      .catch(() => {
        if (live) setFailed(true);
      });
    const key = `omzo-view-${slug}`;
    if (!sessionStorage.getItem(key)) {
      sessionStorage.setItem(key, "1");
      recordView({ data: slug }).catch(() => undefined);
    }
    return () => {
      live = false;
    };
  }, [slug, lang]);

  if (failed) return <p className="text-danger">{t("error")}</p>;
  if (!data) return <p className="text-muted">{t("loading")}</p>;
  const { work } = data;
  const methods = CONTINENTS.find((item) => item.id === continent)?.methods ?? [];

  return (
    <div className="grid gap-8">
      <div className="grid gap-6 md:grid-cols-[240px_1fr]">
        <Cover work={work} />
        <div>
          <p className="text-sm text-accent">{work.genres.join(" · ")}</p>
          <h1 className="mt-2 text-4xl">{work.title}</h1>
          <p className="mt-2 text-muted">{t("by")} {work.authorName}</p>
          <p className="mt-4 max-w-2xl">{work.synopsis}</p>
          <p className="mt-3 text-sm">
            {work.isPaid ? formatMoney(work.priceCents, work.currency, lang) : t("free")}
            {" · "}
            {work.chapterCount} {t("chapters")}
            {" · "}
            {work.ratingAvg.toFixed(1)} ({work.ratingCount})
          </p>
          <div className="mt-4 flex flex-wrap gap-3">
            <Link to="/lire/$slug/$index" params={{ slug, index: "0" }} className="btn btn-primary">
              {t("read")}
            </Link>
          </div>
          {data.owned ? <p className="mt-3 text-sm text-accent">{t("editorFree")}</p> : null}
          {user && data.owned ? (
            <label className="mt-2 flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={preview}
                onChange={(e) => {
                  setPreview(e.target.checked);
                  sessionStorage.setItem(`omzo-preview-${slug}`, e.target.checked ? "1" : "0");
                }}
              />
              {t("previewReader")}
            </label>
          ) : null}
          <div className="mt-4">
            <p className="text-sm text-muted">{t("yourRating")}</p>
            <Stars
              value={data.myRating}
              onChange={(stars) => {
                if (!user) return;
                rateWork({ data: { slug, stars } }).then(() => load()).catch(() => setNote(t("error")));
              }}
            />
          </div>
        </div>
      </div>

      {work.isPaid && !data.purchased && (!data.owned || preview) ? (
        <section className="panel p-4">
          <h2 className="text-2xl">{t("checkoutTitle")}</h2>
          <p className="mt-2 text-sm text-muted">{t("checkoutNote")}</p>
          <div className="mt-4 flex flex-wrap gap-2">
            {CONTINENTS.map((item) => (
              <button
                key={item.id}
                type="button"
                className={`btn btn-sm ${continent === item.id ? "btn-primary" : "btn-ghost"}`}
                onClick={() => {
                  setContinent(item.id);
                  setMethod(item.methods[0]);
                }}
              >
                {t(
                  item.id === "europe"
                    ? "continentEurope"
                    : item.id === "africa"
                      ? "continentAfrica"
                      : item.id === "americas"
                        ? "continentAmericas"
                        : item.id === "asia"
                          ? "continentAsia"
                          : "continentOceania",
                )}
              </button>
            ))}
          </div>
          <div className="mt-3 flex flex-wrap gap-2">
            {methods.map((item) => (
              <button
                key={item}
                type="button"
                className={`btn btn-sm ${method === item ? "btn-accent" : "btn-ghost"}`}
                onClick={() => setMethod(item)}
              >
                {item}
              </button>
            ))}
          </div>
          <button
            type="button"
            className="btn btn-primary mt-4"
            disabled={!user || busy}
            onClick={() => {
              setBusy(true);
              purchaseWork({ data: { slug, continent, method } })
                .then(() => {
                  setNote(t("checkoutDone"));
                  return load();
                })
                .catch(() => setNote(t("error")))
                .finally(() => setBusy(false));
            }}
          >
            {t("checkoutConfirm")} · {formatMoney(work.priceCents, work.currency, lang)}
          </button>
          {!user ? <p className="mt-2 text-sm text-muted">{t("readerNeedAccount")}</p> : null}
        </section>
      ) : null}

      <section>
        <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-3xl">{t("chapters")}</h2>
          {lang !== "fr" && user ? (
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              disabled={busy || data.chapters.every((chapter) => chapter.translated)}
              onClick={() => {
                const next = data.chapters.find((chapter) => !chapter.translated);
                if (!next) return;
                setBusy(true);
                setProgress(`${t("readerTranslating")} ${next.idx + 1}/${data.chapters.length}`);
                translateChapter({ data: { slug, index: next.idx, lang } })
                  .then((res) => {
                    if (!res.ok) throw new Error(res.error);
                    setProgress(t("readerCached"));
                    return load();
                  })
                  .catch(() => setProgress(t("assistantOff")))
                  .finally(() => setBusy(false));
              }}
            >
              {t("readerTranslate")}
            </button>
          ) : null}
        </div>
        {progress ? <p className="mb-2 text-sm text-accent">{progress}</p> : null}
        <div className="panel max-h-96 overflow-auto">
          {data.chapters.map((chapter) => {
            const locked = work.isPaid && chapter.idx >= 2 && !data.purchased && (!data.owned || preview);
            return (
              <Link
                key={chapter.idx}
                to="/lire/$slug/$index"
                params={{ slug, index: String(chapter.idx) }}
                className="flex items-center justify-between gap-3 border-b border-border px-4 py-3 text-sm last:border-0"
              >
                <span>{chapter.idx + 1}. {chapter.title}</span>
                <span className="text-muted">{locked ? t("paid") : chapter.translated ? t("translatedBadge") : t("read")}</span>
              </Link>
            );
          })}
        </div>
      </section>

      <Comments
        items={data.comments}
        draft={comment}
        setDraft={setComment}
        onSend={() => {
          postComment({ data: { slug, body: comment, chapterIdx: null } })
            .then(() => {
              setComment("");
              return load();
            })
            .catch(() => setNote(t("error")));
        }}
        onDelete={(id) => deleteComment({ data: id }).then(() => load())}
      />
      {note ? <p className="text-sm text-accent">{note}</p> : null}

      {data.related.length ? (
        <section>
          <h2 className="mb-4 text-3xl">{t("related")}</h2>
          <div className="grid grid-cols-2 gap-3 md:grid-cols-3">
            {data.related.map((item: WorkCard) => <WorkCardView key={item.id} work={item} />)}
          </div>
        </section>
      ) : null}
    </div>
  );
}

export function Comments({
  items,
  draft,
  setDraft,
  onSend,
  onDelete,
}: {
  items: CommentItem[];
  draft: string;
  setDraft: (v: string) => void;
  onSend: () => void;
  onDelete: (id: string) => void;
}) {
  const { t } = useI18n();
  const { user } = useCurrentUserState();
  return (
    <section>
      <h2 className="text-3xl">{t("comments")}</h2>
      <div className="mt-3 grid gap-3">
        {items.length === 0 ? <p className="text-sm text-muted">{t("emptyComments")}</p> : null}
        {items.map((item) => (
          <article key={item.id} className="panel p-4">
            <p className="text-sm text-accent">{item.authorName}</p>
            <p className="mt-1">{item.body}</p>
            {item.canModerate ? (
              <button type="button" className="mt-2 text-sm text-danger" onClick={() => onDelete(item.id)}>
                {t("commentDelete")}
              </button>
            ) : null}
          </article>
        ))}
      </div>
      {user ? (
        <form
          className="mt-4 grid gap-2"
          onSubmit={(event) => {
            event.preventDefault();
            onSend();
          }}
        >
          <textarea className="field" value={draft} onChange={(e) => setDraft(e.target.value)} placeholder={t("commentPh")} />
          <button className="btn btn-primary w-fit" type="submit">{t("publishComment")}</button>
        </form>
      ) : (
        <p className="mt-3 text-sm text-muted">{t("readerNeedAccount")}</p>
      )}
    </section>
  );
}
