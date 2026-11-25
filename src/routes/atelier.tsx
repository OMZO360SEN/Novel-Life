import { useEffect, useMemo, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { Bar, BarChart, ResponsiveContainer, XAxis, YAxis } from "recharts";
import { RedirectToSignIn } from "@/lib/auth/gates";
import { useCurrentUserState } from "@/lib/auth/use-current-user";
import { useI18n } from "@/lib/i18n";
import { formatMoney } from "@/lib/payments";
import {
  appendChapter,
  myStudio,
  publishWork,
  saveProfile,
  setPrice,
  setWorkStatus,
} from "@/lib/omzo.functions";
import type { Kind, Role, WorkCard } from "@/lib/catalog-types";

export const Route = createFileRoute("/atelier")({
  component: StudioPage,
});

type Studio = Awaited<ReturnType<typeof myStudio>>;

function StudioPage() {
  const { t, lang } = useI18n();
  const { user, isPending } = useCurrentUserState();
  const [data, setData] = useState<Studio | null>(null);
  const [note, setNote] = useState("");
  const [name, setName] = useState("");
  const [bio, setBio] = useState("");
  const [title, setTitle] = useState("");
  const [synopsis, setSynopsis] = useState("");
  const [kind, setKind] = useState<Kind>("lightnovel");
  const [genres, setGenres] = useState("");
  const [cover, setCover] = useState("");
  const [chapters, setChapters] = useState("");
  const [price, setPriceField] = useState("0");

  function load() {
    return myStudio().then((res) => {
      setData(res);
      setName(res.displayName);
      setBio(res.bio);
    });
  }

  useEffect(() => {
    if (!user) return;
    let live = true;
    load()
      .catch(() => {
        if (live) setNote(t("error"));
      });
    return () => {
      live = false;
    };
  }, [user?.id]);

  const chart = useMemo(() => {
    if (!data) return [];
    const map = new Map<string, number>();
    for (const row of data.days) map.set(row.day, (map.get(row.day) ?? 0) + row.views);
    return [...map.entries()]
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([day, views]) => ({ day: day.slice(5), views }));
  }, [data]);

  if (isPending) return <p className="text-muted">{t("loading")}</p>;
  if (!user) return <RedirectToSignIn />;
  if (!data) return <p className="text-muted">{note || t("loading")}</p>;

  const open = data.role === "author" || data.role === "admin";
  const sales = new Map(data.purchases.map((row) => [row.work_id, row]));
  const comments = new Map(data.commentCounts.map((row) => [row.work_id, row.n]));

  return (
    <div className="grid gap-8">
      <div>
        <h1 className="text-4xl">{t("studioTitle")}</h1>
        <p className="mt-3 max-w-2xl text-muted">{t("studioLead")}</p>
      </div>

      <form
        className="panel grid gap-3 p-5 md:grid-cols-2"
        onSubmit={(event) => {
          event.preventDefault();
          saveProfile({ data: { displayName: name, bio } })
            .then(() => {
              setNote(t("saved"));
              return load();
            })
            .catch(() => setNote(t("error")));
        }}
      >
        <label className="grid gap-1 text-sm">
          {t("displayName")}
          <input className="field" value={name} onChange={(e) => setName(e.target.value)} />
        </label>
        <label className="grid gap-1 text-sm">
          {t("adminRole")}
          <input className="field" value={roleLabel(data.role, t)} readOnly />
        </label>
        <label className="grid gap-1 text-sm md:col-span-2">
          {t("fieldSynopsis")}
          <textarea className="field" value={bio} onChange={(e) => setBio(e.target.value)} />
        </label>
        <button className="btn btn-ghost w-fit" type="submit">{t("saveProfile")}</button>
      </form>

      {!open ? (
        <section className="panel p-5">
          <p>{t("studioNeedRole")}</p>
          <Link to="/actualites" className="btn btn-primary mt-4">{t("becomeAuthor")}</Link>
        </section>
      ) : (
        <>
          <section>
            <h2 className="text-3xl">{t("studioStats")}</h2>
            {chart.length ? (
              <div className="panel mt-3 h-56 p-3 text-primary">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={chart}>
                    <XAxis dataKey="day" tick={{ fill: "currentColor", fontSize: 12 }} />
                    <YAxis hide />
                    <Bar dataKey="views" fill="currentColor" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <p className="mt-3 text-muted">{t("noStats")}</p>
            )}
            <p className="mt-2 text-sm text-muted">{t("statsChart")}</p>
          </section>

          <section className="grid gap-4">
            <h2 className="text-3xl">{t("studioMine")}</h2>
            {data.works.length === 0 ? <p className="text-muted">{t("noChapters")}</p> : null}
            {data.works.map((work) => (
              <WorkEditor
                key={work.id}
                work={work}
                sales={sales.get(work.id)}
                comments={comments.get(work.id) ?? 0}
                lang={lang}
                onDone={(message) => {
                  setNote(message);
                  return load();
                }}
              />
            ))}
          </section>

          <form
            className="panel grid gap-3 p-5"
            onSubmit={(event) => {
              event.preventDefault();
              publishWork({
                data: { title, synopsis, kind, genres, cover, chapters, price },
              })
                .then((res) => {
                  setNote(t("saved"));
                  setTitle("");
                  setSynopsis("");
                  setChapters("");
                  setCover("");
                  window.location.assign(`/oeuvre/${res.slug}`);
                })
                .catch(() => setNote(t("error")));
            }}
          >
            <h2 className="text-3xl">{t("studioNew")}</h2>
            <input className="field" value={title} onChange={(e) => setTitle(e.target.value)} placeholder={t("fieldTitle")} />
            <div className="grid gap-3 md:grid-cols-3">
              <select className="field" value={kind} onChange={(e) => setKind(e.target.value as Kind)} aria-label={t("fieldKind")}>
                <option value="lightnovel">{t("kindNovel")}</option>
                <option value="book">{t("kindBook")}</option>
                <option value="manga">{t("kindManga")}</option>
              </select>
              <input className="field" value={genres} onChange={(e) => setGenres(e.target.value)} placeholder={t("fieldGenres")} />
              <input className="field" value={price} onChange={(e) => setPriceField(e.target.value)} inputMode="decimal" placeholder={t("fieldPrice")} aria-label={t("fieldPrice")} />
            </div>
            <input className="field" value={cover} onChange={(e) => setCover(e.target.value)} placeholder={t("fieldCover")} />
            <textarea className="field" value={synopsis} onChange={(e) => setSynopsis(e.target.value)} placeholder={t("fieldSynopsis")} />
            <label className="grid gap-1 text-sm">
              {t("fieldChapters")}
              <textarea className="field" value={chapters} onChange={(e) => setChapters(e.target.value)} placeholder={"# Chapitre 1\n\nLe texte…"} />
            </label>
            <p className="text-sm text-muted">{t("fieldChaptersHelp")}</p>
            <button className="btn btn-primary w-fit" type="submit">{t("publish")}</button>
          </form>
        </>
      )}
      {note ? <p className="text-accent">{note}</p> : null}
    </div>
  );
}

function roleLabel(role: Role, t: (key: "roleReader" | "roleAuthor" | "roleAdmin") => string) {
  if (role === "admin") return t("roleAdmin");
  if (role === "author") return t("roleAuthor");
  return t("roleReader");
}

function WorkEditor({
  work,
  sales,
  comments,
  lang,
  onDone,
}: {
  work: WorkCard;
  sales?: { amount_cents: number; currency: string; n: number };
  comments: number;
  lang: string;
  onDone: (message: string) => void;
}) {
  const { t } = useI18n();
  const [euros, setEuros] = useState(String(work.priceCents / 100));
  const [chapterTitle, setChapterTitle] = useState("");
  const [body, setBody] = useState("");

  return (
    <article className="panel grid gap-3 p-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <Link to="/oeuvre/$slug" params={{ slug: work.slug }} className="font-display text-2xl">
            {work.title}
          </Link>
          <p className="text-sm text-muted">
            {work.status} · {work.chapterCount} {t("chapters")}
          </p>
        </div>
        <button
          type="button"
          className="btn btn-ghost btn-sm"
          onClick={() =>
            setWorkStatus({ data: { slug: work.slug, status: work.status === "published" ? "draft" : "published" } })
              .then(() => onDone(t("saved")))
              .catch(() => onDone(t("error")))
          }
        >
          {work.status === "published" ? t("unpublish") : t("publishAgain")}
        </button>
      </div>
      <div className="grid grid-cols-2 gap-2 text-sm md:grid-cols-4">
        <p>{t("statsViews")}<br />{work.views}</p>
        <p>{t("statsRating")}<br />{work.ratingAvg.toFixed(1)} ({work.ratingCount})</p>
        <p>{t("statsComments")}<br />{comments}</p>
        <p>{t("statsRevenue")}<br />{sales ? `${formatMoney(sales.amount_cents, sales.currency, lang)} · ${sales.n}` : "—"}</p>
      </div>
      <form
        className="flex flex-wrap gap-2"
        onSubmit={(event) => {
          event.preventDefault();
          setPrice({ data: { slug: work.slug, price: euros } })
            .then(() => onDone(t("saved")))
            .catch(() => onDone(t("error")));
        }}
      >
        <input className="field max-w-40" value={euros} onChange={(e) => setEuros(e.target.value)} aria-label={t("priceLabel")} inputMode="decimal" />
        <button className="btn btn-ghost btn-sm" type="submit">{t("priceLabel")}</button>
      </form>
      <form
        className="grid gap-2"
        onSubmit={(event) => {
          event.preventDefault();
          appendChapter({ data: { slug: work.slug, title: chapterTitle, body } })
            .then(() => {
              setChapterTitle("");
              setBody("");
              onDone(t("saved"));
            })
            .catch(() => onDone(t("error")));
        }}
      >
        <p className="text-sm text-muted">{t("appendHelp")}</p>
        <input className="field" value={chapterTitle} onChange={(e) => setChapterTitle(e.target.value)} placeholder={t("fieldTitle")} />
        <textarea className="field" value={body} onChange={(e) => setBody(e.target.value)} placeholder={t("fieldChapters")} />
        <button className="btn btn-primary w-fit" type="submit">{t("addChapter")}</button>
      </form>
    </article>
  );
}
