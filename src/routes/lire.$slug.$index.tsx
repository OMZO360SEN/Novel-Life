import { useEffect, useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useI18n } from "@/lib/i18n";
import { useCurrentUserState } from "@/lib/auth/use-current-user";
import { deleteComment, getChapter, postComment, translateChapter } from "@/lib/omzo.functions";
import { Comments } from "@/routes/oeuvre.$slug";

export const Route = createFileRoute("/lire/$slug/$index")({
  component: Reader,
});

function Reader() {
  const { slug, index } = Route.useParams();
  const chapterIndex = Number(index);
  const { t, lang } = useI18n();
  const { user } = useCurrentUserState();
  const [data, setData] = useState<Awaited<ReturnType<typeof getChapter>> | null>(null);
  const [failed, setFailed] = useState(false);
  const [comment, setComment] = useState("");
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState("");
  const navigate = useNavigate();

  function previewOn() {
    return sessionStorage.getItem(`omzo-preview-${slug}`) === "1";
  }

  function load(current = chapterIndex) {
    return getChapter({
      data: { slug, index: current, lang, preview: previewOn() },
    }).then((res) => {
      setData(res);
      setFailed(false);
    });
  }

  useEffect(() => {
    let live = true;
    setData(null);
    getChapter({ data: { slug, index: chapterIndex, lang, preview: previewOn() } })
      .then((res) => {
        if (live) setData(res);
      })
      .catch(() => {
        if (live) setFailed(true);
      });
    return () => {
      live = false;
    };
  }, [slug, chapterIndex, lang]);

  if (failed) return <p className="text-danger">{t("error")}</p>;
  if (!data) return <p className="text-muted">{t("loading")}</p>;

  const manga = parseManga(data.body);
  const paragraphs = manga ? [] : data.body.split(/\n\n+/);

  return (
    <article className="mx-auto max-w-2xl">
      <Link to="/oeuvre/$slug" params={{ slug }} className="text-sm text-accent">
        {t("back")} · {data.workTitle}
      </Link>
      <p className="mt-4 text-sm text-muted">
        {t("chapterOf")} {data.index + 1} / {data.count}
        {data.translated ? ` · ${t("translatedBadge")}` : ` · ${t("originalBadge")}`}
      </p>
      <h1 className="mt-2 text-4xl">{data.title}</h1>
      <label className="mt-4 block text-sm text-muted" htmlFor="jump">{t("goChapter")}</label>
      <select
        id="jump"
        className="field mt-1"
        value={String(data.index)}
        onChange={(event) => {
          navigate({
            to: "/lire/$slug/$index",
            params: { slug, index: event.target.value },
          });
        }}
      >
        {(data.toc.length ? data.toc : [{ idx: data.index, title: data.title }]).map((item) => (
          <option key={item.idx} value={String(item.idx)}>
            {item.idx + 1}. {item.title}
          </option>
        ))}
      </select>

      {lang !== "fr" ? (
        <div className="mt-4 flex flex-wrap gap-2">
          {user ? (
            <button
              type="button"
              className="btn btn-primary btn-sm"
              disabled={busy || !data.needsTranslation}
              onClick={() => {
                setBusy(true);
                translateChapter({ data: { slug, index: data.index, lang } })
                  .then((res) => {
                    if (!res.ok) throw new Error(res.error);
                    setProgress(t("readerCached"));
                    return load();
                  })
                  .catch(() => setProgress(t("assistantOff")))
                  .finally(() => setBusy(false));
              }}
            >
              {busy ? t("readerTranslating") : t("readerTranslate")}
            </button>
          ) : (
            <p className="text-sm text-muted">{t("readerNeedAccount")}</p>
          )}
        </div>
      ) : null}
      {progress ? <p className="mt-2 text-sm text-accent">{progress}</p> : null}

      {data.locked ? (
        <div className="panel mt-6 p-5">
          <h2 className="text-2xl">{t("lockedTitle")}</h2>
          <p className="reader mt-4 text-muted">{paragraphs[0]}</p>
          <p className="mt-3 text-sm">{t("lockedBody")}</p>
          <Link to="/oeuvre/$slug" params={{ slug }} className="btn btn-primary mt-4">
            {t("unlock")}
          </Link>
        </div>
      ) : manga ? (
        <div className="mt-6 grid gap-4">
          {manga.pages.map((src) => (
            <img key={src} src={src} alt="" className="w-full rounded-lg" />
          ))}
          {manga.caption ? <p className="text-muted">{manga.caption}</p> : null}
        </div>
      ) : (
        <div className="reader mt-6">
          {paragraphs.map((paragraph, i) => (
            <p key={i} className={/^[\s]*[«「]/.test(paragraph) ? "speech" : undefined}>
              {paragraph}
            </p>
          ))}
        </div>
      )}

      <div className="mt-8 flex justify-between gap-3">
        {data.index > 0 ? (
          <Link to="/lire/$slug/$index" params={{ slug, index: String(data.index - 1) }} className="btn btn-ghost">
            {t("prev")}
          </Link>
        ) : <span />}
        {data.index + 1 < data.count ? (
          <Link to="/lire/$slug/$index" params={{ slug, index: String(data.index + 1) }} className="btn btn-primary">
            {t("next")}
          </Link>
        ) : <span />}
      </div>

      <div className="mt-10">
        <Comments
          items={data.comments}
          draft={comment}
          setDraft={setComment}
          onSend={() => {
            postComment({ data: { slug, body: comment, chapterIdx: data.index } })
              .then(() => {
                setComment("");
                return load();
              })
              .catch(() => setProgress(t("error")));
          }}
          onDelete={(id) => deleteComment({ data: id }).then(() => load())}
        />
      </div>
    </article>
  );
}

function parseManga(body: string): { pages: string[]; caption?: string } | null {
  try {
    const parsed = JSON.parse(body) as { pages?: unknown; caption?: string };
    if (!parsed || !Array.isArray(parsed.pages)) return null;
    const pages = parsed.pages.filter((item): item is string => typeof item === "string");
    if (!pages.length && !parsed.caption) return null;
    return { pages, caption: parsed.caption };
  } catch {
    return null;
  }
}
