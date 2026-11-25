import { useEffect, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { getHome } from "@/lib/omzo.functions";
import type { NewsItem, WorkCard } from "@/lib/catalog-types";
import { useI18n } from "@/lib/i18n";
import { Cover, Podium, WorkCardView } from "@/components/cards";

export const Route = createFileRoute("/")({
  component: Home,
});

function Home() {
  const { t, lang } = useI18n();
  const [works, setWorks] = useState<WorkCard[] | null>(null);
  const [news, setNews] = useState<NewsItem[]>([]);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let live = true;
    setFailed(false);
    getHome({ data: lang })
      .then((res) => {
        if (!live) return;
        setWorks(res.works);
        setNews(res.news);
      })
      .catch(() => {
        if (live) setFailed(true);
      });
    return () => {
      live = false;
    };
  }, [lang]);

  if (failed) return <p className="text-danger">{t("error")}</p>;
  if (!works) return <p className="text-muted">{t("loading")}</p>;

  const series = works.filter((work) => work.series === "Broken World Chronicles" && work.kind === "lightnovel");
  const hero = series.find((work) => work.slug.endsWith("vol-3")) ?? series[0];
  const newest = [...works].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 4);
  const rated = [...works].sort((a, b) => b.ratingAvg - a.ratingAvg || b.ratingCount - a.ratingCount);
  const popular = [...works].sort((a, b) => b.views - a.views);
  const genres = [...new Set(works.flatMap((work) => work.genres))];

  return (
    <div className="grid gap-12">
      {hero ? (
        <section className="grid items-center gap-6 md:grid-cols-[280px_1fr]">
          <Cover work={hero} />
          <div>
            <p className="text-sm uppercase tracking-widest text-accent">{t("heroKicker")}</p>
            <h1 className="mt-2 text-5xl leading-none md:text-6xl">{t("heroTitle")}</h1>
            <hr className="hairline my-4" />
            <p className="max-w-xl text-lg text-muted">{t("heroSub")}</p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Link to="/lire/$slug/$index" params={{ slug: hero.slug, index: "0" }} className="btn btn-primary">
                {t("heroCta")}
              </Link>
              <a href="#serie" className="btn btn-ghost">{t("heroSecondary")}</a>
            </div>
          </div>
        </section>
      ) : null}

      <section>
        <h2 className="mb-4 text-3xl">{t("secNew")}</h2>
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
          {newest.map((work) => <WorkCardView key={work.id} work={work} />)}
        </div>
      </section>

      <section>
        <h2 className="mb-4 text-3xl">{t("secRated")}</h2>
        <Podium works={rated.slice(0, 3)} />
      </section>

      <section>
        <h2 className="mb-4 text-3xl">{t("secPopular")}</h2>
        <Podium works={popular.slice(0, 3)} />
      </section>

      <section id="serie">
        <div className="mb-4 flex items-end justify-between gap-3">
          <h2 className="text-3xl">{t("secSeries")}</h2>
          <Link to="/catalogue" search={{ genre: "" }} className="text-sm text-accent">{t("seeAll")}</Link>
        </div>
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
          {works.filter((work) => work.series === "Broken World Chronicles").map((work) => (
            <WorkCardView key={work.id} work={work} />
          ))}
        </div>
      </section>

      <section>
        <h2 className="mb-4 text-3xl">{t("secGenres")}</h2>
        <div className="flex flex-wrap gap-2">
          {genres.map((genre) => (
            <Link key={genre} to="/catalogue" search={{ genre }} className="btn btn-ghost btn-sm">
              {genre}
            </Link>
          ))}
        </div>
      </section>

      <section>
        <div className="mb-4 flex items-end justify-between">
          <h2 className="text-3xl">{t("secNews")}</h2>
          <Link to="/actualites" className="text-sm text-accent">{t("navNews")}</Link>
        </div>
        <div className="grid gap-3 md:grid-cols-3">
          {news.map((item) => (
            <article key={item.id} className="panel p-4">
              <h3 className="text-2xl">{item.title}</h3>
              <p className="mt-2 text-sm text-muted">{item.body}</p>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}
